import { readdir, readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join, relative, sep } from 'node:path'

const root = 'dist'
await mkdir(join(root, 'licenses'), { recursive: true })
for (const [name, kind] of [
  ['cormorant-garamond', '@fontsource-variable'],
  ['lora', '@fontsource-variable'],
  ['manrope', '@fontsource-variable'],
  ['ibm-plex-mono', '@fontsource'],
]) {
  await copyFile(join('node_modules', kind, name, 'LICENSE'), join(root, 'licenses', name + '.txt'))
}
await copyFile('node_modules/pdfmake/LICENSE', 'dist/licenses/pdfmake.txt')
const ofl = await readFile('node_modules/@fontsource-variable/manrope/LICENSE', 'utf8')
await writeFile(
  'dist/licenses/roboto.txt',
  ofl.replace(
    /^Copyright[^\n]*/,
    'Copyright 2011 The Roboto Project Authors (https://github.com/googlefonts/roboto-classic)',
  ),
)
async function list(dir) {
  const found = []
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const file = join(dir, item.name)
    if (item.isDirectory()) found.push(...(await list(file)))
    else if (item.name !== 'sw.js') found.push(relative(root, file).split(sep).join('/'))
  }
  return found.sort()
}
const paths = await list(root)
const hash = createHash('sha256')
let bytes = 0
for (const path of paths) {
  const data = await readFile(join(root, path))
  bytes += data.length
  hash.update(path).update(data)
}
const template = await readFile('scripts/worker.js', 'utf8')
hash.update(template)
const version = hash.digest('hex').slice(0, 16)
await writeFile(
  join(root, 'sw.js'),
  template.replace('__SHELL__', JSON.stringify(paths)).replace('__VERSION__', version),
)
console.log('Offline cache', version, paths.length, 'assets,', Math.ceil(bytes / 1024), 'KiB')
