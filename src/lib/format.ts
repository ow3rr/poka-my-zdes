export const uid = () => crypto.randomUUID()
export const now = () => new Date().toISOString()
export const pad = (n: number) => String(n).padStart(2, '0')
export const number = (n: number) => n.toLocaleString('ru-RU', { maximumFractionDigits: 2 })
export function today(d = new Date()) {
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-')
}
export function pretty(d: string, short = false) {
  return d && Number.isFinite(Date.parse(d))
    ? new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: short ? 'short' : 'long',
        year: 'numeric',
      })
        .format(new Date(d.slice(0, 10) + 'T12:00:00'))
        .replace(/ г\.$/, '')
    : 'Дата не выбрана'
}
export function plusYears(d: string, n: number) {
  if (!d) return ''
  const a = new Date(d + 'T12:00:00')
  const m = a.getMonth()
  a.setFullYear(a.getFullYear() + n)
  if (m !== a.getMonth()) a.setDate(0)
  return today(a)
}
export function words(n: number, forms: string[]) {
  const e = n % 10
  return n % 100 > 10 && n % 100 < 15
    ? forms[2]
    : e === 1
      ? forms[0]
      : e >= 2 && e < 5
        ? forms[1]
        : forms[2]
}
export function years(age: string | number) {
  return age !== '' ? age + ' ' + words(+age, ['год', 'года', 'лет']) : 'возраст не указан'
}
export function ageAt(p: { age: string; birth: string; ageAsOf: string }, at: string) {
  if (!at) return p.age
  if (p.birth) {
    if (at < p.birth) return ''
    return String(+at.slice(0, 4) - +p.birth.slice(0, 4) - +(at.slice(5) < p.birth.slice(5)))
  }
  if (!p.age || !p.ageAsOf) return p.age
  const age = +p.age + +at.slice(0, 4) - +p.ageAsOf.slice(0, 4) - +(at.slice(5) < p.ageAsOf.slice(5))
  return age >= 0 ? String(age) : ''
}
export function tc(ms: number) {
  const s = Math.floor(Math.max(0, ms) / 1000)
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(pad).join(':')
}
export function parseTC(s: string) {
  if (!/^\d{1,4}:[0-5]\d(?::[0-5]\d)?$/.test(s)) return null
  return s.split(':').reduce((n, k) => n * 60 + Number(k), 0) * 1000
}
export const frame = (key: string) => import.meta.env.BASE_URL + 'frames/' + key + '.webp'
export const route = (path: string) => {
  window.location.hash = path
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
