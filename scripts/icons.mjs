import sharp from 'sharp'
import { readFile } from 'node:fs/promises'
const svg = await readFile('public/icons/mark.svg', 'utf8')
for (const [name, n] of Object.entries({
  apple: 180,
  'icon-192': 192,
  'icon-512': 512,
  maskable: 512,
})) {
  const image = name === 'maskable' ? svg.replace('rx="98"', '') : svg
  await sharp(Buffer.from(image))
    .resize(n)
    .png()
    .toFile('public/icons/' + name + '.png')
}
