import { migrate, type Book } from './schema'
import { download, today } from './format'

const brand = 'poka-my-zdes'
export async function checksum(value: unknown) {
  const input = new TextEncoder().encode(JSON.stringify(value))
  const hash = await crypto.subtle.digest('SHA-256', input)
  return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('')
}
export async function pack(b: Book) {
  const payload = migrate(b)
  return JSON.stringify({ format: brand, version: 1, sha256: await checksum(payload), payload })
}
export async function unpack(raw: string) {
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error('Файл не читается как JSON. Проверьте копию на исходном устройстве.')
  }
  if (data?.format !== brand || data.version !== 1 || !data.payload || typeof data.sha256 !== 'string')
    throw new Error('Это не копия «Пока мы здесь» поддерживаемой версии.')
  if ((await checksum(data.payload)) !== data.sha256)
    throw new Error('Контрольная сумма не совпала. Найдите целую копию или повторите экспорт.')
  const book = migrate(data.payload)
  await checkPictures(book.attachments)
  return book
}
export async function checkPictures(attachments: Book['attachments']) {
  for (const img of Object.values(attachments)) {
    const [meta, base64] = img.split(',')
    let bytes = ''
    try {
      bytes = atob(base64.slice(0, 24))
    } catch {
      throw new Error('Повреждено изображение.')
    }
    if (!(
      (meta.includes('jpeg') && bytes.startsWith('\xff\xd8\xff')) ||
      (meta.includes('png') && bytes.startsWith('\x89PNG')) ||
      (meta.includes('webp') && bytes.startsWith('RIFF') && bytes.slice(8, 12) === 'WEBP')
    ))
      throw new Error('Формат одного из фото не совпал с описанием.')
    if (typeof Image !== 'undefined') {
      const image = new Image()
      image.src = img
      try {
        await image.decode()
      } catch {
        throw new Error('Проверка фото не пройдена. Используйте другую копию.')
      }
    }
  }
}
export async function saveJson(b: Book, tag = 'backup') {
  const raw = await pack(b)
  await unpack(raw)
  download(
    new Blob([raw], { type: 'application/json' }),
    'poka-my-zdes-' + tag + '-' + today() + '-' + b.rev + '.json',
  )
}
export function differences(before: Book, after: Book) {
  const groups = [
    ['Участники', before.people, after.people],
    ['Встречи', before.sessions, after.sessions],
    ['Сценарии', before.scripts, after.scripts],
    ['Вопросы и правки', before.custom, after.custom],
    ['Циклы', before.cycles, after.cycles],
    ['Оборудование', before.gear, after.gear],
    ['Монтажные сцены', before.plans, after.plans],
  ] as const
  return groups.map(([title, a, b]) => {
    const matches = (x: { id: string }) => b.find((y) => y.id === x.id)
    return {
      title,
      local: a.length,
      incoming: b.length,
      conflicts: a.filter((x) => matches(x) && JSON.stringify(matches(x)) !== JSON.stringify(x)).length,
      lost: a.filter((x) => !matches(x)).length,
    }
  })
}
export async function readPicture(file: File) {
  if (!['image/jpeg', 'image/webp', 'image/png'].includes(file.type) || file.size > 25 * 1024 * 1024)
    throw new Error('Выберите фото JPEG, WebP или PNG до 25 МБ.')
  const url = URL.createObjectURL(file)
  try {
    const im = new Image()
    im.src = url
    await im.decode()
    const canvas = document.createElement('canvas'),
      scale = Math.min(1, 1440 / Math.max(im.naturalHeight, im.naturalWidth))
    canvas.width = Math.round(im.naturalWidth * scale) || 1
    canvas.height = Math.round(im.naturalHeight * scale) || 1
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error()
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(im, 0, 0, canvas.width, canvas.height)
    const data = canvas.toDataURL('image/jpeg', 0.84)
    if (!data.startsWith('data:image/jpeg') || data.length > 5000000) throw new Error()
    return data
  } catch {
    throw new Error('Не удалось прочитать изображение. Попробуйте JPEG меньшего размера.')
  } finally {
    URL.revokeObjectURL(url)
  }
}
