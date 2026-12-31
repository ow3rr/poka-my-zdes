import { useState } from 'react'
import { UserRoundPlus } from 'lucide-react'
import { edit, useBook } from '../lib/store'
import { newPerson, byDate, participants, numbered } from '../lib/model'
import { roles, roleKeys, type Role, type Person, type Session } from '../lib/schema'
import { ageAt, frame, pretty, today, years } from '../lib/format'
import { Button, Field, Select, Modal, Group, Notice, LinkButton, Label, type Opt } from './UI'
export const personRoles = roleKeys.filter((r) => !['pair', 'closing'].includes(r))
export function PersonFields({
  person: p,
  change,
  showRole = true,
}: {
  person: Person
  change: (p: Person) => void
  showRole?: boolean
}) {
  function patch(fields: Partial<Person>) {
    change({ ...p, ...fields })
  }
  return (
    <div className="fields">
      <Field
        label="Имя или псевдоним"
        placeholder={p.role === 'self' ? 'Можно указать «Я»' : 'Как обращаться'}
        required
        value={p.name}
        maxLength={100}
        onChange={(name) => patch({ name })}
      />
      {showRole && (
        <Select
          label="Для сценария"
          options={personRoles.map((k) => [k, roles[k]])}
          value={p.role}
          onChange={(v) => patch({ role: v as Role })}
        />
      )}
      <Field
        label="Связь со мной"
        placeholder={roles[p.role]}
        value={p.relation}
        onChange={(relation) => patch({ relation })}
      />
      <Field
        label="Дата рождения"
        type="date"
        min="1800-01-01"
        max={today()}
        value={p.birth}
        onChange={(birth) => patch({ birth, age: '', ageAsOf: today() })}
      />
      <Field
        label={p.birth ? 'Возраст по дате рождения' : 'Или возраст сейчас'}
        type="number"
        min="0"
        max="125"
        step="1"
        value={ageAt(p, today())}
        disabled={!!p.birth}
        placeholder="Необязательно"
        hint={
          !p.birth ? 'Без даты рождения возраст на будущих встречах будет приблизительным.' : undefined
        }
        onChange={(age) => patch({ age, ageAsOf: today() })}
      />
    </div>
  )
}
export function PersonForm({
  existing,
  onClose,
  after,
}: {
  existing?: Person
  onClose: () => void
  after?: (id: string) => void
}) {
  const [p, set] = useState(existing || newPerson('', 'other'))
  return (
    <Modal title={existing ? 'Изменить профиль' : 'Новый участник'} onClose={onClose}>
      <form
        className="flow"
        onSubmit={(e) => {
          e.preventDefault()
          if (!p.name.trim()) return
          edit((d) => {
            const idx = d.people.findIndex((v) => v.id === p.id)
            const save = { ...p, name: p.name.trim() }
            if (idx === -1) d.people.push(save)
            else d.people[idx] = save
          })
          onClose()
          after?.(p.id)
        }}
      >
        <PersonFields person={p} change={set} />
        <small>
          Профиль сохранится в этом браузере. В старых интервью останутся имя и возраст на дату записи.
        </small>
        <Group>
          <Button type="submit" disabled={!p.name.trim()}>
            {existing ? 'Сохранить профиль' : 'Добавить участника'}
          </Button>
          <Button variant="plain" onClick={onClose}>
            Отмена
          </Button>
        </Group>
      </form>
    </Modal>
  )
}
export function PersonChooser({
  role,
  index,
  id,
  setId,
  exclude = '',
}: {
  role: Role
  index: number
  id: string
  setId: (s: string) => void
  exclude?: string
}) {
  const b = useBook()
  const group = role === 'pair' ? (index === 0 ? 'mom' : 'dad') : role === 'closing' ? 'self' : role
  const items = [...b.people.filter((p) => p.id !== exclude)].sort(
    (a, b) => +(b.role === group) - +(a.role === group),
  )
  const options: Opt[] = [
    ['', 'Создать профиль'],
    ...items.map((p) => [p.id, p.name + ' · ' + (p.relation || roles[p.role])] as [string, string]),
  ]
  return (
    <Select
      label={role === 'pair' ? 'Участник ' + (index + 1) : 'Участник'}
      value={id}
      onChange={setId}
      options={options}
    />
  )
}
export function Portrait({ p, large = false }: { p: Person; large?: boolean }) {
  const b = useBook()
  return (
    <div className={'avatar ' + (large ? 'large' : '')}>
      {p.photo && b.attachments[p.photo] ? (
        <img src={b.attachments[p.photo]} alt="" />
      ) : (
        p.name.trim().slice(0, 1).toUpperCase()
      )}
    </div>
  )
}
export function PeopleEmpty() {
  const [creating, set] = useState(false)
  return (
    <section className="people-empty">
      <div className="flow">
        <Label>Личный архив</Label>
        <h2>Первый голос</h2>
        <p>
          Создайте первый профиль или сразу запланируйте интервью. После разговора здесь останутся
          вопросы, заметки и таймкоды.
        </p>
        <Group>
          <Button onClick={() => set(true)}>
            <UserRoundPlus />
            Добавить участника
          </Button>
          <LinkButton variant="plain" to="shoot/new/self" arrow>
            Начать с себя
          </LinkButton>
        </Group>
        {creating && <PersonForm onClose={() => set(false)} />}
      </div>
      <img src={frame('photo')} alt="Иллюстрация к архиву. В руках старый снимок" loading="lazy" />
    </section>
  )
}
export function Meetings({ list, compact = false }: { list: Session[]; compact?: boolean }) {
  const b = useBook()
  if (!list.length)
    return (
      <Notice>
        Встреч пока нет.{' '}
        <a className="text-link" href="#shoot/new">
          Запланировать
        </a>
      </Notice>
    )
  return (
    <div className="meetings">
      {[...list]
        .sort((a, b) => (compact ? byDate(b, a) : byDate(a, b)))
        .map((s) => (
          <a href={'#session/' + s.id + (s.status === 'done' ? '/answers' : '')} key={s.id}>
            <span className="date-stamp">
              {pretty(s.date, true)}　{s.time}
            </span>
            <div>
              <h3>{participants(s)}</h3>
              <span className="muted text-sm">
                {roles[s.script.role]} · {numbered(b, s.cycle)}{' '}
                {s.people.length === 1 && s.ages[s.people[0]] ? ' · ' + years(s.ages[s.people[0]]) : ''}
              </span>
            </div>
            <span className={'badge ' + (s.status === 'done' ? 'good' : '')}>
              {s.status === 'done' ? s.process : s.status === 'live' ? 'Идёт интервью' : 'В плане'}
            </span>
            <span className="arrow">↗</span>
          </a>
        ))}
    </div>
  )
}
