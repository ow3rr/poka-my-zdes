import { execFileSync } from 'node:child_process'
import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'

// Publication is deliberately allow-listed. Never print the contents of a match.
const approvedAsset =
  /^(frames\/(camera|cover|edit|listen|photo|portrait|run)\.webp|icons\/(apple\.png|icon-192\.png|icon-512\.png|mark\.svg|maskable\.png)|manifest\.webmanifest)$/
const secret =
  /-----BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY-----|\b(?:gh[pousr]_|github_pat_)[a-zA-Z0-9_]{24,}|\bxox[baprs]-[a-zA-Z0-9-]{15,}|\bAKIA[A-Z0-9]{16}\b|https?:\/\/[^\s/:]+:[^\s/@]+@|[a-zA-Z]:[\\/]Users[\\/][^\s\/]+[\\/]|"sha256"\s*:\s*"[0-9a-f]{64}"\s*,\s*"payload"|data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]{120}/i
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 24 * 1024 * 1024 })
const binary = /\.(?:png|webp|ttf|woff2)$/
function checkText(file, value) {
  assert(!secret.test(value), 'Review potential private content in ' + file)
}
async function tree(dir) {
  const found = []
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, item.name)
    assert(!item.isSymbolicLink(), 'Unexpected symlink in public assets')
    if (item.isDirectory()) found.push(...(await tree(file)))
    else found.push(file)
  }
  return found
}
const releasePath = (file) =>
  approvedAsset.test(file) ||
  /^(?:\.nojekyll|index\.html|sw\.js|assets\/[\w.-]+\.(?:js|css|woff2|ttf)|licenses\/[\w.-]+\.(?:md|txt))$/.test(
    file,
  )
const files = git('ls-files', '-z').split('\0').filter(Boolean)
for (const file of files) {
  const ok =
    /^(?:src\/[A-Za-z0-9_/-]+\.(?:tsx?|css)|tests\/[A-Za-z0-9_-]+\.(?:test|spec)\.ts|scripts\/[A-Za-z0-9_-]+\.m?js|(?:deployment|\.github\/workflows)\/pages\.yml|\.gitignore|\.gitattributes|\.prettierignore|\.prettierrc\.json|README\.md|index\.html|package(?:-lock)?\.json|tsconfig\.json|(?:vite|vitest|playwright)\.config\.ts)$/.test(
      file,
    )
  assert(
    ok ||
      (file.startsWith('docs/') && releasePath(file.slice(5))) ||
      (file.startsWith('public/') && approvedAsset.test(file.slice(7))),
    'Review unexpected file in Git index: ' + file,
  )
  if (!binary.test(file)) checkText(file, git('show', ':' + file))
}
const publicFiles = await tree('public')
for (const file of publicFiles)
  assert(
    approvedAsset.test(path.relative('public', file).replaceAll('\\', '/')),
    'Unknown public file ' + file,
  )
const build = await tree('dist')
for (const file of build) {
  const rel = path.relative('dist', file).replaceAll('\\', '/')
  assert(
    approvedAsset.test(rel) ||
      /^(index\.html|sw\.js|assets\/[\w.-]+\.(?:js|css|woff2|ttf)|licenses\/[\w.-]+\.(?:md|txt))$/.test(
        rel,
      ),
    'Unexpected published path ' + rel,
  )
  assert((await stat(file)).size > 0, 'Empty build file ' + rel)
  if (!binary.test(file)) checkText(rel, await readFile(file, 'utf8'))
}
const html = await readFile('dist/index.html', 'utf8')
assert(html.includes('/poka-my-zdes/assets/') && html.includes('no-referrer'))
assert(!/(?:src|href)="https?:/i.test(html))
const manifest = JSON.parse(await readFile('dist/manifest.webmanifest', 'utf8'))
assert.equal(manifest.scope, './')
assert.equal(manifest.start_url, './')
const worker = await readFile('dist/sw.js', 'utf8')
assert(worker.includes('poka-my-zdes::shell::') && !worker.includes('__VERSION__'))
for (const file of build)
  if (!file.endsWith('sw.js'))
    assert(
      worker.includes(JSON.stringify(path.relative('dist', file).replaceAll('\\', '/'))),
      'Missing offline asset ' + file,
    )
console.log(
  'Public build verified:',
  files.length,
  'indexed files and',
  build.length,
  'distribution files.',
)
