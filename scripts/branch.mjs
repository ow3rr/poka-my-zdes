import assert from 'node:assert/strict'
import { readdir, readFile, copyFile, mkdir, lstat, writeFile, unlink } from 'node:fs/promises'
import path from 'node:path'

const verify = process.argv.includes('--check')
const out = path.resolve('docs')
const source = path.resolve('dist')
const slash = (s) => s.split(path.sep).join('/')
async function list(root, where = root) {
  const paths = []
  assert((await lstat(where)).isDirectory(), 'Expected a regular directory')
  for (const entry of await readdir(where, { withFileTypes: true })) {
    const file = path.join(where, entry.name)
    assert(
      !entry.isSymbolicLink() && file.startsWith(root + path.sep),
      'Only real entries inside the release directory are allowed',
    )
    if (entry.isDirectory()) paths.push(...(await list(root, file)))
    else paths.push(slash(path.relative(root, file)))
  }
  return paths
}
const files = await list(source)
assert(files.includes('sw.js') && files.includes('index.html'), 'Build the site first')
if (!verify) await mkdir(out, { recursive: true })
const current = await list(out)
const old = current.filter((k) => k !== '.nojekyll' && !files.includes(k))
for (const orphan of old)
  assert(
    /^assets\/[\w.-]+-[\w-]{8}\.(?:js|css|woff2|ttf)$/.test(orphan),
    'Unexpected file in docs: ' + orphan,
  )
if (!verify) {
  for (const file of files) {
    const dest = path.join(out, file)
    await mkdir(path.dirname(dest), { recursive: true })
    await copyFile(path.join(source, file), dest)
  }
  await writeFile(path.join(out, '.nojekyll'), '')
  // Only superseded, fingerprinted assets belonging to this build are retired.
  for (const orphan of old) await unlink(path.join(out, orphan))
}
assert.deepEqual((await list(out)).sort(), [...files, '.nojekyll'].sort())
for (const file of files) {
  const [before, after] = await Promise.all([
    readFile(path.join(source, file)),
    readFile(path.join(out, file)),
  ])
  assert(before.equals(after), 'Rebuild the release directory: ' + file)
}
console.log('Pages copy matches the build:', files.length, 'files and the .nojekyll marker')
