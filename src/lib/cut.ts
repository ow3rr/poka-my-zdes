import type { Book, Session } from './schema'
import { markNames } from './schema'
import { allowed, blocked, mayStart, byDate, participants } from './model'
import { tc, pretty } from './format'
export type Clip = {
  id: string
  sid: string
  name: string
  date: string
  time: string
  text: string
  qid: string
  title: string
  type: string
  self: boolean
  public: boolean
  family: boolean
}
function eligible(s: Session) {
  return s.status === 'done' && mayStart(s) && s.people.every((pid) => !s.consents[pid].limits.trim())
}
// Store references only. Re-evaluate the entire selection on every read so a
// restriction or withdrawal cannot leave a cached quote in a cut or a plan.
export function clips(b: Book) {
  const out: Clip[] = []
  for (const s of b.sessions.filter(eligible).sort(byDate)) {
    function push(
      key: string,
      pid: string,
      qid: string,
      text: string,
      time: string,
      kind: string,
      approved: boolean,
    ) {
      if (blocked(s, qid) || (!text.trim() && !time.trim())) return
      const line = s.script.lines.find((x) => x.question.id === qid)
      if (!line) return
      out.push({
        id: s.id + '-' + key,
        sid: s.id,
        name: pid ? s.names[pid] : participants(s),
        date: pretty(s.date, true),
        time,
        text,
        qid,
        title: line.question.text,
        type: kind,
        self: s.script.role === 'self',
        public: approved && allowed(s, 'clips'),
        family: allowed(s, 'family'),
      })
    }
    for (const [i, pid] of s.people.entries()) {
      for (const [j, l] of s.script.lines.entries()) {
        const qid = l.question.id,
          a = s.answers[pid][qid]
        if (a && (a.quote || a.answer || a.state === 'answered'))
          push('a' + i + '-' + j, pid, qid, a.quote || a.answer, a.tc, 'Ответ', a.approved)
      }
    }
    for (const m of s.marks)
      if (m.type !== 'ban' && !m.private)
        push('m-' + m.id, m.person, m.qid, m.note, tc(m.ms), markNames[m.type], m.approved)
    if (!s.diaryPrivate && s.fragmentQ && (s.diary.clip || s.diary.quote))
      push(
        'd',
        '',
        s.fragmentQ,
        [s.diary.quote, s.diary.clip].filter(Boolean).join(' · '),
        s.diary.tc || '',
        'Дневник',
        s.clipApproved,
      )
  }
  return out
}
export function archiveSize(
  rates: number[],
  minutes: number,
  people: number,
  cycles: number,
  copies: number,
) {
  const rate = rates.reduce((sum, n) => sum + Math.max(0, n), 0)
  const once = (rate * 60 * minutes) / 8000
  const originals = once * people * cycles
  return { once, originals, total: originals * copies }
}
export const cropWidth = (100 * 9 * 9) / (16 * 16)
export const cropX = (position: number) => Math.max(0, Math.min(1, position)) * (100 - cropWidth)
