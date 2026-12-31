import { useMemo, useState } from 'react'
import { ArrowRight, Plus, Clock3 } from 'lucide-react'
import { edit, useBook } from '../lib/store'
import { newPerson, numbered, sessionFor, byDate } from '../lib/model'
import { treatment, addQuestion, asLine, catalogue, intros, lineText } from '../content/scripts'
import { roleKeys, roles, type Role, type Person, type Script } from '../lib/schema'
import { ageAt, frame, route, today, pretty } from '../lib/format'
import {
  Button,
  Field,
  Select,
  Group,
  LinkButton,
  Head,
  Notice,
  Label,
  SubHead,
  Tabs,
  Empty,
  NextLink,
  type Opt,
} from '../components/UI'
import { Meetings, PersonFields, PersonChooser } from '../components/People'
import { roleOptions } from '../components/Questions'
import { LengthSelect, Stats } from './Scripts'
import { Rehearsal } from '../components/Checklists'
import './shoot.css'

export function Shoot({ parts }: { parts: string[] }) {
  const b = useBook(),
    [, tab] = parts
  const upcoming = b.sessions.filter((s) => s.status !== 'done').sort(byDate)
  const other = b.sessions.filter((s) => s.status === 'done')
  if (tab === 'new') return <NewMeeting key={parts.join('/')} parts={parts} />
  return (
    <div className="wrap page">
      <Head title="Съёмка" over="Режиссёрская книга　/　03">
        <LinkButton to="shoot/new">
          <Plus />
          Новая встреча
        </LinkButton>
      </Head>
      <Tabs
        active={tab === 'rehearsal' ? 'shoot/rehearsal' : 'shoot'}
        items={[
          ['shoot', 'План съёмок'],
          ['shoot/rehearsal', 'Пробный прогон'],
        ]}
      />
      {tab === 'rehearsal' ? (
        <Rehearsal />
      ) : (
        <>
          {upcoming.length ? (
            <>
              <SubHead title="Впереди" />
              <Meetings list={upcoming} />
            </>
          ) : (
            <div className="start-shot">
              <img src={frame('camera')} alt="Штатив с камерой перед пустым креслом" />
              <div className="flow">
                <Label>До начала записи</Label>
                <h2>{other.length ? 'Новая встреча' : 'Первый разговор'}</h2>
                <p>
                  Назначьте встречу, выберите сценарий и уточните согласия. Можно подготовить всё
                  заранее. Таймер не управляет камерами.
                </p>
                <Group>
                  <LinkButton to={other.length ? 'shoot/new' : 'shoot/new/self'} arrow>
                    {other.length ? 'Запланировать' : 'Записать себя'}
                  </LinkButton>
                  <NextLink to="shoot/rehearsal">Пробный прогон</NextLink>
                </Group>
              </div>
            </div>
          )}
          {other.length > 0 && (
            <>
              <SubHead title="Завершённые">
                <NextLink to="archive/sessions">Все записи</NextLink>
              </SubHead>
              <Meetings compact list={other.sort(byDate).slice(-4)} />
            </>
          )}
          <div className="shoot-links">
            <NextLink to="learn/diagrams">Схемы комнаты</NextLink>
            <NextLink to="learn/gear">Комплект и настройки</NextLink>
            <NextLink to="learn/listen">Шпаргалка интервьюера</NextLink>
          </div>
        </>
      )}
    </div>
  )
}
function NewMeeting({ parts }: { parts: string[] }) {
  const b = useBook()
  const [, , type, key, minute] = parts
  const saved = type === 'script' ? b.scripts.find((s) => s.id === key) : undefined
  const source = type === 'continue' ? b.sessions.find((s) => s.id === key) : undefined
  const pre = b.people.find((p) => p.id === type)
  const initial =
    source?.script.role ||
    saved?.role ||
    pre?.role ||
    (type === 'role' && roleKeys.includes(key as Role) ? (key as Role) : 'self')
  const [role, setRole] = useState<Role>(initial),
    [length, len] = useState(
      source?.script.duration ||
        saved?.duration ||
        ([15, 30, 60, 90, 120].includes(+minute) ? +minute : initial === 'child' ? 15 : 60),
    )
  const [scriptId, choose] = useState(saved?.id || '')
  const upcomingYear = pre?.next && pre.next >= today() ? +pre.next.slice(0, 4) : 0
  const [cycle, setCycle] = useState(
    b.cycles.find((c) => Math.abs(c.year - upcomingYear) <= 1)?.id || b.current,
  )
  const [date, setDate] = useState(pre?.next && pre.next >= today() ? pre.next : today())
  const [time, setTime] = useState(''),
    [place, setPlace] = useState('')
  function findPeople(r: Role) {
    return (r === 'pair' ? ['mom', 'dad'] : [r === 'closing' ? 'self' : r]).map(
      (x) => b.people.find((p) => p.role === x)?.id || '',
    )
  }
  const [ids, setIds] = useState<string[]>(source?.people || (pre ? [pre.id] : findPeople(role)))
  function blanks(r: Role) {
    return r === 'pair'
      ? [newPerson('', 'mom'), newPerson('', 'dad')]
      : [newPerson('', r === 'closing' ? 'self' : r)]
  }
  const [drafts, setDrafts] = useState<Person[]>(() => blanks(role))
  const people = ids.map((k, i) => b.people.find((p) => p.id === k) || drafts[i])
  const used = b.scripts.find((s) => s.id === scriptId)
  const previous = b.sessions
    .filter((s) => s.status === 'done' && s.people.some((p) => ids.includes(p)))
    .sort(byDate)
    .at(-1)
  function reset(r: Role) {
    setRole(r)
    setIds(findPeople(r))
    setDrafts(blanks(r))
    choose('')
    len(r === 'child' ? 15 : 60)
  }
  const valid =
    people.every((p) => p?.name.trim()) && !!date && people.every((p) => !p.birth || p.birth <= date)
  const wrongAudience =
    role !== 'child' &&
    people.some((p) => {
      const age = ageAt(p, date)
      return age !== '' ? +age < 18 : p.role === 'child'
    })
  const script: Script = useMemo(() => {
    if (source) {
      const lines = source.script.lines.filter(
        (l) =>
          source.people.some(
            (pid) =>
              !['answered', 'declined'].includes(source.answers[pid][l.question.id]?.state ?? 'open'),
          ) || ['core-10', 'core-11'].includes(l.question.id),
      )
      return {
        ...source.script,
        name: 'Продолжение · ' + roles[source.script.role],
        lines,
        split: role === 'child' && lines.length > 7 ? 5 : 0,
      }
    }
    const repeats = ids.flatMap((id) => b.people.find((p) => p.id === id)?.repeat ?? [])
    if (!used) return treatment(role, length, b, repeats)
    let lines = used.lines
    for (const id of repeats) {
      const q = catalogue(b).find((q) => q.id === id)
      if (q && (role !== 'child' || q.roles.includes('child')))
        lines = addQuestion(lines, asLine(q, false, true))
    }
    return {
      ...used,
      lines: lines.map((l) => (repeats.includes(l.question.id) ? { ...l, fixed: true } : l)),
    }
  }, [source, ids, b, role, length, used])
  const active = b.cycles.find((c) => c.id === cycle)!
  if ((type === 'continue' && !source) || (type === 'script' && !saved))
    return (
      <div className="wrap page-head">
        <Empty
          title="Материал не найден"
          action={<LinkButton to="shoot/new">К новой встрече</LinkButton>}
        >
          Проверьте выбранный архив.
        </Empty>
      </div>
    )
  function submit() {
    if (!valid || wrongAudience) return
    const pList = people.map((p) => ({ ...p, name: p.name.trim() }))
    const myAge = ageAt(
      b.people.find((p) => p.role === 'self') ??
        pList.find((p) => p.role === 'self') ??
        newPerson('', 'self'),
      date,
    )
    const s = sessionFor(script, pList, cycle, date, time, place, b.gear)
    for (const l of s.script.lines) l.question.text = lineText(l.question, myAge)
    if (source) s.source = source.id
    edit((d) => {
      for (const person of pList) {
        if (!d.people.some((p) => person.id === p.id)) d.people.push(person)
      }
      d.sessions.push(s)
      d.current = cycle
    })
    route('session/' + s.id)
  }
  return (
    <div className="wrap page">
      <Head
        back={['shoot', 'План съёмок']}
        title={source ? 'Продолжение разговора' : 'Новая встреча'}
        lede="Сначала договоритесь о записи. Таймер и заметки откроются после проверки согласий."
      />
      <form
        className="aside-grid"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <div className="flow">
          <Label>01　/　Участники</Label>
          {!source && (
            <Select
              label="Сценарий для встречи"
              options={roleOptions}
              value={role}
              onChange={(v) => reset(v as Role)}
            />
          )}
          <p>{intros[role]}</p>
          {ids.map((id, i) => (
            <div className="flow tight" key={i}>
              {!source ? (
                <PersonChooser
                  index={i}
                  role={role}
                  id={id}
                  exclude={ids[1 - i]}
                  setId={(v) => setIds(ids.map((item, k) => (k === i ? v : item)))}
                />
              ) : (
                <h3>{people[i].name}</h3>
              )}
              {!id && (
                <div className="sheet">
                  <PersonFields
                    showRole={false}
                    person={drafts[i]}
                    change={(p) => setDrafts(drafts.map((v, k) => (k === i ? p : v)))}
                  />
                </div>
              )}
            </div>
          ))}
          {wrongAudience && (
            <Notice variant="danger">
              Для несовершеннолетнего выберите детский сценарий. Он предусматривает отдельное согласие
              ребёнка и родителя.
            </Notice>
          )}
          {people.some((p) => p?.birth && p.birth > date) && (
            <Notice variant="danger">Встреча не может быть раньше даты рождения.</Notice>
          )}
          {previous && (
            <Notice>
              Предыдущая запись · {pretty(previous.date)}. Перед встречей посмотрите{' '}
              <a className="text-link" href={'#session/' + previous.id + '/setup'}>
                план комнаты
              </a>{' '}
              и предложите открыть{' '}
              <a className="text-link" href={'#session/' + previous.id + '/capsule'}>
                капсулу времени
              </a>
              .
            </Notice>
          )}
          <hr />
          <Label>02　/　Сценарий</Label>
          {source ? (
            <p>
              Перенесены оставшиеся и пропущенные вопросы. Послание и финал остаются в конце. Если они
              уже прозвучали, их можно пропустить.
            </p>
          ) : (
            <>
              <Select
                label="Версия"
                value={scriptId}
                onChange={choose}
                options={[
                  ['', 'Готовый сценарий'],
                  ...b.scripts
                    .filter((s) => s.role === role)
                    .map((s) => [s.id, s.name] as [string, string]),
                ]}
              />
              {!used && <LengthSelect role={role} value={length} onChange={len} />}
            </>
          )}
          <Stats script={script} />
          {role === 'closing' && <NextLink to="post/final">Сначала собрать план реакции</NextLink>}
        </div>
        <aside className="flow sheet">
          <Label>03　/　Время и место</Label>
          <Select
            label="Цикл"
            value={cycle}
            onChange={setCycle}
            options={b.cycles.map((c) => [c.id, numbered(b, c.id) + ' · ' + c.year] as Opt)}
          />
          <Field
            label="Дата съёмки"
            type="date"
            min="1800-01-01"
            max="9999-12-31"
            required
            value={date}
            onChange={setDate}
          />
          <Field label="Время" type="time" value={time} onChange={setTime} />
          <Field label="Место" placeholder="Например, дома" value={place} onChange={setPlace} />
          {date && Math.abs(+date.slice(0, 4) - active.year) > 1 && (
            <Notice>
              <Clock3 />
              Год встречи отличается от выбранного цикла. Проверьте дату.
            </Notice>
          )}
          <Button type="submit" disabled={!valid || wrongAudience}>
            Создать встречу
            <ArrowRight />
          </Button>
          <small>
            Дальше можно изменить вопросы, пройти чек-лист и открыть интервью. Данные останутся в этом
            браузере.
          </small>
        </aside>
      </form>
    </div>
  )
}
