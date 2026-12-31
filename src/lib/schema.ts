import { z } from 'zod'

// Keep schema validation compatible with a strict, local-only script policy.
z.config({ jitless: true })

export const roles = {
  self: 'Я',
  mom: 'Мама',
  dad: 'Папа',
  brother: 'Брат',
  sister: 'Жена брата',
  friend: 'Близкий друг',
  girlfriend: 'Близкая подруга',
  child: 'Ребёнок',
  pair: 'Родители вместе',
  closing: 'Моя реакция',
  other: 'Другой близкий',
} as const
export type Role = keyof typeof roles
export const roleKeys = Object.keys(roles) as Role[]
const role = z.enum(roleKeys)
const text = z.string().max(500000)
const id = z
  .string()
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/)
  .refine((k) => !(k in Object.prototype))
const map = <T extends z.ZodType>(item: T) => z.record(id, item)
const notes = map(text)
const list = z.array(id)
const integer = z.number().int().nonnegative()
const year = integer.min(1800).max(9999)
const finite = z.number().nonnegative().max(1e14)
const date = z.union([z.literal(''), z.iso.date()])
const yes = z.boolean()
const level = integer.min(1).max(3)
const choice = z.enum(['todo', 'done', 'declined', 'later'])
export type Choice = z.infer<typeof choice>
const question = z.strictObject({
  id,
  text: text.min(1),
  topic: text.min(1),
  goal: text,
  value: text,
  depth: level,
  sensitive: level,
  age: integer.max(120),
  roles: z.array(role),
  minutes: z.number().min(0.5).max(60),
  fixed: yes,
  follow: z.array(text).max(4),
  tip: text,
  path: text,
  stop: text,
  child: text,
  analog: z.string().max(96),
})
export type Question = z.infer<typeof question>
const line = z.strictObject({ question, block: text, priority: yes, fixed: yes })
export type Line = z.infer<typeof line>
const script = z.strictObject({
  id,
  name: text,
  role,
  duration: integer.min(1).max(600),
  lines: z.array(line).min(1),
  version: integer,
  updated: text,
  split: integer,
})
export type Script = z.infer<typeof script>
const person = z.strictObject({
  id,
  name: text.min(1),
  role,
  relation: text,
  birth: date,
  age: text,
  ageAsOf: date,
  photo: text,
  notes: text,
  events: text,
  repeat: list,
  next: date,
})
export type Person = z.infer<typeof person>
const consent = z.strictObject({
  record: yes,
  store: yes,
  family: yes,
  clips: yes,
  full: yes,
  minor: yes,
  guardian: yes,
  child: yes,
  limits: text,
  revoked: yes,
  changed: text,
  log: z.array(text),
})
export type Consent = z.infer<typeof consent>
const timer = z.strictObject({ ms: finite, since: finite.nullable() })
export type Timer = z.infer<typeof timer>
const answer = z.strictObject({
  spoken: text,
  answer: text,
  note: text,
  tc: text,
  quote: text,
  state: z.enum(['open', 'skip', 'answered', 'later', 'declined']),
  private: yes,
  approved: yes,
})
export type Answer = z.infer<typeof answer>
export const markNames = {
  quote: 'Цитата',
  feeling: 'Эмоция',
  story: 'История',
  reels: 'Reels',
  return: 'Вернуться',
  ban: 'Не публиковать',
} as const
const mark = z.strictObject({
  id,
  type: z.enum(Object.keys(markNames) as (keyof typeof markNames)[]),
  qid: id,
  person: id,
  ms: finite,
  note: text,
  approved: yes,
  private: yes,
})
export type Mark = z.infer<typeof mark>
const gear = z.strictObject({ id, title: text, model: text, lens: text, details: text, test: text })
export type Gear = z.infer<typeof gear>
const session = z.strictObject({
  id,
  people: list.min(1).max(2),
  date: z.iso.date(),
  time: text,
  place: text,
  cycle: id,
  ages: notes,
  names: notes,
  script,
  history: z.array(script),
  status: z.enum(['planned', 'live', 'done']),
  created: text,
  started: text,
  ended: text,
  next: date,
  source: text,
  consents: map(consent),
  checklist: map(yes),
  traditions: map(choice),
  notes,
  setup: notes,
  gear: z.array(gear),
  extra: map(choice),
  images: notes,
  life: notes,
  capsule: notes,
  diary: notes,
  logged: yes,
  process: text,
  shots: notes,
  answers: map(map(answer)),
  marks: z.array(mark),
  index: integer,
  talk: timer,
  camera: timer,
  block: timer,
  events: z.array(text),
  portrait: timer,
  minute: timer,
  activePerson: id,
  clipApproved: yes,
  diaryPrivate: yes,
  fragmentQ: text,
})
export type Session = z.infer<typeof session>
const cycle = z.strictObject({ id, year, title: text })
export type Cycle = z.infer<typeof cycle>
const planRow = z.strictObject({
  id,
  first: text,
  story: text,
  reaction: text,
  action: text,
  note: text,
})
export type PlanRow = z.infer<typeof planRow>
const picture = z
  .string()
  .max(5000000)
  .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/)
export const bookShape = z.strictObject({
  schema: z.literal(2),
  rev: integer,
  modified: text,
  interval: integer.min(3).max(5),
  current: id,
  cycles: z.array(cycle).min(1),
  people: z.array(person),
  sessions: z.array(session),
  scripts: z.array(script),
  custom: z.array(question),
  favorites: list,
  priority: list,
  gear: z.array(gear),
  rehearsal: map(yes),
  settings: notes,
  attachments: map(picture),
  plans: z.array(planRow),
  cut: list,
})
export type Book = z.infer<typeof bookShape>
export function uniqueIds(items: { id: string }[]) {
  return new Set(items.map((i) => i.id)).size === items.length
}
export function checkRelations(b: Book) {
  const broken = () => {
    throw new Error('В архиве отсутствуют связанные записи или повторяются идентификаторы.')
  }
  if (
    ![b.people, b.sessions, b.scripts, b.cycles, b.custom, b.plans, b.gear].every(uniqueIds) ||
    !b.cycles.some((c) => c.id === b.current)
  )
    broken()
  if (b.sessions.filter((s) => s.status === 'live').length > 1) broken()
  const hasImg = (k: string) => !k || Object.hasOwn(b.attachments, k)
  if (b.people.some((p) => !hasImg(p.photo))) broken()
  for (const s of b.sessions) {
    if (
      !b.cycles.some((c) => c.id === s.cycle) ||
      !s.people.includes(s.activePerson) ||
      s.index >= s.script.lines.length ||
      !Object.values(s.images).every(hasImg) ||
      !uniqueIds(s.marks)
    )
      broken()
    if (new Set(s.people).size !== s.people.length) broken()
    for (const pid of s.people)
      if (!b.people.some((p) => p.id === pid) || !s.consents[pid] || !s.answers[pid]) broken()
    if (
      s.marks.some(
        (m) => !s.people.includes(m.person) || !s.script.lines.some((l) => l.question.id === m.qid),
      )
    )
      broken()
    if (
      s.people.some(
        (p) =>
          (s.script.role === 'child' || (!!s.ages[p] && Number(s.ages[p]) < 18)) && !s.consents[p].minor,
      )
    )
      broken()
  }
  for (const s of [...b.scripts, ...b.sessions.flatMap((x) => [x.script, ...x.history])]) {
    if (
      !uniqueIds(s.lines.map((l) => l.question)) ||
      s.split >= s.lines.length ||
      s.lines.at(-1)?.question.id !== 'core-11' ||
      s.lines.at(-2)?.question.id !== 'core-10'
    )
      broken()
  }
  return b
}
export function migrate(raw: unknown): Book {
  if (!raw || typeof raw !== 'object' || !('schema' in raw)) throw new Error('Нет версии архива.')
  let data = raw as Record<string, unknown>
  if (raw.schema === 1) {
    const v = raw as Record<string, unknown>
    data = { attachments: {}, plans: [], cut: [], rehearsal: {}, ...v, schema: 2 }
  }
  if (data.schema !== 2)
    throw new Error('Версия архива не поддерживается. Проверьте обновления приложения.')
  const result = bookShape.safeParse(data)
  if (!result.success)
    throw new Error('Структура файла повреждена. Исходный архив оставлен без изменений.')
  return checkRelations(result.data)
}
