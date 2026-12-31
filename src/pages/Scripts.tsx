import { useMemo, useState } from 'react'
import {
  ArrowUp,
  ArrowDown,
  GripVertical,
  Star,
  Flag,
  Plus,
  ChevronDown,
  Check,
  Printer,
  Download,
  Trash2,
  Pencil,
  Copy,
  ArrowRight,
} from 'lucide-react'
import {
  Head,
  Tabs,
  LinkButton,
  SubHead,
  Group,
  Button,
  IconButton,
  Notice,
  Empty,
  Label,
  Select,
  Segments,
  Modal,
  Field,
  Check as Checkbox,
  type Opt,
} from '../components/UI'
import { forChild } from '../content/childGuidance'
import { Library, Guidance, QuestionForm, roleOptions } from '../components/Questions'
import { useBook, edit } from '../lib/store'
import { totals, toggle } from '../lib/model'
import { roles, type Role, type Script, type Question, type Line } from '../lib/schema'
import {
  addQuestion,
  asLine,
  atEnd,
  blocks,
  budget,
  intros,
  lineText,
  protectedText,
  reorder,
  treatment,
} from '../content/scripts'
import { ageAt, today, now, uid, route, pad } from '../lib/format'
import './scripts.css'

export function LengthSelect({
  role,
  value,
  onChange,
}: {
  role: Role
  value: number
  onChange: (n: number) => void
}) {
  return (
    <div className="field">
      <span>Формат беседы</span>
      <Segments
        label="Формат беседы"
        options={(role === 'child' ? [15, 30] : [30, 60, 90, 120]).map((n) => [String(n), n + ' мин'])}
        value={String(value)}
        onChange={(v) => onChange(+v)}
      />
    </div>
  )
}
export function Stats({ script }: { script: Script }) {
  const { regular, n, percent } = totals(script.lines, script.duration)
  const { total, buffer, lean } = budget(script)
  return (
    <div className="script-stats">
      <div>
        <strong>{n}</strong> вопросов
      </div>
      <div>
        <strong>{percent}%</strong> постоянных · {regular}
      </div>
      <div>
        <strong>{100 - percent}%</strong> личных · {n - regular}
      </div>
      <div>
        <strong>≈ {total} мин</strong> с паузами
      </div>
      <small>
        {lean
          ? 'Короткий ответ и одно уточнение. '
          : script.role === 'child'
            ? 'Время на все встречи вместе. Игры и отдых отдельно. '
            : 'Учтены истории и короткие уточнения. '}
        Запас на начало и паузы · {buffer} мин.{' '}
        {total > script.duration
          ? 'Выходит дольше плана. Разделите разговор или перенесите вопросы.'
          : 'Оставшееся время — для свободного рассказа.'}
      </small>
    </div>
  )
}
export function PrintActions({ script, age }: { script: Script; age?: string }) {
  const [busy, set] = useState(false),
    [error, msg] = useState(false)
  async function save() {
    set(true)
    msg(false)
    try {
      const pdf = await import('../lib/pdf')
      await pdf.makePdf(script, age)
    } catch {
      msg(true)
    } finally {
      set(false)
    }
  }
  return (
    <>
      <Group>
        <Button variant="outline small" onClick={() => window.print()}>
          <Printer />
          Печать
        </Button>
        <Button disabled={busy} variant="outline small" onClick={save}>
          <Download />
          {busy ? 'Собираю…' : 'Скачать PDF'}
        </Button>
      </Group>
      {error && (
        <Notice variant="danger">PDF не собрался. Откройте «Печать» и выберите сохранение в PDF.</Notice>
      )}
      <article className="print-document">
        <h1>{script.name}</h1>
        <p>{intros[script.role]}</p>
        <Stats script={script} />
        <p>
          Проверьте согласие на запись и хранение. Снимите минуту обычной жизни. Запустите камеры,
          проверьте звук и сделайте хлопок. Можно пропустить любой вопрос.
        </p>
        {script.lines.map((l, i) => (
          <div key={l.question.id} className="print-question">
            {i === script.split && i > 0 && <h3>Продолжение после перерыва</h3>}
            <p>
              {l.block} · {l.question.minutes} мин {l.fixed ? ' · Постоянный' : ''}
              {l.priority ? ' · Приоритет' : ''}
            </p>
            <h3>
              {pad(i + 1)}. {lineText(l.question, age)}
            </h3>
            {script.role === 'child' && <p>{l.question.child}</p>}
            {l.question.id !== 'core-11' && <p>{l.question.follow.join('　')}</p>}
            <p>
              {l.question.tip} {l.question.stop}
            </p>
            <p>Таймкод ____________　Заметки ___________________________________</p>
          </div>
        ))}
        <p>
          После последнего ответа выдержите паузу. Поблагодарите и предложите живой портрет на 15 секунд.
          Стоп-кадр, проверка записей, разрешений и резервных копий.
        </p>
      </article>
    </>
  )
}
export function ScriptEditor({
  script,
  onChange,
  age,
  actions,
}: {
  script: Script
  onChange: (s: Script) => void
  age?: string
  actions?: React.ReactNode
}) {
  const b = useBook()
  const [adding, show] = useState(false)
  const [open, expand] = useState('')
  const [editing, modify] = useState<Question>()
  const [dragging, drag] = useState(-1)
  const [over, setOver] = useState(-1)
  const { lines } = script
  function change(fields: Partial<Script>) {
    const next = { ...script, ...fields, updated: now(), version: script.version + 1 }
    if (next.split >= next.lines.length) next.split = 0
    onChange(next)
  }
  function update(i: number, attrs: Partial<Line>) {
    change({ lines: lines.map((l, k) => (k === i ? { ...l, ...attrs } : l)) })
  }
  function handlePointer(e: React.PointerEvent<HTMLSpanElement>, i: number) {
    if (e.pointerType === 'mouse') return
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture(e.pointerId)
      drag(i)
      setOver(i)
      return
    }
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    if (e.type === 'pointermove') {
      const row = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-order]')
      if (row) setOver(Math.min(lines.length - 3, Number(row.dataset.order)))
      if (e.clientY < 65 || e.clientY > innerHeight - 65) window.scrollBy(0, e.clientY < 65 ? -17 : 17)
    } else if (e.type === 'pointerup') {
      if (over >= 0 && over !== i) move(i, over)
      drag(-1)
      setOver(-1)
    }
  }
  function move(i: number, to: number) {
    change({ lines: reorder(lines, i, to) })
    drag(-1)
    setOver(-1)
  }
  function add(q: Question) {
    change({
      lines: addQuestion(
        lines,
        asLine(script.role === 'child' ? forChild(q) : q, b.priority.includes(q.id)),
      ),
    })
  }
  const self = b.people.find((p) => p.role === 'self')
  const userAge = age ?? (self ? ageAt(self, today()) : undefined)
  return (
    <>
      <div className="script-editor">
        <div className="editor-body">
          <div className="split">
            <Label>Ход беседы</Label>
            <Button variant="outline small" onClick={() => show(true)}>
              <Plus />
              Добавить вопрос
            </Button>
          </div>
          <section className="director-cue">
            <strong>До записи</strong>
            <p>
              Уточните согласие и границы. Снимите минуту обычной жизни, помогите освоиться перед
              камерой. «Давай начнём с того, как прошёл твой день».
            </p>
          </section>
          {lines.map((l, i) => {
            const q = l.question,
              pinned = atEnd(q.id)
            return (
              <div key={q.id}>
                {!!i && i === script.split && <div className="part-rule">Пауза · следующая встреча</div>}
                <article
                  data-order={i}
                  className={
                    'edit-line ' + (dragging === i ? 'dragging ' : '') + (over === i ? 'drop-here' : '')
                  }
                  onDragOver={(e) => {
                    if (dragging >= 0 && !pinned) {
                      e.preventDefault()
                      setOver(i)
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    if (dragging >= 0 && !pinned) move(dragging, i)
                  }}
                >
                  <div className="line-bar">
                    {!pinned ? (
                      <span
                        className="drag"
                        draggable
                        onPointerDown={(e) => handlePointer(e, i)}
                        onPointerMove={(e) => handlePointer(e, i)}
                        onPointerUp={(e) => handlePointer(e, i)}
                        onPointerCancel={() => {
                          drag(-1)
                          setOver(-1)
                        }}
                        onDragStart={(e) => {
                          drag(i)
                          e.dataTransfer.effectAllowed = 'move'
                          e.dataTransfer.setData('text/plain', String(i))
                        }}
                        onDragEnd={() => {
                          drag(-1)
                          setOver(-1)
                        }}
                        title="Перетащите для перемещения"
                      >
                        <GripVertical />
                      </span>
                    ) : (
                      <span className="drag locked" />
                    )}
                    <button
                      type="button"
                      className="line-text"
                      onClick={() => expand(open === q.id ? '' : q.id)}
                      aria-expanded={open === q.id}
                    >
                      <span className="q-meta">
                        {pad(i + 1)}　{l.block}　· {q.minutes} мин {l.fixed ? ' · Постоянный' : ''}
                        {l.priority ? ' · Приоритет' : ''}
                      </span>
                      <span>
                        {lineText(q, userAge)} <ChevronDown />
                      </span>
                    </button>
                    <div className="q-options">
                      {!pinned && (
                        <>
                          <IconButton
                            label="Переместить выше"
                            disabled={!i}
                            onClick={() => move(i, i - 1)}
                          >
                            <ArrowUp />
                          </IconButton>
                          <IconButton
                            label="Переместить ниже"
                            disabled={i === lines.length - 3}
                            onClick={() => move(i, i + 1)}
                          >
                            <ArrowDown />
                          </IconButton>
                        </>
                      )}
                      <IconButton
                        label="Приоритет вопроса"
                        aria-pressed={l.priority}
                        onClick={() => update(i, { priority: !l.priority })}
                      >
                        <Flag fill={l.priority ? 'currentColor' : 'none'} />
                      </IconButton>
                      {!pinned && (
                        <IconButton
                          label="Исключить из сценария"
                          onClick={() => change({ lines: lines.filter((a) => a.question.id !== q.id) })}
                        >
                          <Trash2 />
                        </IconButton>
                      )}
                    </div>
                  </div>
                  {open === q.id && (
                    <div className="flow line-tools">
                      <Guidance q={q} kids={script.role === 'child'} />
                      <Group>
                        <IconButton
                          label="В избранное"
                          aria-pressed={b.favorites.includes(q.id)}
                          onClick={() => edit((d) => toggle(d.favorites, q.id))}
                        >
                          <Star />
                        </IconButton>
                        <Button variant="plain small" onClick={() => modify(q)}>
                          <Pencil />
                          Изменить в библиотеке
                        </Button>
                      </Group>
                      <div className="fields">
                        {!pinned && (
                          <Select
                            label="Блок"
                            value={l.block}
                            options={blocks.slice(0, 5)}
                            onChange={(block) => update(i, { block })}
                          />
                        )}
                        {!protectedText(q.id) && (
                          <Checkbox
                            label="Постоянный в этом сценарии"
                            checked={l.fixed}
                            onChange={(fixed) => update(i, { fixed })}
                          />
                        )}
                      </div>
                    </div>
                  )}
                </article>
              </div>
            )
          })}
          <section className="director-cue">
            <strong>После ответа</strong>
            <p>
              Пауза. «Спасибо, что поделился со мной этим временем». Предложите 15 секунд просто смотреть
              в объектив и сохраните стоп-кадр.
            </p>
          </section>
        </div>
        <aside className="editor-summary flow">
          <Label>План · {script.duration} мин</Label>
          <Stats script={script} />
          <Select
            label="Разделить на встречи"
            value={script.split}
            options={[
              ['0', 'Одна встреча'],
              ...lines
                .slice(0, -2)
                .map((_, i) => [String(i + 1), 'После вопроса ' + (i + 1)] as [string, string]),
            ]}
            onChange={(v) => change({ split: +v })}
          />
          {script.role === 'child' && (
            <p className="muted text-sm">
              После игры спросите, продолжать ли. Оставшиеся вопросы можно перенести ещё раз.
            </p>
          )}
          {actions}
          <PrintActions script={script} age={userAge} />
          <small>
            Печатная версия без ответов и фотографий. Послание и финал остаются в конце. Их тоже можно
            пропустить.
          </small>
        </aside>
      </div>
      {adding && (
        <Modal wide title="Добавить из библиотеки" onClose={() => show(false)}>
          <Library onAdd={add} selected={lines.map((l) => l.question.id)} role={script.role} />
          <Button className="mt-5" onClick={() => show(false)}>
            <Check />
            Готово · {script.lines.length}
          </Button>
        </Modal>
      )}
      {editing && (
        <QuestionForm
          q={editing}
          onClose={() => modify(undefined)}
          onSave={(q) => {
            const i = lines.findIndex((l) => l.question.id === q.id)
            if (i >= 0) update(i, { question: script.role === 'child' ? forChild(q) : q })
          }}
        />
      )}
    </>
  )
}
function Saved() {
  const b = useBook()
  return (
    <section>
      <SubHead title="Мои сценарии">
        <LinkButton to="scripts" variant="outline">
          <Plus />
          По шаблону
        </LinkButton>
      </SubHead>
      {!b.scripts.length && (
        <Empty
          title="Здесь будут ваши сценарии"
          action={
            <LinkButton to="scripts" arrow>
              Выбрать шаблон
            </LinkButton>
          }
        >
          Выберите роль и длительность. Изменения шаблона автоматически создадут личную копию.
        </Empty>
      )}
      {b.scripts.map((s) => (
        <div key={s.id} className="saved-line">
          <a href={'#scripts/edit/' + s.id}>
            <h3>{s.name || 'Мой сценарий'}</h3>
            <span className="muted">
              {roles[s.role]} · {s.lines.length} вопр. · версия {s.version}
            </span>
          </a>
          <Group>
            <IconButton
              label="Сделать копию"
              onClick={() => {
                const copy = { ...s, id: uid(), version: 1, updated: now(), name: s.name + ' · копия' }
                edit((d) => d.scripts.unshift(copy))
                route('scripts/edit/' + copy.id)
              }}
            >
              <Copy />
            </IconButton>
            <IconButton
              label="Удалить сценарий"
              onClick={() => {
                if (confirm('Удалить этот сценарий? Снимки встреч останутся.'))
                  edit((d) => {
                    d.scripts = d.scripts.filter((x) => x.id !== s.id)
                  })
              }}
            >
              <Trash2 />
            </IconButton>
            <LinkButton to={'shoot/new/script/' + s.id} variant="outline small" arrow>
              К съёмке
            </LinkButton>
          </Group>
        </div>
      ))}
    </section>
  )
}
function Templates({ saved }: { saved?: Script }) {
  const b = useBook()
  const [role, setRole] = useState<Role>(saved?.role || 'self'),
    [duration, len] = useState(saved?.duration || 60)
  const [localId, select] = useState(saved?.id || '')
  const template = useMemo(() => treatment(role, duration, b), [role, duration, b.custom, b.priority])
  const current = b.scripts.find((s) => s.id === localId)
  const script = current ?? template
  function persist(s: Script) {
    const idx = b.scripts.findIndex((x) => x.id === s.id)
    edit((d) => {
      if (idx !== -1) d.scripts[idx] = s
      else d.scripts.unshift(s)
    })
    select(s.id)
  }
  function choose(v: Role) {
    setRole(v)
    select('')
    if (v === 'child') len(15)
    else if (duration === 15) len(60)
  }
  return (
    <section className="flow">
      {saved ? (
        <div className="split">
          <Field
            label="Название сценария"
            value={script.name}
            onChange={(name) => persist({ ...script, name, updated: now() })}
          />
          <LinkButton to="scripts/saved" variant="outline small">
            К сохранённым
          </LinkButton>
        </div>
      ) : (
        <div className="template-filter">
          <Select
            label="С кем разговор"
            options={roleOptions}
            value={role}
            onChange={(v) => choose(v as Role)}
          />
          <LengthSelect
            value={duration}
            role={role}
            onChange={(n) => {
              len(n)
              select('')
            }}
          />
        </div>
      )}
      <div className="treatment">
        <div>
          <Label>{current ? 'Мой сценарий · версия ' + current.version : 'Готовый сценарий'}</Label>
          <h2>{script.name || 'Мой сценарий'}</h2>
          <p>{intros[role]}</p>
        </div>
        <div className="flow tight">
          {!current ? (
            <Button variant="outline" onClick={() => persist(script)}>
              Сохранить сценарий
            </Button>
          ) : (
            <span className="text-sm saved">
              <Check />В «Моих сценариях»
            </span>
          )}
          {role === 'closing' && (
            <LinkButton to="post/final" variant="plain small" arrow>
              Выбрать фрагменты
            </LinkButton>
          )}
        </div>
      </div>
      <ScriptEditor
        key={role + duration}
        script={script}
        onChange={persist}
        actions={
          <LinkButton
            to={current ? 'shoot/new/script/' + script.id : 'shoot/new/role/' + role + '/' + duration}
            arrow
          >
            Подготовить встречу
          </LinkButton>
        }
      />
    </section>
  )
}
export function Scripts({ parts }: { parts: string[] }) {
  const b = useBook()
  const [, tab, id] = parts
  const [adding, set] = useState<Question>(),
    [target, to] = useState(''),
    [added, show] = useState('')
  const saved = tab === 'edit' ? b.scripts.find((s) => s.id === id) : undefined
  const options: Opt[] = [
    ['', 'Создать из шаблона «Я»'],
    ...b.scripts
      .filter((s) => s.role !== 'child' || (adding?.roles.includes('child') && adding.age < 18))
      .map((s) => [s.id, s.name] as [string, string]),
  ]
  function add(q: Question) {
    const s = b.scripts.find((k) => k.id === target) ?? treatment('self', 60, b)
    const updated = {
      ...s,
      lines: addQuestion(
        s.lines,
        asLine(s.role === 'child' ? forChild(q) : q, b.priority.includes(q.id)),
      ),
      updated: now(),
      version: s.version + 1,
    }
    edit((d) => {
      d.scripts = [updated, ...d.scripts.filter((x) => x.id !== s.id)]
    })
    show(s.id)
    set(undefined)
  }
  return (
    <div className="wrap page">
      <Head
        title="Сценарии"
        over="Режиссёрская книга　/　02"
        lede="Выберите вопросы, оставьте место для пауз. Сценарий можно менять по ходу подготовки."
      />
      <Tabs
        active={
          tab === 'library'
            ? 'scripts/library'
            : tab === 'saved' || tab === 'edit'
              ? 'scripts/saved'
              : 'scripts'
        }
        items={[
          ['scripts', 'Готовые сценарии'],
          ['scripts/library', 'Библиотека вопросов'],
          ['scripts/saved', 'Мои сценарии · ' + b.scripts.length],
        ]}
      />
      {tab === 'library' ? (
        <>
          {added && (
            <Notice variant="good">
              Вопрос есть в сценарии.{' '}
              <a className="text-link" href={'#scripts/edit/' + added}>
                Открыть <ArrowRight />
              </a>
            </Notice>
          )}
          <Library
            onAdd={(q) => {
              to('')
              set(q)
            }}
          />
        </>
      ) : tab === 'saved' ? (
        <Saved />
      ) : tab === 'edit' && !saved ? (
        <Empty title="Сценарий не найден" action={<LinkButton to="scripts/saved">К списку</LinkButton>}>
          Откройте архив в том браузере, где он создан.
        </Empty>
      ) : (
        <Templates key={id || 'template'} saved={saved} />
      )}
      {adding && (
        <Modal title="В какой сценарий?" onClose={() => set(undefined)}>
          <div className="flow">
            <p className="serif">{adding.text}</p>
            <Select options={options} label="Мои сценарии" value={target} onChange={to} />
            <Button onClick={() => add(adding)}>Добавить</Button>
          </div>
        </Modal>
      )}
    </div>
  )
}
