import { zipSync, unzipSync, strFromU8, strToU8, type Zippable } from 'fflate'
import { z } from 'zod'
import { migrate, type Book } from './schema'
import { checksum, checkPictures } from './backup'
import { download, today } from './format'

const format = 'poka-my-zdes/photos'
const picture = z.strictObject({
  id: z.string().regex(/^[A-Za-z0-9_-]{1,96}$/),
  mime: z.enum(['jpeg', 'png', 'webp']),
  hash: z.string().regex(/^[a-f0-9]{64}$/),
})
const manifest = z.strictObject({
  format: z.literal(format),
  version: z.literal(1),
  hash: z.string(),
  pictures: z.array(picture),
  payload: z.unknown(),
})
type Picture = z.infer<typeof picture>
function mediaPath({ id, mime }: Picture) {
  return 'images/' + id + '.' + (mime === 'jpeg' ? 'jpg' : mime)
}
const digest = async (bytes: Uint8Array) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes))), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
function encode(data: Uint8Array) {
  let binary = ''
  for (let i = 0; i < data.length; i += 16384)
    binary += String.fromCharCode(...data.subarray(i, i + 16384))
  return btoa(binary)
}
export async function makeBundle(b: Book) {
  const { attachments, ...payload } = migrate(b)
  await checkPictures(attachments)
  const files: Zippable = {}
  const pictures: Picture[] = []
  for (const [id, value] of Object.entries(attachments)) {
    const [meta, base64] = value.split(',')
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    const item = picture.parse({ id, mime: meta.slice(11, -7), hash: await digest(bytes) })
    files[mediaPath(item)] = bytes
    pictures.push(item)
  }
  const hash = await checksum({ payload, pictures })
  files['archive.json'] = strToU8(JSON.stringify({ format, version: 1, hash, payload, pictures }))
  // Photos are already compressed. Store entries without deflate to bound import size.
  return zipSync(files, { level: 0 })
}
export async function readBundle(data: Uint8Array) {
  const names = new Set<string>()
  let size = 0
  const files = unzipSync(data, {
    filter(entry) {
      size += entry.size
      if (
        names.has(entry.name) ||
        entry.compression !== 0 ||
        entry.size !== entry.originalSize ||
        size > data.length ||
        !(
          entry.name === 'archive.json' ||
          (/^images\/[A-Za-z0-9_-]{1,96}\.(jpg|webp|png)$/.test(entry.name) && entry.size <= 4000000)
        )
      )
        throw new Error('В пакете обнаружен посторонний, сжатый или повторный файл.')
      names.add(entry.name)
      return true
    },
  })
  if (!files['archive.json']) throw new Error('В ZIP нет описания архива.')
  const result = manifest.safeParse(JSON.parse(strFromU8(files['archive.json'])))
  if (!result.success) throw new Error('Неизвестный формат пакета с фото.')
  const { payload, pictures, hash } = result.data
  if (
    !payload ||
    typeof payload !== 'object' ||
    names.size !== pictures.length + 1 ||
    hash !== (await checksum({ payload, pictures }))
  )
    throw new Error('Проверка содержимого ZIP не пройдена.')
  const attachments: Record<string, string> = {}
  for (const p of pictures) {
    const bytes = files[mediaPath(p)]
    if (!bytes || p.id in attachments || p.hash !== (await digest(bytes)))
      throw new Error('Фотография повреждена или отсутствует.')
    attachments[p.id] = 'data:image/' + p.mime + ';base64,' + encode(bytes)
  }
  const book = migrate({ ...payload, attachments })
  await checkPictures(book.attachments)
  return book
}
export async function saveBundle(b: Book) {
  const data = await makeBundle(b)
  await readBundle(data)
  download(
    new Blob([new Uint8Array(data)], { type: 'application/zip' }),
    'poka-my-zdes-photos-' + today() + '-' + b.rev + '.zip',
  )
}
