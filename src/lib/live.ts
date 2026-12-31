import type { Answer, Mark, Session } from './schema'
import { markNames } from './schema'
import {
  answerFor,
  changeQuestion,
  elapsed,
  tick,
  cameraEvent,
  pauseTalk,
  pauseAll,
  mayStart,
} from './model'
import { now, tc, uid } from './format'
export function currentQuestion(s: Session) {
  return s.script.lines[s.index].question
}
export function identify(s: Session) {
  const a = answerFor(s, currentQuestion(s).id)
  if (!a.tc) a.tc = tc(elapsed(s.camera))
}
export function jump(s: Session, index: number) {
  if (index < 0 || index >= s.script.lines.length || index === s.index) return
  const prev = s.index
  changeQuestion(s, index)
  if (s.people.length > 1) s.activePerson = s.people[index % 2]
  identify(s)
  if (s.script.split === index && prev < index) pauseTalk(s, false)
}
export function recordResult(s: Session, state: Answer['state']) {
  if (!mayStart(s)) return
  const q = currentQuestion(s)
  const a = answerFor(s, q.id)
  a.state = state
  if (!a.tc) a.tc = tc(elapsed(s.camera))
  const other = s.people.find(
    (pid) =>
      pid !== s.activePerson && (!s.answers[pid][q.id]?.state || s.answers[pid][q.id].state === 'open'),
  )
  if (other) {
    s.activePerson = other
    identify(s)
    return 'another'
  }
  if (s.index === s.script.lines.length - 1) {
    pauseTalk(s, false)
    return 'last'
  }
  const pause = s.index + 1 === s.script.split
  jump(s, s.index + 1)
  return pause ? 'break' : 'moved'
}
export function cameraToggle(s: Session) {
  const run = s.camera.since === null
  tick(s.camera, run)
  cameraEvent(s, run ? 'Счётчик камеры продолжен' : 'Счётчик камеры остановлен')
}
export function correctCamera(s: Session, ms: number) {
  const before = tc(elapsed(s.camera))
  s.camera = { ms, since: s.camera.since === null ? null : Date.now() }
  cameraEvent(s, 'Ручная коррекция с ' + before)
}
export function addMark(s: Session, type: Mark['type']) {
  const qid = currentQuestion(s).id
  const mark: Mark = {
    id: uid(),
    ms: elapsed(s.camera),
    person: s.activePerson,
    type,
    qid,
    note: '',
    approved: false,
    private: false,
  }
  s.marks.push(mark)
  if (type === 'ban') {
    for (const pid of s.people) if (s.answers[pid][qid]) s.answers[pid][qid].approved = false
    for (const m of s.marks) if (m.qid === qid) m.approved = false
    if (s.fragmentQ === qid || !s.fragmentQ) s.clipApproved = false
  }
  return markNames[type] + ' · ' + tc(mark.ms)
}
export function finish(s: Session) {
  pauseAll(s)
  s.status = 'done'
  s.ended = now()
  cameraEvent(s, 'Конец отсчёта')
}
