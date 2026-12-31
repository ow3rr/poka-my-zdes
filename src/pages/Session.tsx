import { useState } from 'react'
import { Archive, ArrowRight, CalendarCheck, Edit3, Play, Trash2 } from 'lucide-react'
import type { Session, Script } from '../lib/schema'
import { identify } from '../lib/live'
import { roles } from '../lib/schema'
import { ageAt, now, pretty, route, today, years, tc } from '../lib/format'
import {
  mayStart,
  pending,
  participants,
  elapsed,
  clearUnreferenced,
  numbered,
  tick,
  pauseTalk,
  zero,
  cameraEvent,
} from '../lib/model'
import { edit, getBook, patchSession, useBook } from '../lib/store'
import { Checklists, checksTotal, SilentTimer } from '../components/Checklists'
import { Consents, ConsentStatus, updateConsent } from '../components/Consents'
import {
  Button,
  Field,
  Fold,
  Group,
  Head,
  Label,
  LinkButton,
  NextLink,
  Notice,
  Select,
  Tabs,
  Empty,
  Modal,
  Check,
} from '../components/UI'
import { Setup } from '../components/Setup'
import { Answers } from '../components/Responses'
import { Diary, Capsule } from '../components/Diary'
import { PrintActions, ScriptEditor } from './Scripts'
import { intros } from '../content/scripts'

function Appointment({ s, onClose }: { s: Session; onClose: () => void }) {
  const b = useBook()
  const [data, set] = useState({
    date: s.date,
    time: s.time,
    place: s.place,
    ages: s.ages,
    cycle: s.cycle,
  })
  const people = s.people.map((pid) => b.people.find((p) => p.id === pid)!)
  function dateChange(date: string) {
    set({ ...data, date, ages: Object.fromEntries(people.map((p) => [p.id, ageAt(p, date)])) })
  }
  return (
    <Modal title="Данные встречи" onClose={onClose}>
      <form
        className="flow"
        onSubmit={(e) => {
          e.preventDefault()
          patchSession(s.id, (d) => {
            Object.assign(d, data)
            for (const p of d.people)
              if (d.ages[p] && +d.ages[p] < 18 && !d.consents[p].minor)
                updateConsent(d, p, { minor: true })
          })
          onClose()
        }}
      >
        <Select
          label="Цикл"
          value={data.cycle}
          options={b.cycles.map((c) => [c.id, numbered(b, c.id) + ' · ' + c.year])}
          onChange={(cycle) => set({ ...data, cycle })}
        />
        <div className="fields">
          <Field
            label="Дата съёмки"
            type="date"
            min={
              people
                .map((p) => p.birth)
                .sort()
                .at(-1) || '1800-01-01'
            }
            max="9999-12-31"
            required
            value={data.date}
            onChange={dateChange}
          />
          <Field
            label="Время"
            type="time"
            value={data.time}
            onChange={(time) => set({ ...data, time })}
          />
        </div>
        <Field label="Место" value={data.place} onChange={(place) => set({ ...data, place })} />
        {people.map((p) => (
          <Field
            key={p.id}
            label={'Возраст при записи · ' + s.names[p.id]}
            value={data.ages[p.id]}
            type="number"
            min="0"
            max="125"
            onChange={(v) => set({ ...data, ages: { ...data.ages, [p.id]: v } })}
          />
        ))}
        <Button type="submit">Сохранить данные</Button>
      </form>
    </Modal>
  )
}
export function enter(s: Session) {
  const b = getBook()
  if (
    !mayStart(s) ||
    b.sessions.some((x) => x.status === 'live' && x.id !== s.id) ||
    s.status === 'done'
  )
    return
  patchSession(s.id, (d) => {
    if (d.status === 'planned') {
      d.status = 'live'
      d.started = now()
      d.talk = zero()
      d.block = zero()
      d.camera = zero()
      pauseTalk(d, true)
      tick(d.camera, true)
      identify(d)
      cameraEvent(d, 'Старт отсчёта A')
    }
  })
  route('live/' + s.id)
}
function Launch({ s }: { s: Session }) {
  const b = useBook()
  const [show, set] = useState(false)
  const live = b.sessions.find((t) => t.status === 'live')
  if (s.status === 'done')
    return (
      <LinkButton to={'session/' + s.id + '/diary'} arrow>
        Дневник
      </LinkButton>
    )
  if (live && live.id !== s.id) return <LinkButton to={'live/' + live.id}>К активной встрече</LinkButton>
  return (
    <>
      <Button onClick={() => set(true)} disabled={!mayStart(s)}>
        <Play />
        {s.status === 'live' ? 'К интервью' : 'Начать интервью'}
      </Button>
      {show && (
        <Modal
          title={s.status === 'live' ? 'Вернуться в интервью' : 'Перед первым вопросом'}
          onClose={() => set(false)}
        >
          <div className="flow">
            <Notice>
              Таймер сам не запускает камеру или микрофоны. Включите запись на устройствах отдельно.
            </Notice>
            {s.date !== today() && (
              <Notice>
                Встреча датирована {pretty(s.date)}. Если нужно, измените дату перед стартом.
              </Notice>
            )}
            {s.status === 'planned' && (
              <>
                <p>
                  До формального интервью снимите минуту обычной жизни с разрешения. Уберите лишние
                  уведомления. Проверьте индикаторы камер, звук и сделайте хлопок.
                </p>
                <p>
                  После старта сверьте отсчёт A с основной камерой. Его можно исправить вручную в любой
                  момент.
                </p>
              </>
            )}
            <Group>
              <Button onClick={() => enter(s)}>
                <Play />
                {s.status === 'live' ? 'Продолжить' : 'Запустить таймеры'}
              </Button>
              <Button variant="plain" onClick={() => set(false)}>
                Назад
              </Button>
            </Group>
          </div>
        </Modal>
      )}
    </>
  )
}
function Overview({ s }: { s: Session }) {
  const [show, set] = useState(false)
  const [remove, ask] = useState(false),
    [sure, confirm] = useState(false)
  const { n, all } = checksTotal(s)
  const b = useBook()
  const older = b.sessions
    .filter(
      (t) =>
        t.id !== s.id &&
        t.status === 'done' &&
        t.people.some((k) => s.people.includes(k)) &&
        t.date <= s.date,
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .at(-1)
  return (
    <div className="aside-grid">
      <div className="flow">
        <div className="split">
          <Label>Участники и место</Label>
          <Button variant="plain small" onClick={() => set(true)}>
            <Edit3 />
            Изменить встречу
          </Button>
        </div>
        {s.people.map((pid) => (
          <a href={'#archive/person/' + pid} key={pid} className="row-link">
            <h3>{s.names[pid]}</h3>
            <span className="muted text-sm">{years(s.ages[pid])}</span>
            <ArrowRight />
          </a>
        ))}
        <p>
          {s.place || 'Место не указано'} · {s.script.name} · {s.script.lines.length} вопр.
        </p>
        <p className="muted">{intros[s.script.role]}</p>
        {older && (
          <Notice>
            Предыдущая встреча · {pretty(older.date)}.{' '}
            <NextLink to={'session/' + older.id + '/capsule'}>Открыть прошлое послание вместе</NextLink>
          </Notice>
        )}
        {s.status === 'done' && (
          <div className="sheet flow">
            <Label>Запись завершена</Label>
            <p className="mono">
              Беседа　{tc(elapsed(s.talk))}　/　Камера A　{tc(elapsed(s.camera))}
            </p>
            <NextLink to={'session/' + s.id + '/answers'}>Добавить файлы и расшифровку</NextLink>
            {pending(s).length > 0 && (
              <NextLink to={'shoot/new/continue/' + s.id}>Продолжить на новой встрече</NextLink>
            )}
          </div>
        )}
        <Consents s={s} />
        <Group>
          {s.status !== 'done' && <Launch s={s} />}
          <NextLink to={'session/' + s.id + '/checks'}>Перейти к чек-листам</NextLink>
        </Group>
        {s.status !== 'live' && (
          <Fold title="Удаление встречи">
            <p>
              При отзыве согласия отдельно решите, какие материалы нужно удалить с дисков и из прежних
              копий.
            </p>
            <Button variant="danger small mt-4" onClick={() => ask(true)}>
              <Trash2 />
              Удалить встречу
            </Button>
          </Fold>
        )}
      </div>
      <aside className="flow">
        <div className="sheet flow">
          <ConsentStatus s={s} />
          {!mayStart(s) && s.status !== 'done' && (
            <small>Для старта нужны согласия на запись и локальное хранение у всех участников.</small>
          )}
          <Launch s={s} />
        </div>
        <div className="flow tight">
          <NextLink to={'session/' + s.id + '/checks'}>
            <CalendarCheck />
            Чек-листы · {n} из {all}
          </NextLink>
          <NextLink to={'session/' + s.id + '/setup'}>Запомнить схему комнаты</NextLink>
          {s.script.role === 'closing' && <NextLink to="post/final">Монтажный план реакции</NextLink>}
          {s.script.role === 'self' && <NextLink to="learn/solo">Как записать себя</NextLink>}
        </div>
        {s.status === 'planned' && (
          <>
            <SilentTimer seconds={60} s={s} />
            <Select
              label="Минута обычной жизни"
              options={[
                ['todo', 'Без отметки'],
                ['done', 'Готово'],
                ['declined', 'Отказ'],
                ['later', 'Перенос'],
              ]}
              value={s.traditions.minute || 'todo'}
              onChange={(v) =>
                patchSession(s.id, (d) => {
                  d.traditions.minute = v as Session['traditions'][string]
                })
              }
            />
          </>
        )}
        <NextLink to="archive">
          <Archive />
          Архив участников
        </NextLink>
      </aside>
      {show && <Appointment s={s} onClose={() => set(false)} />}
      {remove && (
        <Modal title="Удалить встречу?" onClose={() => ask(false)}>
          <div className="flow">
            <Notice variant="danger">
              Из этого браузера исчезнут ответы, метки, дневник, разрешения и фото встречи. Участники
              останутся. Файлы на дисках и внешние копии не изменятся.
            </Notice>
            <Check label="Понимаю, что действие нельзя отменить" checked={sure} onChange={confirm} />
            <Group>
              <Button
                disabled={!sure}
                variant="danger"
                onClick={() => {
                  edit((d) => {
                    d.sessions = d.sessions.filter((x) => x.id !== s.id)
                    for (const p of d.people)
                      if (s.people.includes(p.id) && s.next === p.next) p.next = ''
                    clearUnreferenced(d)
                  })
                  route('archive/sessions')
                }}
              >
                Удалить окончательно
              </Button>
              <Button variant="plain" onClick={() => ask(false)}>
                Отмена
              </Button>
            </Group>
          </div>
        </Modal>
      )}
    </div>
  )
}

function ScriptSnapshot({ s }: { s: Session }) {
  const [v, set] = useState(-1)
  const version = s.history[v] || s.script
  function change(next: Script) {
    patchSession(s.id, (d) => {
      d.history.push(d.script)
      d.script = next
    })
  }
  return (
    <div className="flow">
      <div className="split">
        <h2>Снимок сценария</h2>
        {!!s.history.length && (
          <Select
            label="Версия"
            value={v}
            options={[
              ['-1', 'Текущая · ' + s.script.version],
              ...s.history.map((x, i) => [String(i), 'Версия ' + x.version] as [string, string]),
            ]}
            onChange={(val) => set(+val)}
          />
        )}
      </div>
      {s.status === 'planned' && v < 0 ? (
        <ScriptEditor script={s.script} onChange={change} />
      ) : (
        <>
          <Notice>Версия сохранена. Правки библиотеки и других встреч её не меняют.</Notice>
          <PrintActions script={version} />
          <div>
            {version.lines.map((l) => (
              <Fold title={l.question.text} key={l.question.id}>
                <p>{l.question.tip}</p>
                <ul>
                  {l.question.follow.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </Fold>
            ))}
          </div>
          {s.status === 'planned' && v >= 0 && (
            <Button
              onClick={() => {
                change({ ...version, version: s.script.version + 1, updated: now() })
                set(-1)
              }}
            >
              Вернуть как новую версию
            </Button>
          )}
        </>
      )}
    </div>
  )
}
export function SessionPage({ parts }: { parts: string[] }) {
  const b = useBook(),
    [, id, tab] = parts
  const s = b.sessions.find((t) => t.id === id)
  if (!s)
    return (
      <div className="wrap page-head">
        <Empty title="Встреча не найдена" action={<LinkButton to="shoot">План съёмок</LinkButton>}>
          Убедитесь, что открыт исходный браузер или восстановите резервную копию.
        </Empty>
      </div>
    )
  const base = 'session/' + s.id
  const tabs = [
    ['', 'Встреча и согласия'],
    ['checks', 'Чек-листы'],
    ['script', 'Сценарий'],
    ['setup', 'Схема кадра'],
    ['answers', 'Ответы и файлы'],
    ['diary', 'Дневник'],
    ['capsule', 'Капсула'],
  ]
  return (
    <div className="wrap page">
      <Head
        title={participants(s)}
        over={
          numbered(b, s.cycle) + '　/　' + roles[s.script.role] + '　/　' + pretty(s.date) + ' ' + s.time
        }
        back={s.status === 'done' ? ['archive/sessions', 'Записи'] : ['shoot', 'План съёмок']}
      >
        {tab &&
          s.status !== 'done' &&
          (mayStart(s) ? (
            <Launch s={s} />
          ) : (
            <LinkButton to={base} arrow>
              Проверить согласия
            </LinkButton>
          ))}
        {s.status === 'done' && <span className="badge good">{s.process}</span>}
      </Head>
      <Tabs
        active={base + (tab ? '/' + tab : '')}
        items={tabs.map(([k, label]) => [base + (k ? '/' + k : ''), label])}
      />
      {tab === 'checks' ? (
        <Checklists s={s} />
      ) : tab === 'script' ? (
        <ScriptSnapshot s={s} />
      ) : tab === 'setup' ? (
        <Setup s={s} />
      ) : tab === 'answers' ? (
        <Answers s={s} />
      ) : tab === 'diary' ? (
        <Diary s={s} />
      ) : tab === 'capsule' ? (
        <Capsule s={s} />
      ) : (
        <Overview s={s} />
      )}
    </div>
  )
}
