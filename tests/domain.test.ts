import { strFromU8, unzipSync, zipSync } from 'fflate'
import { makeBundle, readBundle } from '../src/lib/bundle'
import { describe, it, expect } from 'vitest'
import { core } from '../src/content/core'
import { rooms } from '../src/content/rooms'
import {
  catalogue,
  questions,
  treatment,
  addQuestion,
  reorder,
  asLine,
  protectedText,
} from '../src/content/scripts'
import { roleKeys, uniqueIds, migrate, type Book } from '../src/lib/schema'
import {
  blankBook,
  answerFor,
  newPerson,
  sessionFor,
  allowed,
  blocked,
  mayStart,
  permit,
  totals,
  pauseTalk,
  elapsed,
  tick,
  traditionState,
  canShareFull,
} from '../src/lib/model'
import { pack, unpack, differences, checksum } from '../src/lib/backup'
import { addMark, jump, recordResult, cameraToggle, finish } from '../src/lib/live'
import { revoke, updateConsent } from '../src/components/Consents'
import { clips, archiveSize, cropWidth, cropX } from '../src/lib/cut'
import { plusYears, parseTC, ageAt, tc } from '../src/lib/format'
import { comparable } from '../src/pages/Archive'

function fixture() {
  const b = blankBook()
  const p = newPerson('Тест', 'self')
  b.people.push(p)
  const script = treatment('self', 60, b)
  b.scripts.push(script)
  const s = sessionFor(script, [p], b.current)
  b.sessions.push(s)
  const pid = p.id
  return { b, p, pid, s, script }
}
describe('Content and templates', () => {
  it('starts empty with a multi-decade timeline', () => {
    const b = blankBook()
    expect(b.people.length + b.sessions.length + b.scripts.length).toBe(0)
    expect(b.cycles[0].year).toBe(2027)
    expect(b.cycles.at(-1)!.year - b.cycles[0].year).toBeGreaterThanOrEqual(40)
    expect(rooms.length).toBe(9)
    expect(migrate(b)).toEqual(b)
  })
  it('unique cards contain original coaching and follow-ups', () => {
    expect(questions.length).toBeGreaterThanOrEqual(120)
    expect(uniqueIds(questions)).toBe(true)
    expect(new Set(questions.map((q) => q.text)).size).toBe(questions.length)
    expect(new Set(questions.map((q) => q.tip)).size).toBe(questions.length)
    for (const q of questions) {
      expect([2, 3, 4]).toContain(q.follow.length)
      expect([q.tip, q.goal, q.value, q.path, q.stop, ...q.follow].every(Boolean)).toBe(true)
      if (q.analog) expect(questions.find((x) => x.id === q.analog)).toBeDefined()
    }
    expect(core.map((q) => q.id)).toEqual(Array.from({ length: 11 }, (_, i) => 'core-' + (i + 1)))
    expect(core[10].text).toBe(
      'Что из того, что есть в твоей жизни сегодня, ты больше всего хотел бы сохранить навсегда?',
    )
    const b = blankBook()
    b.custom = questions
    expect(migrate(b).custom.length).toBe(questions.length)
  })
  for (const r of roleKeys)
    it('preserves the full core, order and balance for ' + r, () => {
      const b = blankBook()
      for (const minutes of r === 'child' ? [15, 30] : [30, 60, 90, 120]) {
        const s = treatment(r, minutes, b)
        const { percent } = totals(s.lines, minutes)
        const ids = s.lines.map((l) => l.question.id)
        expect(new Set(ids).size).toBe(ids.length)
        expect(ids.slice(-2)).toEqual(['core-10', 'core-11'])
        expect(ids.filter((x) => x.startsWith('core-')).length).toBe(11)
        if (r === 'child') expect(s.lines.every((l) => l.question.roles.includes('child'))).toBe(true)
        else {
          expect(percent).toBeGreaterThanOrEqual(70)
          expect(percent).toBeLessThanOrEqual(80)
        }
        if (r === 'mom' || r === 'dad') expect(ids).toContain('peers')
        expect(s.split).toBeLessThan(ids.length - 1)
        b.scripts.push(s)
      }
      expect(migrate(b).scripts.length).toBe(b.scripts.length)
    })
  it('customizations do not rewrite protected or historical wording', () => {
    const { s, b } = fixture()
    b.custom.push(
      { ...core[0], text: 'Другая версия' },
      { ...questions.find((q) => q.id === 'selfStart')!, text: 'Правка' },
    )
    const edited = catalogue(b)
    expect(edited.find((q) => q.id === core[0].id)!.text).toBe(core[0].text)
    expect(s.script.lines[0].question.text).not.toBe('Правка')
    expect(edited.find((q) => q.id === 'selfStart')!.text).toBe('Правка')
    expect(protectedText('peers')).toBe(true)
  })
  it('does not drag across the signature ending or duplicate a question', () => {
    const { script } = fixture()
    const after = reorder(script.lines, 0, 500)
    expect(after.slice(-2)).toEqual(script.lines.slice(-2))
    expect(addQuestion(after, asLine(core[0]))).toEqual(after)
  })
})
describe('Session and privacy', () => {
  it('times talk, camera and current block independently', () => {
    const { s } = fixture()
    pauseTalk(s, true, 100)
    tick(s.camera, true, 100)
    pauseTalk(s, false, 3100)
    expect(elapsed(s.camera, 5100)).toBe(5000)
    expect(elapsed(s.talk, 5100)).toBe(3000)
    expect(elapsed(s.block, 5100)).toBe(3000)
    cameraToggle(s)
    expect(s.camera.since).toBeNull()
    jump(s, s.script.lines.length - 1)
    expect(elapsed(s.block)).toBe(0)
    expect(elapsed(s.talk)).toBe(3000)
  })
  it('requires both child and guardian, including after withdrawal', () => {
    const { s, pid } = fixture()
    const c = s.consents[pid]
    updateConsent(s, pid, { minor: true, record: true, store: true })
    expect(permit(c)).toBe(false)
    updateConsent(s, pid, { child: true })
    expect(permit(c)).toBe(false)
    updateConsent(s, pid, { guardian: true })
    expect(permit(c)).toBe(true)
    revoke(s, pid)
    expect(mayStart(s)).toBe(false)
    expect(c.guardian).toBe(false)
  })
  it('keeps speakers distinct and waits for both in a joint interview', () => {
    const b = blankBook(),
      p = newPerson('А', 'mom'),
      q = newPerson('Б', 'dad')
    const s = sessionFor(treatment('pair', 60, b), [p, q], b.current)
    for (const pid of s.people) updateConsent(s, pid, { record: true, store: true, clips: true })
    expect(recordResult(s, 'answered')).toBe('another')
    expect(s.activePerson).toBe(q.id)
    expect(s.index).toBe(0)
    expect(recordResult(s, 'declined')).toBe('moved')
    expect(s.index).toBe(1)
    expect(allowed(s, 'clips')).toBe(true)
    revoke(s, q.id)
    expect(allowed(s, 'clips')).toBe(false)
  })
  it('recomputes access for marks, answers and diary items', () => {
    const { b, s, pid } = fixture()
    expect(allowed(s, 'clips')).toBe(false)
    const id = s.script.lines[0].question.id
    updateConsent(s, pid, { record: true, store: true })
    const a = answerFor(s, id)
    a.answer = 'Фрагмент'
    s.diary.quote = 'Фрагмент'
    s.fragmentQ = id
    addMark(s, 'quote')
    finish(s)
    expect(clips(b)).toHaveLength(3)
    expect(clips(b).some((c) => c.public)).toBe(false)
    updateConsent(s, pid, { clips: true, full: true, family: true })
    expect(clips(b).some((c) => c.public)).toBe(false)
    a.approved = true
    s.marks[0].approved = true
    s.clipApproved = true
    expect(clips(b).filter((c) => c.public)).toHaveLength(3)
    expect(canShareFull(s)).toBe(true)
    addMark(s, 'ban')
    expect(blocked(s, id)).toBe(true)
    expect(canShareFull(s)).toBe(false)
    expect(clips(b)).toHaveLength(0)
    s.marks.pop()
    expect(clips(b).some((c) => c.public)).toBe(false)
    updateConsent(s, pid, { limits: 'Закрыто' })
    expect(clips(b)).toHaveLength(0)
    updateConsent(s, pid, { limits: '' })
    revoke(s, pid)
    expect(clips(b)).toHaveLength(0)
  })
  it('compares dated sessions and marks answered traditions', () => {
    const { b, s, p, pid } = fixture()
    const other = sessionFor(s.script, [p], b.cycles[1].id, plusYears(s.date, 5))
    b.sessions.push(other)
    for (const t of b.sessions) {
      updateConsent(t, pid, { record: true, store: true })
      for (const q of core) answerFor(t, q.id).state = 'answered'
      finish(t)
      expect(traditionState(t, 'core')).toBe('done')
      expect(traditionState(t, 'final')).toBe('done')
    }
    expect(comparable(b, 'years', pid, 'core-1', '', false)).toHaveLength(2)
    expect(comparable(b, 'people', '', 'core-1', b.current, false)).toHaveLength(1)
  })
})
describe('Portable archive', () => {
  it('checks individual photos in the portable ZIP', async () => {
    const { b, p } = fixture()
    p.photo = 'picture'
    const image = await import('node:fs/promises').then((fs) => fs.readFile('public/icons/icon-192.png'))
    b.attachments[p.photo] = 'data:image/png;base64,' + image.toString('base64')
    const bundle = await makeBundle(b)
    expect(await readBundle(bundle)).toEqual(b)
    const files = unzipSync(bundle)
    expect(strFromU8(files['archive.json'])).not.toContain('base64,')
    files['images/picture.png'][10] ^= 1
    await expect(readBundle(zipSync(files, { level: 0 }))).rejects.toThrow('Фотография')
    delete files['images/picture.png']
    await expect(readBundle(zipSync(files, { level: 0 }))).rejects.toThrow()
  })
  it('restores a serialized snapshot with checked relationships', async () => {
    const { b, s } = fixture()
    addMark(s, 'story')
    const raw = await pack(b)
    expect(await unpack(raw)).toEqual(b)
    const x = JSON.parse(raw)
    x.payload.sessions[0].place = 'Изменено'
    await expect(unpack(JSON.stringify(x))).rejects.toThrow('сумма')
    x.payload.people = []
    x.sha256 = await checksum(x.payload)
    await expect(unpack(JSON.stringify(x))).rejects.toThrow('связанные')
    await expect(unpack('[]')).rejects.toThrow()
    await expect(unpack('{')).rejects.toThrow()
  })
  it('migrates the former schema, refuses future data and previews conflicts', () => {
    const { b } = fixture()
    const old: Partial<Book> = { ...b }
    delete old.attachments
    delete old.plans
    delete old.cut
    expect(migrate({ ...old, schema: 1 })).toEqual(b)
    expect(() => migrate({ ...b, schema: 99 })).toThrow()
    const other = structuredClone(b)
    other.people[0].name = 'Изменено'
    other.sessions = []
    const diff = differences(b, other)
    expect(diff[0].conflicts).toBe(1)
    expect(diff[1].lost).toBe(1)
  })
})
describe('Units and dates', () => {
  it('uses the entire capture before multiplying copies', () => {
    expect(archiveSize([100, 0], 60, 1, 1, 3)).toEqual({ once: 45, originals: 45, total: 135 })
    expect(archiveSize([50, 50], 60, 2, 3, 2).total).toBe(540)
    expect((3840 * cropWidth) / 100).toBe(1215)
    expect(cropX(1) + cropWidth).toBe(100)
  })
  it('formats time, corrects for birthdays and leap years', () => {
    expect(tc(parseTC('02:11:59')!)).toBe('02:11:59')
    expect(parseTC('02:61:00')).toBe(null)
    expect(plusYears('2000-02-29', 5)).toBe('2005-02-28')
    const p = { age: '', birth: '2000-01-02', ageAsOf: '' }
    expect(ageAt(p, '2020-01-01')).toBe('19')
    expect(ageAt(p, '2020-01-02')).toBe('20')
  })
})

describe('Safety when the scope of consent changes', () => {
  it('ends a live record on withdrawal and suspends the source clocks', () => {
    const { s, pid } = fixture()
    updateConsent(s, pid, { record: true, store: true })
    s.status = 'live'
    pauseTalk(s, true)
    tick(s.camera, true)
    revoke(s, pid)
    expect(s.status).toBe('done')
    expect(s.camera.since).toBeNull()
    expect(s.talk.since).toBeNull()
  })
  it('uses separate age-appropriate prompts and keeps all source texts', () => {
    const s = treatment('child', 15, blankBook())
    for (const q of core) {
      const made = s.lines.find((l) => l.question.id === q.id)!.question
      expect(made.text).toBe(q.text)
      expect(made.follow).not.toEqual(q.follow)
    }
  })
})
