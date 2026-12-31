import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Ban,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  CornerUpLeft,
  Heart,
  Keyboard,
  List,
  ListChecks,
  Maximize2,
  Minimize2,
  NotebookPen,
  Pause,
  Play,
  Quote,
  Settings2,
  SkipForward,
  Square,
  X,
} from 'lucide-react'
import { useBook, patchSession, useSave } from '../lib/store'
import {
  answerFor,
  blocked,
  doneCount,
  elapsed,
  mayStart,
  participants,
  pauseTalk,
  pending,
  traditionState,
} from '../lib/model'
import { markNames, type Mark, type Session, type Answer } from '../lib/schema'
import {
  addMark,
  cameraToggle,
  correctCamera,
  finish,
  jump,
  recordResult,
  currentQuestion,
} from '../lib/live'
import { pad, parseTC, route, tc } from '../lib/format'
import {
  Area,
  Field,
  Button,
  Select,
  Modal,
  Notice,
  Group,
  IconButton,
  LinkButton,
  Progress,
  choices,
  SubHead,
} from '../components/UI'
import { Guidance } from '../components/Questions'
import { Speaker, ResponseFields, Marks, states } from '../components/Responses'
import { PortraitFrame, SilentTimer, Traditions, Games } from '../components/Checklists'
import { PlanReader } from '../components/PlanReader'
import { StatusBanner } from '../components/Shell'
import './live.css'

const markIcons = {
  quote: Quote,
  feeling: Heart,
  story: BookOpen,
  reels: Clapperboard,
  return: CornerUpLeft,
  ban: Ban,
}
const labels = Object.keys(markNames) as Mark['type'][]
type Panel =
  | 'plan'
  | 'notes'
  | 'marks'
  | 'timing'
  | 'list'
  | 'traditions'
  | 'keys'
  | 'leave'
  | 'finish'
  | 'break'
  | ''
function useTime() {
  const [at, set] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 250)
    return () => clearInterval(timer)
  }, [])
  return at
}
function useWake() {
  const [awake, set] = useState(false)
  useEffect(() => {
    let active: WakeLockSentinel | undefined,
      disposed = false
    async function wake() {
      if (
        !('wakeLock' in navigator) ||
        document.visibilityState !== 'visible' ||
        (active && !active.released)
      )
        return
      try {
        active = await navigator.wakeLock.request('screen')
        if (disposed) {
          void active.release()
          return
        }
        set(true)
        active.addEventListener('release', () => {
          if (!disposed) set(false)
        })
      } catch {
        if (!disposed) set(false)
      }
    }
    void wake()
    document.addEventListener('visibilitychange', wake)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', wake)
      void active?.release()
    }
  }, [])
  return awake
}
function CameraPanel({ s, close }: { s: Session; close: () => void }) {
  const at = useTime()
  const [raw, set] = useState(tc(elapsed(s.camera)))
  const time = parseTC(raw)
  return (
    <Modal title="Отсчёт камеры A" onClose={close} theme="live-dialog">
      <div className="flow">
        <p className="clock-large mono">{tc(elapsed(s.camera, at))}</p>
        <p>
          Нажмите после остановки или запуска камеры вручную. Пауза разговора не меняет этот отсчёт.
          Новые метки используют показанное время.
        </p>
        <Button variant="outline" onClick={() => patchSession(s.id, cameraToggle)}>
          {s.camera.since === null ? (
            <>
              <Play />
              Продолжить отсчёт камеры
            </>
          ) : (
            <>
              <Square />
              Остановить отсчёт камеры
            </>
          )}
        </Button>
        <Field
          label="Исправить таймкод"
          value={raw}
          onChange={set}
          hint="ЧЧ:ММ:СС по экрану камеры. Старые метки останутся на прежнем времени."
        />
        <Button
          disabled={time === null}
          onClick={() => {
            if (time !== null) patchSession(s.id, (d) => correctCamera(d, time))
            close()
          }}
        >
          Установить таймкод
        </Button>
      </div>
    </Modal>
  )
}
function Clocks({ s, show }: { s: Session; show: () => void }) {
  const at = useTime()
  return (
    <div className="live-clocks">
      <div>
        <span>Беседа</span>
        <strong data-testid="talk">{tc(elapsed(s.talk, at))}</strong>
      </div>
      <div>
        <span>Блок</span>
        <strong data-testid="block">{tc(elapsed(s.block, at))}</strong>
      </div>
      <button type="button" onClick={show} title="Отсчёт камеры A">
        <span>Камера A　{s.camera.since === null ? 'стоп' : <Settings2 />}</span>
        <strong data-testid="camera">{tc(elapsed(s.camera, at))}</strong>
      </button>
    </div>
  )
}
function wrapUp(s: Session) {
  patchSession(s.id, finish)
  route('session/' + s.id + '/diary')
}
function End({ s, close }: { s: Session; close: () => void }) {
  const left = pending(s).length
  const state = traditionState(s, 'portrait')
  return (
    <Modal
      title="Завершить разговор"
      subtitle={participants(s)}
      theme="live-dialog"
      onClose={close}
      wide
    >
      <div className="flow">
        <p>
          Выдержите паузу. «Спасибо тебе за этот разговор. Если хочется, давай ещё 15 секунд просто
          посмотрим в объектив». Можно улыбнуться, помолчать или отказаться.
        </p>
        <div className="grid2">
          <PortraitFrame />
          <div className="flow tight">
            <SilentTimer seconds={15} s={s} />
            <Select
              label="Отметка портрета"
              options={choices}
              value={state}
              onChange={(v) =>
                patchSession(s.id, (d) => {
                  d.traditions.portrait = v as Session['traditions'][string]
                })
              }
            />
          </div>
        </div>
        <p>
          Сохраните стоп-кадр. Запишите тишину комнаты и остановите все устройства вручную. После записи
          уточните, что оставить.
        </p>
        {!!left && (
          <Notice>
            Ещё вопросов · {left}. Они сохранятся вместе с отметками. Продолжение можно назначить из
            карточки записи.
          </Notice>
        )}
        <Group>
          <Button onClick={() => wrapUp(s)}>
            <Check />
            Завершить и открыть дневник
          </Button>
          <Button variant="outline" onClick={close}>
            Вернуться
          </Button>
        </Group>
      </div>
    </Modal>
  )
}
function Stage({ s }: { s: Session }) {
  const save = useSave()
  const [panel, setPanel] = useState<Panel>(''),
    [hints, show] = useState(false),
    [message, say] = useState(''),
    [full, screen] = useState(!!document.fullscreenElement)
  const [extra, setExtra] = useState(false)
  const wait = useRef<number>(0)
  const awake = useWake()
  const lines = s.script.lines,
    line = lines[s.index],
    q = currentQuestion(s)
  const next = lines[s.index + 1]
  const running = s.talk.since !== null
  const a = s.answers[s.activePerson][q.id]
  const kids = s.script.role === 'child'
  useLayoutEffect(() => {
    // Moving on after a long prompt must not leave the next one above the screen.
    if (window.scrollY > 64) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [s.index])
  function edit(fn: (d: Session) => void) {
    patchSession(s.id, fn)
  }
  function flash(text: string) {
    window.clearTimeout(wait.current)
    say(text)
    wait.current = window.setTimeout(() => say(''), 2500)
  }
  function close() {
    setPanel('')
  }
  function go(index: number) {
    edit((d) => jump(d, index))
    show(false)
    setExtra(false)
    close()
  }
  function result(state: Answer['state']) {
    let r: string | undefined
    edit((d) => {
      r = recordResult(d, state)
    })
    show(false)
    setExtra(false)
    if (r === 'last') setPanel('finish')
    if (r === 'break') setPanel('break')
    if (r === 'another') flash('Тот же вопрос второму участнику')
  }
  function mark(type: Mark['type']) {
    let text = ''
    edit((d) => {
      text = addMark(d, type)
    })
    flash(text)
  }
  function pause() {
    edit((d) => pauseTalk(d, !running))
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen()
      else flash('Для полного экрана откройте приложение с экрана «Домой»')
    } catch {
      flash('Браузер ограничил полноэкранный режим')
    }
  }
  useEffect(() => {
    function sync() {
      screen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', sync)
    return () => {
      window.clearTimeout(wait.current)
      document.removeEventListener('fullscreenchange', sync)
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    }
  }, [])
  useLayoutEffect(() => {
    function key(e: KeyboardEvent) {
      const el = e.target as HTMLElement
      if (
        panel ||
        e.repeat ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        el.closest('input,textarea,select,dialog,[contenteditable=true]')
      )
        return
      if (el.closest('button,a') && (e.code === 'Space' || e.code === 'Enter')) return
      const cmd: Record<string, () => void> = {
        ArrowLeft: () => go(s.index - 1),
        ArrowRight: () => go(s.index + 1),
        Space: pause,
        Enter: () => result('answered'),
        KeyS: () => result('skip'),
        KeyN: () => setPanel('notes'),
        KeyH: () => show(!hints),
        KeyF: fullscreen,
        KeyM: () => setPanel('marks'),
        KeyQ: () => setPanel('list'),
      }
      if (cmd[e.code]) {
        e.preventDefault()
        cmd[e.code]()
      } else if (/^[1-6]$/.test(e.key)) {
        e.preventDefault()
        mark(labels[+e.key - 1])
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })
  return (
    <main className="live-stage">
      <StatusBanner />
      <div className="live-frame">
        <header className="live-top">
          <div className="live-person">
            <div className="live-label">
              <span className="red-dot" />
              Интервью
            </div>
            <h2>{participants(s)}</h2>
          </div>
          <Clocks s={s} show={() => setPanel('timing')} />
          <Group className="live-utility">
            <IconButton label="Клавиши и экран" onClick={() => setPanel('keys')}>
              <Keyboard />
            </IconButton>
            <IconButton label={full ? 'Выйти из полного экрана' : 'На весь экран'} onClick={fullscreen}>
              {full ? <Minimize2 /> : <Maximize2 />}
            </IconButton>
            <IconButton label="Выйти к встрече" onClick={() => setPanel('leave')}>
              <X />
            </IconButton>
          </Group>
        </header>
        <section className="live-card">
          <div className="live-index">
            <button type="button" onClick={() => setPanel('list')}>
              <List />
              {pad(s.index + 1)} / {pad(lines.length)}
            </button>
            <span>{line.block}</span>
            {line.priority && <b>Приоритет</b>}
            {a?.state && a.state !== 'open' && <b>{states[a.state]}</b>}
          </div>
          {s.people.length > 1 && (
            <div className="live-speaker">
              <Speaker s={s} />
              <small>Сначала один рассказ, потом другой</small>
            </div>
          )}
          {!running && (
            <button type="button" className="paused" onClick={pause}>
              Разговор на паузе · продолжить
            </button>
          )}
          <h1 aria-live="polite">{q.text}</h1>
          {kids && q.child && <p className="kid-cue">{q.child}</p>}
          <Group className="live-tools">
            {s.script.role === 'closing' && (
              <button type="button" onClick={() => setPanel('plan')}>
                <Clapperboard />
                План реакции
              </button>
            )}
            <button type="button" aria-expanded={hints} onClick={() => show(!hints)}>
              Подсказки {hints ? <ChevronUp /> : <ChevronDown />}
            </button>
            <button type="button" onClick={() => setPanel('notes')}>
              <NotebookPen />
              Заметки{a?.note ? ' •' : ''}
            </button>
            <button type="button" onClick={() => setPanel('traditions')}>
              <ListChecks />
              {kids ? 'Игры и традиции' : 'Традиции'}
            </button>
          </Group>
          {hints && <Guidance q={q} brief />}
          <p className="up-next">
            <span>Далее</span>
            {next ? next.question.text : 'Тишина, благодарность и живой портрет'}
          </p>
          {blocked(s, q.id) && (
            <span className="closed-mark">
              <Ban />
              Запрет публикации
            </span>
          )}
        </section>
        <div className="live-bottom">
          <div className="flash" role="status">
            {message}
          </div>
          <div className="quick-marks">
            {labels.map((type, i) => {
              const Icon = markIcons[type]
              return (
                <button key={type} type="button" onClick={() => mark(type)}>
                  <Icon />
                  <span>{markNames[type]}</span>
                  <kbd>{i + 1}</kbd>
                </button>
              )
            })}
            <button type="button" onClick={() => setPanel('marks')} className="all-marks">
              Метки · {s.marks.length}
            </button>
          </div>
          <Progress max={lines.length} value={doneCount(s)} label="Раскрыто вопросов" />
          <div className="transport">
            <Group className="secondary-controls">
              <IconButton label="Назад" disabled={s.index === 0} onClick={() => go(s.index - 1)}>
                <ArrowLeft />
              </IconButton>
              <Button variant="outline" onClick={pause}>
                {running ? (
                  <>
                    <Pause />
                    Пауза
                  </>
                ) : (
                  <>
                    <Play />
                    Продолжить
                  </>
                )}
              </Button>
            </Group>
            <Group className="question-controls">
              <Button variant="plain" onClick={() => result('skip')}>
                <SkipForward />
                Пропустить
              </Button>
              <IconButton
                label="Перенос или отказ"
                aria-expanded={extra}
                onClick={() => setExtra(!extra)}
              >
                <ChevronUp />
              </IconButton>
              <Button onClick={() => result('answered')}>
                Раскрыт
                <ArrowRight />
              </Button>
            </Group>
            <Button variant="plain" onClick={() => setPanel('finish')}>
              <Square />
              Завершить
            </Button>
          </div>
          {extra && (
            <Group className="extra-controls">
              <Button variant="outline small" onClick={() => result('later')}>
                Перенести вопрос
              </Button>
              <Button variant="outline small" onClick={() => result('declined')}>
                Отказ
              </Button>
            </Group>
          )}
          <div className="live-caption">
            <span>
              {awake ? 'Экран активен' : 'Проверьте автоблокировку'} ·{' '}
              {save === 'ready' ? 'Сохранено' : 'Сохранение…'}
            </span>
            <span>Таймер не управляет камерами</span>
          </div>
        </div>
      </div>
      {panel === 'plan' && (
        <Modal title="План реакции" onClose={close} theme="live-dialog" wide>
          <PlanReader />
        </Modal>
      )}
      {panel === 'timing' && <CameraPanel s={s} close={close} />}
      {panel === 'notes' && (
        <Modal theme="live-dialog" title="К ответу" subtitle={s.names[s.activePerson]} onClose={close}>
          <div className="flow">
            <p className="serif">{q.text}</p>
            <Area
              autoFocus
              label="Быстрая заметка"
              value={a?.note}
              onChange={(v) =>
                edit((d) => {
                  answerFor(d, q.id).note = v
                })
              }
            />
            <ResponseFields line={line} live s={s} />
            <Button onClick={close}>Готово</Button>
          </div>
        </Modal>
      )}
      {panel === 'marks' && (
        <Modal theme="live-dialog" title="Метки" onClose={close}>
          <Marks s={s} quick />
        </Modal>
      )}
      {panel === 'traditions' && (
        <Modal theme="live-dialog" title="Традиции встречи" onClose={close} wide>
          <Traditions s={s} compact />
          {kids && (
            <>
              <SubHead title="Перерыв на игру" />
              <Games s={s} />
            </>
          )}
          <div className="mt-5 grid2">
            <SilentTimer seconds={60} s={s} />
            <SilentTimer seconds={15} s={s} />
          </div>
        </Modal>
      )}
      {panel === 'list' && (
        <Modal
          title="Ход разговора"
          subtitle={'Раскрыто ' + doneCount(s) + ' из ' + lines.length}
          theme="live-dialog"
          onClose={close}
          wide
        >
          <div className="live-list">
            {lines.map((l, i) => (
              <button
                type="button"
                key={l.question.id}
                onClick={() => go(i)}
                aria-current={i === s.index ? 'step' : undefined}
              >
                <span>{pad(i + 1)}</span>
                <strong>{l.question.text}</strong>
                <small>{states[s.answers[s.activePerson][l.question.id]?.state || 'open']}</small>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {panel === 'keys' && (
        <Modal theme="live-dialog" title="Управление" onClose={close}>
          <div className="flow">
            <p>Клавиши работают вне полей ввода. Пробел и Enter на выбранной кнопке нажимают её.</p>
            {[
              ['← / →', 'Перейти без отметки'],
              ['Enter / S', 'Раскрыт / пропустить'],
              ['Пробел', 'Пауза разговора'],
              ['1 … 6', 'Метки по порядку'],
              ['N / M', 'Заметки / метки'],
              ['H / Q', 'Подсказки / все вопросы'],
              ['F', 'Полный экран, если доступен'],
            ].map(([key, title]) => (
              <div className="split" key={key}>
                <kbd>{key}</kbd>
                {title}
              </div>
            ))}
            <Notice>
              {awake
                ? 'Браузер удерживает экран активным.'
                : 'Удержание экрана недоступно. Проверьте автоблокировку.'}{' '}
              Время сверяется с системными часами. После перезапуска проверьте отсчёт камеры A.
            </Notice>
          </div>
        </Modal>
      )}
      {panel === 'leave' && (
        <Modal theme="live-dialog" title="Вернуться к встрече?" onClose={close}>
          <div className="flow">
            <p>
              Таймеры останутся в текущем состоянии. Для перерыва остановите нужный отсчёт и камеры
              вручную. Интервью можно открыть снова.
            </p>
            <Group>
              <LinkButton to={'session/' + s.id}>К встрече</LinkButton>
              <Button variant="outline" onClick={close}>
                Остаться
              </Button>
            </Group>
          </div>
        </Modal>
      )}
      {panel === 'break' && (
        <Modal theme="live-dialog" title="Время перерыва" onClose={close}>
          <div className="flow">
            <p>
              Беседа на паузе. Спросите, хочется ли продолжить позже. Проверьте запись на камере
              отдельно. Если закончите сейчас, в архиве останутся все пропущенные вопросы.
            </p>
            <Group>
              <Button
                onClick={() => {
                  edit((d) => pauseTalk(d, true))
                  close()
                }}
              >
                Продолжить сейчас
              </Button>
              <Button variant="outline" onClick={() => setPanel('finish')}>
                Завершить встречу
              </Button>
            </Group>
          </div>
        </Modal>
      )}
      {panel === 'finish' && <End s={s} close={close} />}
    </main>
  )
}
export function Live({ id }: { id: string }) {
  const b = useBook(),
    s = b.sessions.find((x) => x.id === id)
  if (!s || s.status !== 'live' || !mayStart(s))
    return (
      <main className="wrap page-head flow">
        <h2>Интервью не активно</h2>
        {s && !mayStart(s) && (
          <Notice variant="danger">
            Остановите камеры. Проверьте согласия участников перед продолжением.
          </Notice>
        )}
        <LinkButton to={s ? 'session/' + id : 'shoot'}>К встрече</LinkButton>
      </main>
    )
  return <Stage s={s} />
}
