import type {
  Answer,
  Book,
  Choice,
  Consent,
  Gear,
  Line,
  Person,
  Role,
  Script,
  Session,
  Timer,
} from './schema'
import { ageAt, now, tc, today, uid } from './format'

export function newGear(title: string): Gear {
  return { id: uid(), title, model: '', lens: '', details: '', test: '' }
}
export function blankBook(): Book {
  const cycles = Array.from({ length: 11 }, (_, i) => ({ id: uid(), year: 2027 + i * 5, title: '' }))
  return {
    schema: 2,
    rev: 0,
    modified: '',
    current: cycles[0].id,
    cycles,
    interval: 5,
    people: [],
    sessions: [],
    scripts: [],
    custom: [],
    favorites: [],
    priority: [],
    gear: ['Камера', 'Телефон', 'Штатив', 'Петлички'].map(newGear),
    rehearsal: {},
    settings: {},
    attachments: {},
    plans: [],
    cut: [],
  }
}
export function newPerson(name: string, role: Role): Person {
  return {
    id: uid(),
    name: name.trim(),
    role,
    relation: '',
    birth: '',
    age: '',
    ageAsOf: today(),
    photo: '',
    notes: '',
    events: '',
    repeat: [],
    next: '',
  }
}
export function blankConsent(minor = false): Consent {
  return {
    record: false,
    store: false,
    family: false,
    clips: false,
    full: false,
    minor,
    guardian: false,
    child: false,
    limits: '',
    revoked: false,
    changed: '',
    log: [],
  }
}
export const permit = (c: Consent) =>
  c.record && c.store && !c.revoked && (!c.minor || (c.child && c.guardian))
export const mayStart = (s: Session) => s.people.every((pid) => permit(s.consents[pid]))
export const allowed = (s: Session, mode: 'family' | 'clips' | 'full') =>
  s.people.every((pid) => {
    const c = s.consents[pid]
    return permit(c) && c[mode] && !c.limits.trim()
  })
export function blocked(s: Session, qid: string) {
  return (
    !qid ||
    s.people.some((k) => s.answers[k]?.[qid]?.private || s.answers[k]?.[qid]?.state === 'declined') ||
    s.marks.some((m) => m.qid === qid && (m.private || m.type === 'ban'))
  )
}
export const canShareFull = (s: Session) =>
  allowed(s, 'full') &&
  !s.diaryPrivate &&
  s.script.lines.every((l) => !blocked(s, l.question.id)) &&
  !s.marks.some((m) => m.type === 'ban' || m.private)
export function blankAnswer(): Answer {
  return {
    spoken: '',
    answer: '',
    note: '',
    tc: '',
    quote: '',
    state: 'open',
    private: false,
    approved: false,
  }
}
export const zero = (): Timer => ({ ms: 0, since: null })
export const elapsed = (t: Timer, at = Date.now()) =>
  t.ms + (t.since === null ? 0 : Math.max(at - t.since, 0))
export function tick(t: Timer, run: boolean, at = Date.now()) {
  t.ms = elapsed(t, at)
  t.since = run ? at : null
}
export const cameraEvent = (s: Session, text: string) => {
  s.events.push(tc(elapsed(s.camera)) + ' · ' + text + ' · ' + new Date().toLocaleTimeString('ru-RU'))
}
export function pauseTalk(s: Session, run: boolean, at = Date.now()) {
  tick(s.talk, run, at)
  tick(s.block, run, at)
}
export function pauseAll(s: Session) {
  const at = Date.now()
  pauseTalk(s, false, at)
  tick(s.camera, false, at)
  tick(s.portrait, false, at)
  tick(s.minute, false, at)
}
export function changeQuestion(s: Session, index: number) {
  if (index < 0 || index >= s.script.lines.length) return
  if (s.script.lines[index].block !== s.script.lines[s.index].block)
    s.block = { ms: 0, since: s.talk.since === null ? null : Date.now() }
  s.index = index
}
export function sessionFor(
  script: Script,
  people: Person[],
  cycle: string,
  date = today(),
  time = '',
  place = '',
  gear: Gear[] = [],
): Session {
  const ids = people.map((p) => p.id)
  const dict = <T>(fn: (p: Person) => T): Record<string, T> =>
    Object.fromEntries(people.map((p) => [p.id, fn(p)]))
  return {
    id: uid(),
    people: ids,
    names: dict((p) => p.name),
    date,
    time,
    place,
    cycle,
    ages: dict((p) => ageAt(p, date)),
    script: structuredClone(script),
    history: [],
    status: 'planned',
    created: now(),
    started: '',
    ended: '',
    next: '',
    source: '',
    consents: dict((p) => {
      const a = ageAt(p, date)
      return blankConsent((a !== '' ? +a < 18 : p.role === 'child') || script.role === 'child')
    }),
    checklist: {},
    traditions: {},
    notes: {},
    setup: {},
    gear: structuredClone(gear),
    extra: {},
    images: {},
    life: {},
    capsule: {},
    diary: {},
    logged: false,
    process: 'Исходники',
    shots: {},
    answers: dict(() => ({})),
    marks: [],
    index: 0,
    talk: zero(),
    camera: zero(),
    block: zero(),
    events: [],
    portrait: zero(),
    minute: zero(),
    activePerson: ids[0],
    clipApproved: false,
    diaryPrivate: false,
    fragmentQ: '',
  }
}
export function answerFor(s: Session, qid: string, pid = s.activePerson) {
  return (s.answers[pid][qid] ??= blankAnswer())
}
export const participants = (s: Session) => s.people.map((id) => s.names[id]).join(' и ')
export const byDate = (a: Session, b: Session) =>
  (a.date + a.time + a.created).localeCompare(b.date + b.time + b.created)
export const doneCount = (s: Session) =>
  s.script.lines.filter((l) => s.people.every((p) => s.answers[p][l.question.id]?.state === 'answered'))
    .length
export function pending(s: Session) {
  return s.script.lines.filter((l) =>
    s.people.some(
      (pid) => !['answered', 'declined'].includes(s.answers[pid][l.question.id]?.state ?? 'open'),
    ),
  )
}
export function traditionState(s: Session, key: string): Choice | 'na' {
  if (key === 'parent' && !['mom', 'dad'].includes(s.script.role)) return 'na'
  if (s.traditions[key] && s.traditions[key] !== 'todo') return s.traditions[key]
  const ids =
    key === 'core'
      ? Array.from({ length: 10 }, (_, i) => 'core-' + (i + 1))
      : key === 'final'
        ? ['core-11']
        : key === 'parent'
          ? ['peers']
          : []
  if (!ids.length) return 'todo'
  const states = s.people.flatMap((pid) => ids.map((id) => s.answers[pid][id]?.state))
  if (states.every((x) => x === 'answered')) return 'done'
  if (states.includes('declined')) return 'declined'
  if (states.some((x) => x === 'later' || x === 'skip')) return 'later'
  return 'todo'
}
export function totals(lines: Line[], duration: number) {
  const n = lines.length,
    regular = lines.filter((l) => l.fixed).length
  const estimate = lines.reduce((a, l) => a + l.question.minutes, 0)
  const margins = duration <= 30 ? 3 : duration >= 90 ? 12 : 7
  const actual = Math.round(estimate * 1.25 + margins)
  return { n, regular, percent: n ? Math.round((100 * regular) / n) : 0, estimate, actual, margins }
}
export function toggle(list: string[], id: string) {
  const i = list.indexOf(id)
  if (i < 0) list.push(id)
  else list.splice(i, 1)
}
export const numbered = (b: Book, id: string) => {
  const i = b.cycles.findIndex((c) => c.id === id)
  const c = b.cycles[i]
  return c?.title || 'Цикл ' + String(i + 1).padStart(2, '0')
}
export function clearUnreferenced(b: Book) {
  const used = new Set([
    ...b.people.map((p) => p.photo),
    ...b.sessions.flatMap((s) => Object.values(s.images)),
  ])
  for (const key in b.attachments) if (!used.has(key)) delete b.attachments[key]
}
