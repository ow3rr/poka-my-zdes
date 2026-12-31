import { useState } from 'react'
import { Ban, Flag, Trash2, ArrowRight } from 'lucide-react'
import { type Session, type Answer, type Mark, markNames, type Line } from '../lib/schema'
import { patchSession } from '../lib/store'
import { answerFor, blankAnswer, blocked, allowed, doneCount, pending } from '../lib/model'
import { pad, parseTC, tc } from '../lib/format'
import {
  Area,
  Field,
  Check,
  Select,
  Group,
  Label,
  Notice,
  Segments,
  Button,
  IconButton,
  Fold,
  LinkButton,
  SubHead,
} from './UI'
import { Guidance } from './Questions'
import { Traditions } from './Checklists'

export const states: Record<Answer['state'], string> = {
  open: 'Без отметки',
  answered: 'Раскрыт',
  skip: 'Пропуск',
  declined: 'Отказ',
  later: 'Перенос',
}
export function Speaker({ s }: { s: Session }) {
  return s.people.length === 2 ? (
    <Segments
      label="Чей ответ"
      value={s.activePerson}
      options={s.people.map((pid) => [pid, s.names[pid]])}
      onChange={(v) =>
        patchSession(s.id, (d) => {
          d.activePerson = v
        })
      }
    />
  ) : null
}
export function lockFragment(s: Session, qid: string) {
  for (const pid of s.people) {
    const a = s.answers[pid][qid]
    if (a) a.approved = false
  }
  for (const m of s.marks) if (m.qid === qid) m.approved = false
  if (s.fragmentQ === qid || !s.fragmentQ) s.clipApproved = false
}
export function ResponseFields({ s, line, live = false }: { s: Session; line: Line; live?: boolean }) {
  const q = line.question,
    who = s.activePerson,
    id = q.id
  const a = s.answers[who]?.[id] || blankAnswer()
  const locked = blocked(s, id)
  function set(values: Partial<Answer>) {
    patchSession(s.id, (d) => {
      const answer = answerFor(d, id, who)
      Object.assign(answer, values)
      if (values.private || values.state === 'declined') lockFragment(d, id)
      if (!('approved' in values) && ('quote' in values || 'tc' in values || 'answer' in values))
        answer.approved = false
    })
  }
  return (
    <div className="flow">
      {!live && (
        <>
          <Speaker s={s} />
          <div className="fields">
            <Select
              label="Отметка"
              options={Object.entries(states)}
              value={a.state}
              onChange={(v) => set({ state: v as Answer['state'] })}
            />
            <Field
              label="Таймкод и дубль"
              value={a.tc}
              placeholder="00:00:00"
              onChange={(tc) => set({ tc })}
            />
          </div>
        </>
      )}
      <Field
        label="Как прозвучал вопрос"
        placeholder={q.text}
        value={a.spoken}
        onChange={(spoken) => set({ spoken })}
      />
      <Area
        rows={live ? 2 : 4}
        label="Ответ или расшифровка"
        value={a.answer}
        onChange={(answer) => set({ answer })}
      />
      <Area rows={2} label="Цитата дословно" value={a.quote} onChange={(quote) => set({ quote })} />
      {!live && <Area label="Заметки" value={a.note} onChange={(note) => set({ note })} rows={2} />}
      <Check
        label="Запретить публикацию всего ответа"
        checked={a.private}
        onChange={(v) => set({ private: v })}
      />
      {!live &&
        (locked ? (
          <Notice variant="danger">
            Закрыто для монтажа. Проверьте отказы, запреты и метки всех участников.
          </Notice>
        ) : (
          <Check
            label="Этот конкретный отрывок согласован всеми для публикации"
            checked={a.approved}
            disabled={!allowed(s, 'clips') || !(a.quote.trim() || a.answer.trim() || a.tc.trim())}
            onChange={(approved) => set({ approved })}
          />
        ))}
    </div>
  )
}
function MarkTime({ value, commit }: { value: number; commit: (n: number) => void }) {
  const [raw, set] = useState(tc(value))
  const parsed = parseTC(raw)
  return (
    <Field
      label="Таймкод"
      value={raw}
      onChange={(v) => {
        set(v)
        const ms = parseTC(v)
        if (ms !== null) commit(ms)
      }}
      hint={parsed === null ? 'Нужно чч:мм:сс' : undefined}
      onBlur={() => set(tc(value))}
    />
  )
}
export function Marks({ s, quick = false }: { s: Session; quick?: boolean }) {
  return (
    <div className="flow">
      {!s.marks.length && (
        <p className="muted">Метки появятся во время интервью. У каждой будет свой таймкод и вопрос.</p>
      )}
      {[...s.marks].reverse().map((m) => {
        const line = s.script.lines.find((x) => x.question.id === m.qid)
        function change(values: Partial<Mark>) {
          patchSession(s.id, (d) => {
            const mark = d.marks.find((x) => x.id === m.id)!
            Object.assign(mark, values)
            if ('ms' in values || 'note' in values) mark.approved = false
            if (mark.private) lockFragment(d, mark.qid)
          })
        }
        return (
          <section className="mark-entry" key={m.id}>
            <div className="split">
              <Label>
                {m.type === 'ban' ? <Ban /> : <Flag />}
                {markNames[m.type]} · {s.names[m.person]}
              </Label>
              <IconButton
                label="Удалить метку"
                onClick={() => {
                  if (
                    confirm(
                      m.type === 'ban'
                        ? 'Снять эту метку запрета? Одобрение отрывка потребуется заново.'
                        : 'Удалить метку?',
                    )
                  )
                    patchSession(s.id, (d) => {
                      d.marks = d.marks.filter((x) => x.id !== m.id)
                    })
                }}
              >
                <Trash2 />
              </IconButton>
            </div>
            <p>{line?.question.text}</p>
            <div className="mark-fields">
              <MarkTime value={m.ms} commit={(ms) => change({ ms })} />
              <Field
                label="Фрагмент или пояснение"
                value={m.note}
                onChange={(note) => change({ note })}
              />
            </div>
            {m.type === 'ban' ? (
              <small>Закрывает вопрос целиком, в том числе в совместной беседе.</small>
            ) : (
              <>
                <Check
                  label="Запретить показ"
                  checked={m.private}
                  onChange={(v) => change({ private: v })}
                />
                {!quick && (
                  <Check
                    label="Этот отрывок согласован для публикации"
                    disabled={blocked(s, m.qid) || !allowed(s, 'clips')}
                    checked={m.approved}
                    onChange={(approved) => change({ approved })}
                  />
                )}
              </>
            )}
          </section>
        )
      })}
    </div>
  )
}
export function Answers({ s }: { s: Session }) {
  const [filter, set] = useState('all')
  const remaining = pending(s)
  return (
    <div className="aside-grid">
      <div className="flow">
        <SubHead title="Ответы и таймкоды" />
        <div className="split">
          <Speaker s={s} />
          <Label>
            Раскрыто · {doneCount(s)} из {s.script.lines.length}
          </Label>
        </div>
        <Select
          label="Показать вопросы"
          value={filter}
          options={[
            ['all', 'Все вопросы'],
            ['pending', 'Осталось на потом'],
            ['fixed', 'Постоянные'],
            ['private', 'С запретом публикации'],
          ]}
          onChange={set}
        />
        <div>
          {s.script.lines.map((l, i) => {
            const q = l.question,
              pid = s.activePerson,
              a = s.answers[pid][q.id]
            if (
              (filter === 'pending' && !remaining.includes(l)) ||
              (filter === 'fixed' && !l.fixed) ||
              (filter === 'private' && !blocked(s, q.id))
            )
              return null
            return (
              <Fold
                key={q.id}
                title={q.text}
                pre={pad(i + 1)}
                side={blocked(s, q.id) ? <Ban /> : states[a?.state || 'open']}
              >
                <div className="flow">
                  <ResponseFields s={s} line={l} />
                  <Fold title="Подсказки из снимка сценария">
                    <Guidance q={q} />
                  </Fold>
                </div>
              </Fold>
            )
          })}
        </div>
        {!!remaining.length && s.status === 'done' && (
          <LinkButton to={'shoot/new/continue/' + s.id} variant="outline">
            Перенести оставшееся · {remaining.length}
            <ArrowRight />
          </LinkButton>
        )}
        <SubHead title="Метки">
          <Label>{s.marks.length}</Label>
        </SubHead>
        <Marks s={s} />
        {s.events.length > 0 && (
          <Fold title="Ход записи">
            <div className="flow tight">
              {s.events.map((e, i) => (
                <div className="mono text-sm" key={i}>
                  {e}
                </div>
              ))}
            </div>
          </Fold>
        )}
      </div>
      <aside className="flow">
        <div className="sheet flow">
          <Label>Файлы на ваших дисках</Label>
          {[
            ['files', 'Папка или идентификаторы A, B и звука'],
            ['transcript', 'Полная расшифровка или ссылка на файл'],
            ['notes', 'Заметки о записи'],
          ].map(([key, title]) => (
            <Area
              key={key}
              label={title}
              rows={4}
              value={s.notes[key]}
              onChange={(v) =>
                patchSession(s.id, (d) => {
                  d.notes[key] = v
                })
              }
            />
          ))}
          <Select
            label="Статус обработки"
            options={[
              'Исходники',
              'Сделаны копии',
              'Расшифровано',
              'Черновой монтаж',
              'Согласовано',
              'Готово',
            ]}
            value={s.process}
            onChange={(v) =>
              patchSession(s.id, (d) => {
                d.process = v
              })
            }
          />
          <small>
            Здесь только текстовые пути и пометки. Оригиналы видео и аудио держите на своих носителях.
          </small>
        </div>
        <div>
          <Label>Пять традиций</Label>
          <Traditions compact s={s} />
        </div>
        <Group>
          <Button
            variant="outline small"
            onClick={() =>
              patchSession(s.id, (d) => {
                for (const l of d.script.lines)
                  if (!d.answers[d.activePerson][l.question.id])
                    answerFor(d, l.question.id).state = 'later'
              })
            }
          >
            Отметить незаданные для переноса
          </Button>
        </Group>
      </aside>
    </div>
  )
}
