import { forChild } from '../content/childGuidance'
import { useState, type ReactNode } from 'react'
import { Pencil, Star, Flag, Plus, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react'
import {
  Button,
  Field,
  Area,
  Check,
  Select,
  Modal,
  Notice,
  Group,
  IconButton,
  Label,
  type Opt,
} from './UI'
import { useBook, edit } from '../lib/store'
import { roles, roleKeys, type Question, type Role } from '../lib/schema'
import { toggle } from '../lib/model'
import { baseQuestion, protectedText, catalogue } from '../content/scripts'
import { adult } from '../content/parse'
import { uid } from '../lib/format'

export const depth = ['', 'Знакомство', 'История', 'Размышление']
export const sensitivity = ['', 'Спокойная', 'Личная', 'Бережно']
export const roleOptions: Opt[] = roleKeys.map((k) => [k, roles[k]])
export function NewCard(): Question {
  return {
    id: uid(),
    text: '',
    goal: '',
    topic: 'Мои вопросы',
    roles: [...adult],
    age: 18,
    minutes: 3,
    depth: 2,
    sensitive: 2,
    value: '',
    tip: '',
    path: '',
    stop: '',
    follow: ['', ''],
    fixed: false,
    child: '',
    analog: '',
  }
}
export function QuestionForm({
  q,
  onClose,
  onSave,
}: {
  q: Question
  onClose: () => void
  onSave?: (q: Question) => void
}) {
  const [draft, set] = useState(q)
  const b = useBook()
  const mandatory = protectedText(q.id)
  const original = baseQuestion(q.id)
  const data = catalogue(b)
  function patch(v: Partial<Question>) {
    set((d) => ({ ...d, ...v }))
  }
  const valid =
    draft.text.trim() &&
    draft.topic.trim() &&
    draft.age >= 0 &&
    draft.age <= 120 &&
    draft.minutes >= 0.5 &&
    draft.minutes <= 60 &&
    draft.roles.length
  return (
    <Modal
      title={data.some((x) => x.id === q.id) ? 'Правка вопроса' : 'Свой вопрос'}
      onClose={onClose}
      wide
    >
      <form
        className="flow"
        onSubmit={(e) => {
          e.preventDefault()
          const item = {
            ...draft,
            text: draft.text.trim(),
            topic: draft.topic.trim(),
            follow: draft.follow.filter((s) => s.trim()),
          }
          if (!valid) return
          edit((d) => {
            d.custom = d.custom.filter((k) => k.id !== q.id)
            d.custom.push(item)
          })
          onSave?.(item)
          onClose()
        }}
      >
        <Area
          label="Формулировка"
          required
          readOnly={mandatory}
          value={draft.text}
          onChange={(text) => patch({ text })}
          rows={2}
        />
        {mandatory && (
          <Notice>
            Эта формулировка закреплена. Реально заданный вариант запишите в карточке ответа во время
            беседы.
          </Notice>
        )}
        <div className="fields">
          <Field label="Тема" required value={draft.topic} onChange={(topic) => patch({ topic })} />
          <Field
            label="Ориентир, мин"
            value={draft.minutes || ''}
            required
            type="number"
            step=".5"
            min=".5"
            max="60"
            onChange={(v) => patch({ minutes: +v })}
          />
          <Select
            label="Глубина"
            options={depth.map((t, i) => [String(i), t] as [string, string]).slice(1)}
            value={draft.depth}
            onChange={(v) => patch({ depth: +v })}
          />
          <Select
            label="Чувствительность"
            options={sensitivity.map((t, i) => [String(i), t] as [string, string]).slice(1)}
            value={draft.sensitive}
            onChange={(v) => patch({ sensitive: +v })}
          />
          <Field
            label="Возраст от, лет"
            type="number"
            min="0"
            max="120"
            value={draft.age}
            onChange={(v) => patch({ age: +v })}
          />
          <Check
            label="Повторять в следующих циклах"
            checked={draft.fixed}
            onChange={(fixed) => patch({ fixed })}
            disabled={mandatory}
          />
        </div>
        <fieldset>
          <legend>Кому подходит</legend>
          <div className="columns-2">
            {roleKeys.map((k) => (
              <Check
                key={k}
                label={roles[k]}
                checked={draft.roles.includes(k)}
                onChange={() => {
                  const rs = [...draft.roles]
                  toggle(rs, k)
                  patch({ roles: rs })
                }}
              />
            ))}
          </div>
        </fieldset>
        <div className="fields">
          <Area label="Цель" value={draft.goal} onChange={(goal) => patch({ goal })} />
          <Area label="Ценность через годы" value={draft.value} onChange={(value) => patch({ value })} />
        </div>
        {Array.from({ length: 4 }, (_, i) => (
          <Field
            key={i}
            label={'Уточнение ' + (i + 1)}
            value={draft.follow[i] ?? ''}
            onChange={(v) => {
              const follow = [...draft.follow]
              follow[i] = v
              patch({ follow })
            }}
          />
        ))}
        <div className="fields">
          <Area label="Подсказка ведущему" value={draft.tip} onChange={(tip) => patch({ tip })} />
          <Area label="Куда развить" value={draft.path} onChange={(path) => patch({ path })} />
          <Area label="Когда остановиться" value={draft.stop} onChange={(stop) => patch({ stop })} />
          <Area
            label="Пояснение для ребёнка"
            value={draft.child}
            onChange={(child) => patch({ child })}
          />
        </div>
        <Select
          label="Связанный вопрос для взрослых"
          options={[
            ['', 'Без связи'],
            ...data
              .filter((k) => k.id !== q.id && !k.analog)
              .map((k) => [k.id, k.text] as [string, string]),
          ]}
          value={draft.analog}
          onChange={(analog) => patch({ analog })}
        />
        <small>
          Новая редакция попадёт в библиотеку и будущие сценарии. Снимки прежних встреч сохранятся.
        </small>
        <Group>
          <Button type="submit" disabled={!valid}>
            Сохранить вопрос
          </Button>
          <Button variant="plain" onClick={onClose}>
            Отмена
          </Button>
          {original && (
            <Button variant="plain small" onClick={() => set(original)}>
              <RotateCcw />
              Исходный вариант
            </Button>
          )}
        </Group>
      </form>
    </Modal>
  )
}
export function Guidance({
  q,
  kids = false,
  brief = false,
}: {
  q: Question
  kids?: boolean
  brief?: boolean
}) {
  const analog = baseQuestion(q.analog)
  return (
    <div className="guide-question flow tight">
      {(kids || !brief) && q.child && <Notice>{q.child}</Notice>}
      {!brief && (
        <>
          <p>
            <strong>Зачем спрашивать</strong>　{q.goal || 'Свободная тема'}
          </p>
          <p>
            <strong>Через годы</strong>　{q.value || 'Собственная заметка'}
          </p>
        </>
      )}
      {q.tip && <p>{q.tip}</p>}
      {q.follow.length > 0 && q.id !== 'core-11' && (
        <div>
          <Label>По одному уточнению</Label>
          <ul>
            {q.follow.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}
      {q.path && (
        <p>
          <strong>Куда дальше</strong>　{q.path}
        </p>
      )}
      {q.stop && (
        <p className="oxide">
          <strong>Когда остановиться</strong>　{q.stop}
        </p>
      )}
      {!brief && (
        <p className="muted text-sm">
          {q.age}+ · {depth[q.depth]} · {sensitivity[q.sensitive]} ·{' '}
          {q.fixed ? 'Постоянный' : 'Индивидуальный'}
          <br />
          {q.roles.map((k) => roles[k]).join(', ')}
        </p>
      )}
      {analog && <p className="muted">Когда подрастёт　{analog.text}</p>}
    </div>
  )
}
function LibraryRow({ q, action, kids }: { q: Question; action?: ReactNode; kids?: boolean }) {
  const b = useBook()
  const [open, set] = useState(false),
    [form, show] = useState(false)
  return (
    <article className="question-row">
      <div className="question-bar">
        <button type="button" className="q-reveal" onClick={() => set(!open)} aria-expanded={open}>
          <span className="q-meta">
            {q.topic} · {q.minutes} мин {q.fixed ? '· Постоянный' : ''}
            {q.sensitive === 3 ? ' · Бережно' : ''}
          </span>
          <span>
            {q.text} {open ? <ChevronUp /> : <ChevronDown />}
          </span>
        </button>
        <div className="q-options">
          <IconButton
            label="Избранное"
            aria-pressed={b.favorites.includes(q.id)}
            onClick={() => edit((d) => toggle(d.favorites, q.id))}
          >
            <Star fill={b.favorites.includes(q.id) ? 'currentColor' : 'none'} />
          </IconButton>
          <IconButton
            label="Приоритет"
            aria-pressed={b.priority.includes(q.id)}
            onClick={() => edit((d) => toggle(d.priority, q.id))}
          >
            <Flag />
          </IconButton>
          <IconButton label="Редактировать вопрос" onClick={() => show(true)}>
            <Pencil />
          </IconButton>
          {action}
        </div>
      </div>
      {open && <Guidance q={kids ? forChild(q) : q} />}
      {form && <QuestionForm q={q} onClose={() => show(false)} />}
    </article>
  )
}
export function Library({
  onAdd,
  selected = [],
  role,
}: {
  onAdd?: (q: Question) => void
  selected?: string[]
  role?: Role
}) {
  const b = useBook(),
    [search, term] = useState(''),
    [topic, filter] = useState(''),
    [audience, who] = useState(role ?? ('' as string))
  const [sense, sensitive] = useState(''),
    [level, deep] = useState(''),
    [count, more] = useState(20)
  const [special, group] = useState(''),
    [age, years] = useState(''),
    [form, show] = useState(false)
  const all = catalogue(b)
  const norm = (s: string) => s.toLowerCase().replaceAll('ё', 'е')
  const found = all.filter(
    (q) =>
      (!topic || q.topic === topic) &&
      (!audience || q.roles.includes(audience as Role)) &&
      (!sense || q.sensitive === +sense) &&
      (!level || q.depth === +level) &&
      (!age || q.age <= +age) &&
      norm([q.text, q.topic, q.child, q.goal, ...q.follow].join(' ')).includes(norm(search.trim())) &&
      (!special ||
        (special === 'fav' && b.favorites.includes(q.id)) ||
        (special === 'priority' && b.priority.includes(q.id)) ||
        (special === 'fixed' && q.fixed) ||
        (special === 'own' && !baseQuestion(q.id)) ||
        (special === 'local' && b.custom.some((x) => x.id === q.id))),
  )
  return (
    <div className="flow library">
      <div className="search-bar">
        <Field
          label="Найти вопрос"
          value={search}
          type="search"
          placeholder="Тема, слово или фраза"
          onChange={term}
        />
        <Button onClick={() => show(true)}>
          <Plus />
          Свой вопрос
        </Button>
      </div>
      <div className="filters">
        <Select
          label="Тема"
          value={topic}
          options={[
            ['', 'Все темы'],
            ...Array.from(new Set(all.map((q) => q.topic))).sort((a, b) => a.localeCompare(b, 'ru')),
          ]}
          onChange={filter}
        />
        <Select
          label="Для кого"
          value={audience}
          options={[['', 'Все'], ...roleOptions]}
          onChange={who}
        />
        <Select
          label="Подборка"
          value={special}
          options={[
            ['', 'Все вопросы'],
            ['fixed', 'Постоянные'],
            ['fav', 'Избранное'],
            ['priority', 'Приоритет'],
            ['own', 'Мои вопросы'],
            ['local', 'Мои правки'],
          ]}
          onChange={group}
        />
        <Select
          label="Глубина"
          value={level}
          options={[
            ['', 'Любая'],
            ['1', depth[1]],
            ['2', depth[2]],
            ['3', depth[3]],
          ]}
          onChange={deep}
        />
        <Select
          label="Чувствительность"
          value={sense}
          options={[
            ['', 'Любая'],
            ['1', sensitivity[1]],
            ['2', sensitivity[2]],
            ['3', sensitivity[3]],
          ]}
          onChange={sensitive}
        />
        <Field
          type="number"
          min="0"
          max="120"
          label="Возраст"
          placeholder="Любой"
          value={age}
          onChange={years}
        />
      </div>
      <div className="split">
        <Label>
          Найдено · {found.length} из {all.length}
        </Label>
        <Button
          variant="plain small"
          onClick={() => {
            term('')
            filter('')
            who('')
            group('')
            sensitive('')
            deep('')
            years('')
            more(20)
          }}
        >
          Сбросить фильтры
        </Button>
      </div>
      <div>
        {found.slice(0, count).map((q) => (
          <LibraryRow
            key={q.id}
            q={q}
            kids={audience === 'child'}
            action={
              onAdd && (
                <IconButton
                  label={selected.includes(q.id) ? 'Уже в сценарии' : 'Добавить в сценарий'}
                  disabled={
                    selected.includes(q.id) ||
                    (role === 'child' && (!q.roles.includes('child') || q.age >= 18))
                  }
                  onClick={() => onAdd(q)}
                >
                  <Plus />
                </IconButton>
              )
            }
          />
        ))}
      </div>
      {!found.length && <Notice>Попробуйте убрать часть фильтров или сократить запрос.</Notice>}
      {found.length > count && (
        <Button variant="outline" onClick={() => more(count + 20)}>
          Показать ещё {Math.min(20, found.length - count)}
        </Button>
      )}
      {form && <QuestionForm q={NewCard()} onClose={() => show(false)} />}
    </div>
  )
}
