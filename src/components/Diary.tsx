import { useState } from 'react'
import { BookHeart, Check as Done, MailOpen } from 'lucide-react'
import { useBook, patchSession } from '../lib/store'
import { type Session } from '../lib/schema'
import { blocked, allowed, byDate } from '../lib/model'
import { plusYears, pretty, route } from '../lib/format'
import { capsuleFields, diaryFields, timePortrait } from '../content/shoot'
import { Speaker } from './Responses'
import {
  Area,
  Check,
  Button,
  Field,
  Label,
  NextLink,
  Notice,
  Photo,
  Select,
  SubHead,
  Group,
  LinkButton,
  Fold,
} from './UI'
export function NextDate({ s }: { s: Session }) {
  const b = useBook()
  function set(date: string) {
    patchSession(s.id, (d, book) => {
      d.next = date
      for (const p of book.people.filter((p) => s.people.includes(p.id))) p.next = date
    })
  }
  return (
    <div className="flow tight">
      <Field
        type="date"
        min={s.date}
        max="9999-12-31"
        label="Следующая встреча"
        value={s.next}
        onChange={set}
      />
      <Group>
        {[3, 4, 5].map((n) => (
          <Button
            variant={n === b.interval ? 'outline small' : 'small plain'}
            key={n}
            onClick={() => set(plusYears(s.date, n))}
          >
            +{n} {n === 5 ? 'лет' : 'года'}
          </Button>
        ))}
      </Group>
      <small>Дата появится в профиле и на главной. Автоматического напоминания нет.</small>
    </div>
  )
}
export function Diary({ s }: { s: Session }) {
  const restricted = s.diaryPrivate || !s.fragmentQ || blocked(s, s.fragmentQ)
  return (
    <div className="aside-grid">
      <div className="flow">
        <SubHead title="После разговора" />
        <p>
          Пока слышны интонации, оставьте несколько слов для себя. Можно вернуться позже. Мнение могло
          остаться прежним.
        </p>
        {diaryFields.map(([key, title]) => (
          <Area
            key={key}
            label={title}
            rows={key === 'tc' ? 2 : 3}
            value={s.diary[key]}
            onChange={(v) =>
              patchSession(s.id, (d) => {
                d.diary[key] = v
                if (['clip', 'tc', 'quote'].includes(key)) d.clipApproved = false
              })
            }
          />
        ))}
        <Select
          label="Какой вопрос связан с цитатой"
          value={s.fragmentQ}
          options={[
            ['', 'Только личная запись'],
            ...s.script.lines.map((l) => [l.question.id, l.question.text] as [string, string]),
          ]}
          onChange={(v) =>
            patchSession(s.id, (d) => {
              d.fragmentQ = v
              d.clipApproved = false
            })
          }
        />
        <Check
          label="Оставить этот фрагмент только в дневнике"
          checked={s.diaryPrivate}
          onChange={(v) =>
            patchSession(s.id, (d) => {
              d.diaryPrivate = v
              d.clipApproved = false
            })
          }
        />
        <Check
          label="Точный фрагмент согласован для публикации"
          disabled={
            restricted || !allowed(s, 'clips') || (!s.diary.clip?.trim() && !s.diary.quote?.trim())
          }
          checked={s.clipApproved}
          onChange={(v) =>
            patchSession(s.id, (d) => {
              d.clipApproved = v
            })
          }
        />
        <small>
          Личные мысли останутся в дневнике. Для подбора материала привяжите цитату к вопросу.
          Ограничения проверяются и при повторном открытии.
        </small>
        <Group>
          <Button
            onClick={() => {
              patchSession(s.id, (d) => {
                d.logged = true
              })
              route('session/' + s.id + '/answers')
            }}
          >
            <Done />К записи
          </Button>
          <NextLink to="post/final">Собрать финал</NextLink>
        </Group>
      </div>
      <aside className="flow">
        <div className="sheet flow">
          <Label>
            <BookHeart />
            Следующий шаг
          </Label>
          <NextDate s={s} />
          <NextLink to={'session/' + s.id + '/capsule'}>Оставить послание</NextLink>
        </div>
        <Notice>
          До очистки карты проверьте копии каждой камеры. Сделайте также копию записной книги с ответами
          и фото.
        </Notice>
        <LinkButton to="settings" variant="outline">
          Сохранить копию JSON
        </LinkButton>
        <NextLink to={'session/' + s.id + '/checks'}>Проверки после записи</NextLink>
      </aside>
    </div>
  )
}
export function Capsule({ s }: { s: Session }) {
  const b = useBook(),
    [open, set] = useState(false)
  const pid = s.activePerson
  const previous = b.sessions
    .filter(
      (t) =>
        t.id !== s.id &&
        t.status === 'done' &&
        t.people.includes(pid) &&
        byDate(t, s) < 0 &&
        (t.capsule[pid + '-letter'] || t.answers[pid]?.['core-10']?.answer),
    )
    .sort(byDate)
    .at(-1)
  function write(table: 'capsule' | 'life', k: string, v: string) {
    patchSession(s.id, (d) => {
      d[table][pid + '-' + k] = v
    })
  }
  const note = s.answers[pid]['core-10']
  return (
    <div className="aside-grid">
      <div className="flow">
        <Speaker s={s} />
        {previous && (
          <Notice>
            Спросите, хочется ли услышать послание от {pretty(previous.date)}.{' '}
            <NextLink to={'session/' + previous.id + '/capsule'}>К прошлой капсуле</NextLink>
          </Notice>
        )}
        <h2>Капсула времени</h2>
        <p>
          Сохраните обращение себе и предложите открыть его вместе при следующей встрече. Эта обложка не
          защищает данные паролем.
        </p>
        {open ? (
          <>
            <Label>Для {s.names[pid]}</Label>
            {note && (note.answer || note.tc) && (
              <Notice>
                В записи · {note.tc} {note.answer}
              </Notice>
            )}
            {capsuleFields.map(([k, label]) => (
              <Area
                key={k}
                label={label}
                value={s.capsule[pid + '-' + k]}
                onChange={(v) => write('capsule', k, v)}
              />
            ))}
            <Button onClick={() => set(false)}>Закрыть капсулу</Button>
          </>
        ) : (
          <div className="capsule-cover">
            <MailOpen />
            <h3>{s.names[pid]}</h3>
            <span>
              {pretty(s.date)} → {s.next ? pretty(s.next) : 'Следующая встреча'}
            </span>
            <Button variant="milk" onClick={() => set(true)}>
              {Object.keys(s.capsule).some((k) => k.startsWith(pid)) || note?.answer
                ? 'Открыть послание'
                : 'Наполнить капсулу'}
            </Button>
          </div>
        )}
        <SubHead title="Портрет времени" />
        <p>
          Дополните рассказ мелочами этого года. Спросите разрешение перед съёмкой вещей и фотографий.
        </p>
        <div className="fields">
          {timePortrait.map(([k, label]) => (
            <Area
              key={k}
              label={label}
              value={s.life[pid + '-' + k]}
              onChange={(v) => write('life', k, v)}
              rows={2}
            />
          ))}
        </div>
        <div className="grid2">
          {[1, 2, 3, 4].map((n) => {
            const key = pid + '-life' + n
            return (
              <Photo
                label={'Фотография ' + n}
                image={s.images[key]}
                key={key}
                onChange={(d, img) => {
                  d.sessions.find((t) => t.id === s.id)!.images[key] = img
                }}
              />
            )
          })}
        </div>
      </div>
      <aside className="sheet flow">
        <NextDate s={s} />
        <Fold title="Перед открытием">
          <p>
            Сначала запишите новые ответы на те же вопросы. Только потом предложите посмотреть старое
            обращение, чтобы оно не подсказывало формулировку. Новый ответ сохраните в новой записи.
          </p>
        </Fold>
      </aside>
    </div>
  )
}
