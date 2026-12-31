import { useEffect, useState } from 'react'
import { ArrowRight, Pause, Play, RotateCcw, Check as Done, TimerReset } from 'lucide-react'
import { rehearsal, stages, extras, traditions, games } from '../content/shoot'
import { edit, patchSession, useBook } from '../lib/store'
import { elapsed, tick, zero, traditionState } from '../lib/model'
import { frame, pad } from '../lib/format'
import type { Session, Choice } from '../lib/schema'
import {
  Group,
  Button,
  Select,
  Progress,
  Notice,
  Label,
  Check,
  Fold,
  Area,
  Field,
  choices,
  SubHead,
  NextLink,
  LinkButton,
} from './UI'

export function Rehearsal() {
  const b = useBook()
  const count = rehearsal.filter((_, i) => b.rehearsal['r' + i]).length
  return (
    <div className="aside-grid">
      <div className="flow">
        <h2>Проба без гостя</h2>
        <p>
          Проведите её накануне, в той же комнате и в тот же час, когда собираетесь снимать. Зафиксируйте
          удачные настройки в карточках техники.
        </p>
        <Label>
          Проверено · {count} из {rehearsal.length}
        </Label>
        <Progress value={count} max={rehearsal.length} label="Готовность к пробной записи" />
        <div className="check-list">
          {rehearsal.map((text, i) => (
            <Check
              key={text}
              label={text}
              checked={b.rehearsal['r' + i]}
              onChange={(v) =>
                edit((d) => {
                  d.rehearsal['r' + i] = v
                })
              }
            />
          ))}
        </div>
        <Area
          label="Выводы после прогона"
          value={b.settings.rehearsal}
          onChange={(v) =>
            edit((d) => {
              d.settings.rehearsal = v
            })
          }
        />
        <Group>
          <Button
            variant="outline small"
            onClick={() => {
              if (confirm('Сбросить отметки? Запись с выводами останется.'))
                edit((d) => {
                  d.rehearsal = {}
                })
            }}
          >
            <RotateCcw />
            Начать заново
          </Button>
          <NextLink to="learn/gear">Записать результаты теста</NextLink>
        </Group>
      </div>
      <aside className="flow">
        <img src={frame('camera')} alt="Камера на штативе" />
        <SilentTimer seconds={15} />
        <NextLink to="learn/diagrams">Схемы для прогона</NextLink>
      </aside>
    </div>
  )
}
export function SilentTimer({ s, seconds }: { s?: Session; seconds: 15 | 60 }) {
  const key = seconds === 15 ? 'portrait' : 'minute'
  const [local, set] = useState(zero)
  const timer = s ? s[key] : local
  const [, update] = useState(0)
  const remaining = Math.max(0, seconds - Math.floor(elapsed(timer) / 1000))
  function control(action: 'reset' | 'run' | 'pause') {
    const t = action === 'reset' || (remaining === 0 && action === 'run') ? zero() : { ...timer }
    if (action !== 'reset') tick(t, action === 'run')
    if (s)
      patchSession(s.id, (d) => {
        d[key] = t
      })
    else set(t)
  }
  useEffect(() => {
    if (timer.since === null) return
    const id = setInterval(() => update((n) => n + 1), 180)
    return () => clearInterval(id)
  }, [timer.since])
  const running = timer.since !== null && remaining > 0
  return (
    <div className={'silent ' + (remaining === 0 ? 'time-up' : '')}>
      <div>
        <Label>
          <TimerReset />
          {seconds === 15 ? 'Живой портрет' : 'Обычная жизнь'}
        </Label>
        <span className="countdown mono" role="timer">
          {pad(Math.floor(remaining / 60))}:{pad(remaining % 60)}
        </span>
      </div>
      <Progress max={seconds} label="Прошедшее время" value={seconds - remaining} />
      <Group>
        <Button variant="outline small" onClick={() => control(running ? 'pause' : 'run')}>
          {running ? (
            <>
              <Pause />
              Пауза
            </>
          ) : (
            <>
              <Play />
              {remaining === seconds || !remaining ? 'Старт' : 'Продолжить'}
            </>
          )}
        </Button>
        <Button variant="plain small" onClick={() => control('reset')}>
          <RotateCcw />
          Сбросить
        </Button>
      </Group>
      <small role="status">
        {remaining === 0
          ? 'Время вышло. Остановите запись на камере.'
          : 'Без звука. Включите запись на камере вручную.'}
      </small>
    </div>
  )
}
export function PortraitFrame() {
  return (
    <figure className="portrait-frame">
      <div>
        <img
          src={frame('portrait')}
          alt="Пример живого портрета. Взгляд в объектив, глаза на верхней трети кадра"
        />
        <i />
      </div>
      <figcaption>Взгляд в объектив · глаза на верхней трети</figcaption>
    </figure>
  )
}
export function Traditions({ s, compact = false }: { s: Session; compact?: boolean }) {
  function set(id: string, choice: string) {
    patchSession(s.id, (d) => {
      d.traditions[id] = choice as Choice
    })
  }
  return (
    <div className="traditions">
      {traditions.map(([id, title, body], i) => {
        const current = traditionState(s, id)
        return (
          <div className="trad-row" key={id}>
            <div>
              <Label>
                {pad(i + 1)}　/　{title}
              </Label>
              {!compact && <p>{body}</p>}
            </div>
            {current === 'na' ? (
              <small>Только для мамы и папы отдельно</small>
            ) : (
              <Select
                aria-label={title}
                label="Отметка"
                options={choices}
                value={current}
                onChange={(v) => set(id, v)}
              />
            )}
          </div>
        )
      })}
      {!compact && (
        <div className="flow mt-6">
          <div className="grid2">
            <SilentTimer seconds={60} s={s} />
            <div className="flow tight">
              <Area
                label="Что в быту повторить через годы"
                value={s.shots.repeat}
                onChange={(v) =>
                  patchSession(s.id, (d) => {
                    d.shots.repeat = v
                  })
                }
              />
              <Field
                label="Отдельный файл и естественный звук"
                value={s.shots.scene ?? ''}
                onChange={(v) =>
                  patchSession(s.id, (d) => {
                    d.shots.scene = v
                  })
                }
              />
            </div>
          </div>
          <div className="grid2">
            <PortraitFrame />
            <div className="flow">
              <SilentTimer seconds={15} s={s} />
              <Field
                label="Файл живого портрета"
                value={s.shots.portrait ?? ''}
                onChange={(v) =>
                  patchSession(s.id, (d) => {
                    d.shots.portrait = v
                  })
                }
              />
              <NextLink to={'session/' + s.id + '/setup'}>Приложить стоп-кадр</NextLink>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
export function Games({ s }: { s: Session }) {
  return (
    <div className="traditions">
      {games.map(([key, title, what]) => (
        <div className="trad-row" key={key}>
          <div>
            <h4>{title}</h4>
            <p>{what}</p>
          </div>
          <Select
            label="Отметка"
            aria-label={title}
            options={choices}
            value={s.extra[key] || 'todo'}
            onChange={(v) =>
              patchSession(s.id, (d) => {
                d.extra[key] = v as Choice
              })
            }
          />
        </div>
      ))}
    </div>
  )
}
export function checksTotal(s: Session) {
  const keys = stages.flatMap(([stage, , list]) => list.map((_, i) => stage + i))
  return { all: keys.length, n: keys.filter((k) => s.checklist[k]).length }
}
export function Checklists({ s }: { s: Session }) {
  const { n, all } = checksTotal(s)
  const active = stages.findIndex(([stage, , list]) => list.some((_, k) => !s.checklist[stage + k]))
  return (
    <div className="aside-grid">
      <div className="flow">
        <div className="split">
          <h2>Съёмочный день</h2>
          <Label>
            {n} из {all}
          </Label>
        </div>
        <Progress label="Готовность встречи" value={n} max={all} />
        <div>
          {stages.map(([id, title, list], i) => {
            const done = list.filter((_, k) => s.checklist[id + k]).length
            return (
              <Fold
                key={id}
                pre={pad(i + 1)}
                title={title}
                initial={i === active}
                side={done === list.length ? <Done /> : done + ' / ' + list.length}
              >
                <div className="check-list">
                  {list.map((text, j) => (
                    <Check
                      key={j}
                      label={text}
                      checked={s.checklist[id + j]}
                      onChange={(v) =>
                        patchSession(s.id, (d) => {
                          d.checklist[id + j] = v
                        })
                      }
                    />
                  ))}
                </div>
              </Fold>
            )
          })}
        </div>
        <SubHead title="Пять традиций" />
        <Traditions s={s} />
        {s.script.role === 'child' && (
          <>
            <SubHead title="Можно поиграть" />
            <Games s={s} />
          </>
        )}
        <SubHead title="Дополнительные кадры" />
        <p>
          Попросите разрешение на каждый эпизод. Пусть действие начнётся до движения и закончится после
          него. Подержите кадр ещё несколько секунд.
        </p>
        <div className="extras">
          {extras.map((text, i) => (
            <Select
              key={text}
              label={text}
              value={s.extra['shot' + i] || 'todo'}
              options={choices}
              onChange={(v) =>
                patchSession(s.id, (d) => {
                  d.extra['shot' + i] = v as Choice
                })
              }
            />
          ))}
        </div>
      </div>
      <aside className="flow">
        <Notice>
          Флажки помогают вспомнить этапы. До съёмки заполните отдельный раздел согласий у каждого
          участника.
        </Notice>
        <LinkButton to={'session/' + s.id} variant="outline">
          К встрече
          <ArrowRight />
        </LinkButton>
        <NextLink to="shoot/rehearsal">Отдельный пробный прогон</NextLink>
        <NextLink to="learn/audio">Проверить петлички</NextLink>
        <NextLink to="post/storage">Хранение и проверка копий</NextLink>
      </aside>
    </div>
  )
}
