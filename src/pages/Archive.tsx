import { useState } from 'react'
import { Plus, UserRoundPlus, Pencil, ArrowUpRight, Trash2, ArrowLeft, ShieldOff } from 'lucide-react'
import {
  Head,
  Tabs,
  LinkButton,
  NextLink,
  Button,
  Empty,
  Select,
  Segments,
  Check,
  Area,
  Photo,
  Group,
  Label,
  Notice,
  SubHead,
  Modal,
  Field,
  Fold,
  choiceNames,
  type Opt,
} from '../components/UI'
import { useBook, edit, patchPerson } from '../lib/store'
import { ageAt, today, pretty, route, years, tc, pad } from '../lib/format'
import { roles, type Person, type Session, type Book } from '../lib/schema'
import {
  byDate,
  mayStart,
  clearUnreferenced,
  numbered,
  toggle,
  traditionState,
  blocked,
  participants,
} from '../lib/model'
import { Portrait, PeopleEmpty, PersonForm, Meetings } from '../components/People'
import { traditions } from '../content/shoot'
import { catalogue, atEnd, protectedText } from '../content/scripts'
import { states } from '../components/Responses'
import { revoke } from '../components/Consents'
import './archive.css'

function listRevoked(p: Person, b: Book) {
  return b.sessions.some((s) => s.consents[p.id]?.revoked)
}
function People() {
  const b = useBook()
  const [creating, add] = useState(false),
    [term, search] = useState('')
  const visible = b.people.filter((p) =>
    (p.name + ' ' + p.relation + ' ' + roles[p.role]).toLowerCase().includes(term.trim().toLowerCase()),
  )
  if (!b.people.length) return <PeopleEmpty />
  return (
    <>
      <div className="search-bar">
        <Field label="Поиск по имени или родству" type="search" value={term} onChange={search} />
        <Button onClick={() => add(true)}>
          <UserRoundPlus />
          Добавить участника
        </Button>
      </div>
      <div className="people-list">
        {visible.map((p) => {
          const recs = b.sessions
              .filter((s) => s.people.includes(p.id) && s.status === 'done')
              .sort(byDate),
            last = recs.at(-1)
          return (
            <a key={p.id} href={'#archive/person/' + p.id}>
              <Portrait p={p} />
              <div>
                <h3>{p.name}</h3>
                <span>{p.relation || roles[p.role]}</span>
                {listRevoked(p, b) && <span className="badge red">Есть отзыв</span>}
              </div>
              <div>
                <small>Записей</small>
                {recs.length}
              </div>
              <div>
                <small>Последняя запись</small>
                {last ? pretty(last.date, true) : '—'}
              </div>
              <div>
                <small>Снова встретиться</small>
                {p.next ? pretty(p.next, true) : '—'}
              </div>
              <ArrowUpRight />
            </a>
          )
        })}
      </div>
      {!visible.length && <p>По этому запросу никого нет.</p>}
      {creating && (
        <PersonForm onClose={() => add(false)} after={(id) => route('archive/person/' + id)} />
      )}
    </>
  )
}
function RepeatPicker({ p }: { p: Person }) {
  const b = useBook()
  const [q, set] = useState('')
  const items = catalogue(b).filter(
    (x) => !protectedText(x.id) && !atEnd(x.id) && (p.role !== 'child' || x.roles.includes('child')),
  )
  return (
    <div className="flow">
      <p>
        В новых сценариях этого участника к общему ядру добавятся отмеченные вопросы. Новые ответы можно
        будет сравнить с прежними.
      </p>
      <Field label="Найти для повторения" type="search" value={q} onChange={set} />
      <div className="repeat-picker">
        {items
          .filter((t) => t.text.toLowerCase().includes(q.toLowerCase()))
          .sort((a, bq) => +p.repeat.includes(bq.id) - +p.repeat.includes(a.id))
          .map((t) => (
            <Check
              key={t.id}
              label={t.text}
              checked={p.repeat.includes(t.id)}
              onChange={() => patchPerson(p.id, (d) => toggle(d.repeat, t.id))}
            />
          ))}
      </div>
    </div>
  )
}
function Profile({ p }: { p: Person }) {
  const b = useBook()
  const [editing, show] = useState(false)
  const list = b.sessions.filter((s) => s.people.includes(p.id))
  const [erase, ask] = useState(false)
  const [confirmBoth, yes] = useState(false)
  const done = list.filter((s) => s.status === 'done').sort(byDate)
  const planned = list.filter((s) => s.status !== 'done')
  function remove() {
    edit((d) => {
      d.people = d.people.filter((x) => x.id !== p.id)
      const removed = d.sessions.filter((s) => s.people.includes(p.id)).map((x) => x.id)
      d.sessions = d.sessions.filter((s) => !removed.includes(s.id))
      d.plans = d.plans.filter(
        (row) => !removed.some((id) => row.first.startsWith(id + '-') || row.story.startsWith(id + '-')),
      )
      d.cut = d.cut.filter((id) => !removed.some((k) => id.startsWith(k + '-')))
      clearUnreferenced(d)
    })
    route('archive')
  }
  return (
    <div className="wrap page">
      <Head
        title={p.name}
        over={(p.relation || roles[p.role]) + '　/　' + years(ageAt(p, today()))}
        back={['archive', 'Все участники']}
      >
        <Button variant="outline" onClick={() => show(true)}>
          <Pencil />
          Профиль
        </Button>
        <LinkButton to={'shoot/new/' + p.id}>
          <Plus />
          Новая встреча
        </LinkButton>
      </Head>
      <div className="aside-grid">
        <div className="flow">
          {planned.length > 0 && (
            <>
              <SubHead title="В плане" />
              <Meetings list={planned} />
            </>
          )}
          <SubHead title="Хроника" over={'Записей · ' + done.length}>
            <NextLink to={'archive/compare/' + p.id}>Сравнить по годам</NextLink>
          </SubHead>
          {done.length ? (
            <Meetings compact list={done} />
          ) : (
            <p className="muted">
              После первого разговора здесь появятся его дата, возраст и материалы.
            </p>
          )}
          {done.some((s) => s.script.role === 'self') && (
            <Notice>
              Точка отсчёта ·{' '}
              <NextLink to={'session/' + done.find((s) => s.script.role === 'self')!.id + '/answers'}>
                Первая самостоятельная запись
              </NextLink>
            </Notice>
          )}
          <Area
            label="События жизни"
            rows={4}
            value={p.events}
            onChange={(v) =>
              patchPerson(p.id, (d) => {
                d.events = v
              })
            }
            placeholder="Дата или период и одно событие на строку"
          />
          <Area
            label="Что я хочу помнить об этом человеке"
            rows={4}
            value={p.notes}
            onChange={(v) =>
              patchPerson(p.id, (d) => {
                d.notes = v
              })
            }
          />
          <div>
            <Fold title="Повторяемые вопросы" side={p.repeat.length}>
              <RepeatPicker p={p} />
            </Fold>
            <Fold title="Отзыв и удаление">
              <div className="flow">
                <p>
                  Отзыв закрывает все встречи этого человека для подбора материала. Чтобы удалить
                  оригиналы и переданные файлы, отдельно проверьте носители, копии и места публикации.
                </p>
                <Button
                  variant="outline"
                  disabled={!list.length}
                  onClick={() => {
                    if (confirm('Отозвать согласие для всех встреч этого участника?'))
                      edit((d) => {
                        for (const t of d.sessions) if (t.people.includes(p.id)) revoke(t, p.id)
                      })
                  }}
                >
                  <ShieldOff />
                  Отозвать во всех записях
                </Button>
                <Button
                  variant="danger"
                  disabled={planned.some((s) => s.status === 'live')}
                  onClick={() => ask(true)}
                >
                  <Trash2 />
                  Удалить профиль и встречи
                </Button>
              </div>
            </Fold>
          </div>
        </div>
        <aside className="flow sheet">
          <Portrait p={p} large />
          <Photo
            label="Фото профиля"
            image=""
            onChange={(d, img) => {
              d.people.find((x) => x.id === p.id)!.photo = img
            }}
          />
          {p.photo && (
            <Button
              variant="plain small"
              onClick={() => {
                if (confirm('Убрать фото профиля?'))
                  patchPerson(p.id, (d, b) => {
                    d.photo = ''
                    clearUnreferenced(b)
                  })
              }}
            >
              Убрать фото
            </Button>
          )}
          <Field
            label="Следующая встреча"
            type="date"
            min="1800-01-01"
            max="9999-12-31"
            value={p.next}
            onChange={(v) =>
              patchPerson(p.id, (d) => {
                d.next = v
              })
            }
          />
          {done.at(-1) && (
            <>
              <NextLink to={'session/' + done.at(-1)!.id + '/capsule'}>К капсуле времени</NextLink>
              <NextLink to={'session/' + done.at(-1)!.id + '/setup'}>Вспомнить ракурс</NextLink>
            </>
          )}
          <NextLink to="settings">Копия архива</NextLink>
        </aside>
      </div>
      {editing && <PersonForm existing={p} onClose={() => show(false)} />}
      {erase && (
        <Modal title="Удалить участника?" onClose={() => ask(false)}>
          <div className="flow">
            <Notice variant="danger">
              Исчезнут профиль, все его встречи ({list.length}), ответы, дневники, связанные фото и
              совместные беседы целиком. Отменить удаление нельзя. Другие профили, отдельные сценарии и
              внешние копии сохранятся.
            </Notice>
            <Check
              label="Удалить вместе со всеми связанными встречами"
              checked={confirmBoth}
              onChange={yes}
            />
            <Group>
              <Button variant="danger" disabled={!confirmBoth} onClick={remove}>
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
function RecordList() {
  const b = useBook()
  const [who, person] = useState(''),
    [cycle, pick] = useState(''),
    [q, search] = useState('')
  const list = b.sessions.filter(
    (t) =>
      t.status === 'done' &&
      (!who || t.people.includes(who)) &&
      (!cycle || cycle === t.cycle) &&
      JSON.stringify([
        t.notes,
        t.answers,
        t.diary,
        t.marks,
        t.script.lines.map((l) => l.question.text),
        participants(t),
        t.place,
      ])
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  )
  return (
    <div className="flow">
      <div className="grid3">
        <Select
          label="Участник"
          value={who}
          onChange={person}
          options={[['', 'Все'], ...b.people.map((p) => [p.id, p.name] as [string, string])]}
        />
        <Select
          label="Цикл"
          value={cycle}
          onChange={pick}
          options={[
            ['', 'Все циклы'],
            ...b.cycles.map((c) => [c.id, numbered(b, c.id) + ' · ' + c.year] as [string, string]),
          ]}
        />
        <Field label="Поиск в записях и дневниках" type="search" value={q} onChange={search} />
      </div>
      {list.length ? (
        <Meetings list={list} compact />
      ) : (
        <Empty
          title={q || who || cycle ? 'Нет совпадений' : 'Нет завершённых встреч'}
          action={
            <LinkButton to="shoot" arrow>
              План съёмок
            </LinkButton>
          }
        >
          Здесь хранятся снимки сценариев, ответы, дневники, метки и сведения о файлах.
        </Empty>
      )}
    </div>
  )
}
export function comparable(
  b: Book,
  mode: string,
  person: string,
  qid: string,
  cycle: string,
  analog: boolean,
) {
  return [...b.sessions]
    .filter((s) => s.status === 'done' && mayStart(s) && (!cycle || cycle === s.cycle))
    .sort(byDate)
    .flatMap((s) =>
      s.people
        .filter((id) => mode === 'people' || person === id)
        .flatMap((pid) => {
          const exact = s.script.lines.filter((l) => l.question.id === qid)
          const linked = s.script.lines.filter(
            (l) =>
              l.question.analog === qid ||
              catalogue(b).find((q) => q.id === qid)?.analog === l.question.id,
          )
          return (analog ? [...exact, ...linked.filter((l) => !exact.includes(l))] : exact).map((l) => ({
            s,
            pid,
            q: l.question,
            a: s.answers[pid][l.question.id],
          }))
        }),
    )
}
function Comparison({ id }: { id?: string }) {
  const b = useBook()
  const list = b.sessions.filter((t) => t.status === 'done' && mayStart(t))
  const [person, pick] = useState(id || list[0]?.people[0] || b.people[0]?.id || ''),
    [mode, change] = useState(id ? 'years' : 'people')
  const [qid, question] = useState('core-1'),
    [cycle, set] = useState(''),
    [analog, join] = useState(false)
  const all = catalogue(b)
  const choices = new Map(all.map((q) => [q.id, q.text]))
  for (const t of list)
    for (const l of t.script.lines)
      if (!choices.has(l.question.id)) choices.set(l.question.id, l.question.text)
  const options: Opt[] = Array.from(choices)
  const rows = comparable(b, mode, person, qid, cycle, analog)
  const selected = list
    .filter((s) => (mode === 'years' ? s.people.includes(person) : !cycle || cycle === s.cycle))
    .sort(byDate)
  return (
    <section className="flow">
      <Segments
        value={mode}
        label="Вид сравнения"
        options={[
          ['years', 'Один человек по годам'],
          ['people', 'Один вопрос разным людям'],
        ]}
        onChange={(v) => {
          change(v)
          set('')
        }}
      />
      <div className="compare-filters">
        {mode === 'years' ? (
          <Select
            label="Кого сравнить"
            value={person}
            onChange={pick}
            options={b.people.map((p) => [p.id, p.name])}
          />
        ) : (
          <Select
            label="Когда"
            value={cycle}
            onChange={set}
            options={[
              ['', 'Все циклы'],
              ...b.cycles.map((c) => [c.id, String(c.year)] as [string, string]),
            ]}
          />
        )}
        <Select label="Вопрос" value={qid} options={options} onChange={question} />
      </div>
      <Check
        label="Включить связанные детские и взрослые формулировки"
        checked={analog}
        onChange={join}
      />
      <div className="compare-title">
        <Label>Сравнение · {rows.length}</Label>
        <h2>{choices.get(qid)}</h2>
      </div>
      {rows.length > 0 ? (
        <div className="compare-rows">
          {rows.map(({ s, pid, q, a }) => (
            <article key={s.id + pid + q.id}>
              <Label>
                {numbered(b, s.cycle)} · {pretty(s.date, true)}
              </Label>
              <h3>
                {s.names[pid]}
                {s.ages[pid] ? ', ' + years(s.ages[pid]) : ''}
              </h3>
              {q.id !== qid && <span className="badge">Связанный вопрос</span>}
              <p className="muted text-sm">
                {a?.spoken ? 'Прозвучало · ' + a.spoken : 'В сценарии · ' + q.text}
              </p>
              {a?.quote && <blockquote>«{a.quote}»</blockquote>}
              {a?.answer && <p className="whitespace-pre-line">{a.answer}</p>}
              {!a?.answer && !a?.quote && (
                <p className="muted">{states[a?.state || 'open']} · Текст не внесён</p>
              )}
              {a?.note && <p className="text-sm">{a.note}</p>}
              {a?.tc && <span className="mono text-sm">{a.tc}</span>}
              {s.marks
                .filter((m) => m.qid === q.id && m.person === pid && m.type !== 'ban')
                .map((m) => (
                  <small key={m.id}>
                    {tc(m.ms)}　{m.note}
                  </small>
                ))}
              {blocked(s, q.id) && <span className="badge red">Запрет публикации</span>}
              <NextLink to={'session/' + s.id + '/answers'}>К записи</NextLink>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title="Пока нечего сопоставить"
          action={<LinkButton to="shoot/new">Запланировать встречу</LinkButton>}
        >
          Выберите вопрос из завершённой встречи с действующим согласием на запись и хранение. Закрытые
          для публикации ответы можно перечитать только в своём архиве.
        </Empty>
      )}
      {selected.length > 0 && (
        <>
          <SubHead title="Традиции по записям" />
          <div className="compare-rows">
            {selected.map((s) => (
              <TraditionCard key={s.id} s={s} />
            ))}
          </div>
          <NextLink to="post/ideas">Смонтировать один вопрос через годы</NextLink>
        </>
      )}
    </section>
  )
}
function TraditionCard({ s }: { s: Session }) {
  const b = useBook()
  return (
    <article>
      {s.images.frame && (
        <img src={b.attachments[s.images.frame]} alt={'Живой портрет · ' + pretty(s.date)} />
      )}
      <Label>{pretty(s.date, true)}</Label>
      <h3>{participants(s)}</h3>
      {traditions.map(([id, name], i) => {
        const v = traditionState(s, id)
        return v === 'na' ? null : (
          <div className="split text-sm" key={id}>
            <span>
              {pad(i + 1)}　{name}
            </span>
            <small>{choiceNames[v]}</small>
          </div>
        )
      })}
      {s.shots.repeat && <p>Повторить · {s.shots.repeat}</p>}
      <NextLink to={'session/' + s.id + '/setup'}>Паспорт кадра</NextLink>
    </article>
  )
}
export function Archive({ parts }: { parts: string[] }) {
  const [, tab, id] = parts
  const b = useBook(),
    p = b.people.find((x) => x.id === id)
  if (tab === 'person')
    return p ? (
      <Profile p={p} />
    ) : (
      <div className="wrap page-head">
        <LinkButton to="archive">
          <ArrowLeft />
          Вернуться к участникам
        </LinkButton>
      </div>
    )
  return (
    <div className="wrap page">
      <Head
        title="Архив"
        over="Режиссёрская книга　/　04"
        lede="Записи хранятся только в этом браузере. Переносите их вместе с проверенной копией."
      >
        <LinkButton to="settings" variant="outline" arrow>
          Резервная копия
        </LinkButton>
      </Head>
      <Tabs
        items={[
          ['archive', 'Люди'],
          ['archive/sessions', 'Записи'],
          ['archive/compare', 'Сравнение'],
        ]}
        active={'archive' + (tab ? '/' + tab : '')}
      />
      {tab === 'sessions' ? (
        <RecordList />
      ) : tab === 'compare' ? (
        <Comparison key={id || 'any'} id={id} />
      ) : (
        <People />
      )}
    </div>
  )
}
