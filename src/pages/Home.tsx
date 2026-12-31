import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Plus,
  ChevronRight,
  ChevronLeft,
  Settings2,
  Play,
  Clock3,
  Check,
  CircleDashed,
  Archive,
  BookOpen,
  Clapperboard,
} from 'lucide-react'
import { useBook, edit } from '../lib/store'
import { byDate, participants, numbered } from '../lib/model'
import { frame, pretty, today, pad, uid } from '../lib/format'
import {
  Button,
  Field,
  IconButton,
  Label,
  LinkButton,
  Group,
  Modal,
  Notice,
  Segments,
  SubHead,
  NextLink,
  Progress,
} from '../components/UI'
import type { Book, Session } from '../lib/schema'

const photos = [
  ['cover', 'Старинный кинопроектор и семейные фотографии на деревянном столе'],
  ['run', 'Двое детей бегут к реке'],
  ['photo', 'Человек рассматривает старые фотографии'],
]
const ordinal = [
  'Первый',
  'Второй',
  'Третий',
  'Четвёртый',
  'Пятый',
  'Шестой',
  'Седьмой',
  'Восьмой',
  'Девятый',
  'Десятый',
  'Одиннадцатый',
  'Двенадцатый',
]
function Cover({ live, next }: { live?: Session; next?: Session }) {
  const [index, set] = useState(0)
  const touch = useRef<number | undefined>(undefined)
  function turn(step: number) {
    set((i) => (i + step + photos.length) % photos.length)
  }
  return (
    <section
      className="cover"
      aria-label="Обложка проекта"
      onTouchStart={(e) => {
        touch.current = e.touches[0].clientX
      }}
      onTouchEnd={(e) => {
        if (touch.current === undefined) return
        const dx = e.changedTouches[0].clientX - touch.current
        if (Math.abs(dx) > 70) turn(dx > 0 ? -1 : 1)
      }}
    >
      {photos.map(([id, alt], i) => (
        <img
          key={id}
          src={frame(id)}
          className={`cover-shot cover-shot--${id}${index === i ? ' visible-shot' : ''}`}
          aria-hidden={i !== index}
          alt={alt}
          fetchPriority={i === 0 ? 'high' : 'low'}
        />
      ))}
      <div className="shade" />
      <div className="frame-corners" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="wrap cover-copy">
        <div>
          <div className="eyebrow">
            <span className="red-dot" />
            Режиссёрская книга
          </div>
          <h1>
            Пока мы <em>здесь</em>
          </h1>
          <p>Документальный проект о людях, которых я люблю, и о времени, которое нас меняет</p>
          <Group>
            <LinkButton
              to={live ? 'live/' + live.id : next ? 'session/' + next.id : 'shoot/new'}
              variant="milk"
            >
              <Play fill="currentColor" />
              {live ? 'Вернуться к интервью' : 'Начать интервью'}
            </LinkButton>
            <a href="#learn" className="prepare-link">
              Подготовка
              <ArrowUpRight />
            </a>
          </Group>
        </div>
      </div>
      <div className="wrap cover-controls">
        <div className="frame-count">
          <span aria-live="polite">Кадр {pad(index + 1)}</span>
          <div className="frame-bars">
            {photos.map(([id], i) => (
              <button
                key={id}
                type="button"
                aria-label={'Кадр ' + (i + 1)}
                aria-pressed={i === index}
                onClick={() => set(i)}
              >
                <span />
              </button>
            ))}
          </div>
          <span>03</span>
        </div>
        <div>
          <IconButton label="Предыдущий кадр" onClick={() => turn(-1)}>
            <ArrowLeft />
          </IconButton>
          <IconButton label="Следующий кадр" onClick={() => turn(1)}>
            <ArrowRight />
          </IconButton>
        </div>
      </div>
    </section>
  )
}

function EditTimeline({ onClose }: { onClose: () => void }) {
  const b = useBook()
  const [cycles, set] = useState(b.cycles)
  const [interval, gap] = useState(b.interval)
  function shift(index: number, year: number) {
    const diff = year - cycles[index].year
    set(cycles.map((c, i) => (i >= index ? { ...c, year: c.year + diff } : c)))
  }
  function change(step: number) {
    gap(step)
    const active = cycles.findIndex((c) => c.id === b.current)
    set(
      cycles.map((c, i) =>
        i <= active ? c : { ...c, year: cycles[active].year + (i - active) * step },
      ),
    )
  }
  const valid = cycles.every(
    (c, i) =>
      Number.isInteger(c.year) &&
      c.year >= 1800 &&
      c.year <= 9999 &&
      (i === 0 || [3, 4, 5].includes(c.year - cycles[i - 1].year)),
  )
  return (
    <Modal title="Шкала времени" subtitle="План на годы" onClose={onClose}>
      <div className="flow">
        <p>
          Задайте промежуток для циклов после текущего. Можно менять и отдельные годы. Следующие
          сдвинутся на ту же величину, даты записей сохранятся.
        </p>
        <Segments
          label="Шаг в годах"
          options={[
            ['3', '3 года'],
            ['4', '4 года'],
            ['5', '5 лет'],
          ]}
          value={String(interval)}
          onChange={(v) => change(+v)}
        />
        {cycles.map((c, i) => (
          <div className="timeline-row" key={c.id}>
            <Field
              type="number"
              label={'Год · ' + pad(i + 1)}
              value={c.year || ''}
              onChange={(v) => shift(i, +v)}
            />
            <Field
              label={c.id === b.current ? 'Название текущего цикла' : 'Название цикла ' + (i + 1)}
              placeholder={'Цикл ' + pad(i + 1)}
              value={c.title}
              onChange={(v) => set(cycles.map((x) => (x.id === c.id ? { ...x, title: v } : x)))}
            />
          </div>
        ))}
        <Button
          variant="outline"
          onClick={() =>
            set([...cycles, { id: uid(), title: '', year: cycles.at(-1)!.year + interval }])
          }
        >
          <Plus />
          Добавить цикл
        </Button>
        {!valid && (
          <Notice variant="danger">
            Укажите четырёхзначные годы с интервалами от трёх до пяти лет.
          </Notice>
        )}
        <div className="dialog-actions">
          <Button
            disabled={!valid}
            onClick={() => {
              edit((d) => {
                d.cycles = cycles
                d.interval = interval
              })
              onClose()
            }}
          >
            Сохранить шкалу
          </Button>
          <Button variant="plain" onClick={onClose}>
            Отмена
          </Button>
        </div>
      </div>
    </Modal>
  )
}
function Timeline({ b }: { b: Book }) {
  const [show, set] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const list = ref.current,
      el = list?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    if (el && list) list.scrollLeft = el.offsetLeft - 30
  }, [b.current])
  function scroll(direction: number) {
    ref.current?.scrollBy({ left: direction * ref.current.clientWidth * 0.68, behavior: 'smooth' })
  }
  return (
    <section className="timeline">
      <SubHead title="Линия времени">
        <Group>
          <Button variant="plain small" onClick={() => set(true)}>
            <Settings2 />
            Настроить
          </Button>
          <IconButton label="Раньше" onClick={() => scroll(-1)}>
            <ChevronLeft />
          </IconButton>
          <IconButton label="Позже" onClick={() => scroll(1)}>
            <ChevronRight />
          </IconButton>
        </Group>
      </SubHead>
      <div className="era-list" ref={ref}>
        {b.cycles.map((c, i) => {
          const done = b.sessions.filter((s) => s.cycle === c.id && s.status === 'done').length
          return (
            <button
              type="button"
              key={c.id}
              aria-pressed={b.current === c.id}
              onClick={() =>
                edit((d) => {
                  d.current = c.id
                })
              }
            >
              <span>{c.year}</span>
              <i />
              <small>{c.title || 'Цикл ' + pad(i + 1)}</small>
              {!!done && <small>Записей · {done}</small>}
            </button>
          )
        })}
      </div>
      <p className="muted text-sm">
        Выберите год, чтобы сделать цикл текущим. Первый разговор можно записать и до начала года.
      </p>
      {show && <EditTimeline onClose={() => set(false)} />}
    </section>
  )
}
export function Home() {
  const b = useBook()
  const i = b.cycles.findIndex((c) => c.id === b.current),
    c = b.cycles[i]
  const current = b.sessions.filter((s) => s.cycle === c.id)
  const live = b.sessions.find((s) => s.status === 'live')
  const done = current.filter((s) => s.status === 'done')
  const upcoming = current.filter((s) => s.status === 'planned').sort(byDate)
  const next =
    live && live.cycle === c.id ? live : (upcoming.find((s) => s.date >= today()) ?? upcoming[0])
  const complete = done.length === current.length && !!done.length
  const self = b.people.find((p) => p.role === 'self')
  const hasSelf = done.some((s) => s.script.role === 'self')
  const milestones = b.people
    .filter((p) => p.next && !b.sessions.some((s) => s.date === p.next && s.people.includes(p.id)))
    .sort((a, b) => a.next.localeCompare(b.next))
  return (
    <>
      <Cover live={live} next={next} />
      <div className="wrap">
        <section className="cycle-dashboard">
          <div className="cycle-top">
            <div>
              <Label>Текущий цикл</Label>
              <h2>
                {c.title || (ordinal[i] ? ordinal[i] + ' цикл' : numbered(b, c.id))}{' '}
                <span className="cycle-year">{c.year}</span>
              </h2>
            </div>
            <LinkButton variant="outline" to="shoot/new">
              <Plus />
              Запланировать<span className="hide-xs"> съёмку</span>
            </LinkButton>
          </div>
          <div className="cycle-data">
            <div>
              <h3>
                <CircleDashed />
                Прогресс
              </h3>
              <p className="stat">
                {current.length ? (
                  <>
                    <strong>{done.length}</strong> из {current.length} интервью
                  </>
                ) : (
                  'Пока нет записей'
                )}
              </p>
              <Progress value={done.length} max={current.length} label="Интервью завершено" />
            </div>
            <div>
              <h3>
                <CalendarDays />
                Ближайшая съёмка
              </h3>
              {next ? (
                <>
                  <p className="stat">{participants(next)}</p>
                  <a
                    className="text-link"
                    href={next.status === 'live' ? '#live/' + next.id : '#session/' + next.id}
                  >
                    {next.status === 'live' ? 'Идёт интервью' : pretty(next.date) + ' ' + next.time}
                    <ArrowUpRight />
                  </a>
                </>
              ) : (
                <>
                  <p className="stat">{complete ? 'План выполнен' : 'Дата не выбрана'}</p>
                  <NextLink to="shoot/new">Выбрать дату</NextLink>
                </>
              )}
            </div>
            <div>
              <h3>
                <Clock3 />
                Следующий шаг
              </h3>
              <p className="stat">
                {next
                  ? next.status === 'live'
                    ? 'Продолжить разговор'
                    : 'Проверить готовность'
                  : !hasSelf
                    ? 'Начните с себя'
                    : !done.some((s) => s.script.role === 'closing')
                      ? 'Свериться с дневником'
                      : 'Посмотреть записи'}
              </p>
              <NextLink
                to={
                  next
                    ? next.status === 'live'
                      ? 'live/' + next.id
                      : 'session/' + next.id + '/checks'
                    : !hasSelf
                      ? 'shoot/new/' + (self?.id || 'self')
                      : !done.some((s) => s.script.role === 'closing')
                        ? 'post/final'
                        : 'archive/sessions'
                }
              >
                {next
                  ? 'Открыть встречу'
                  : !hasSelf
                    ? 'Первая запись'
                    : !done.some((s) => s.script.role === 'closing')
                      ? 'Собрать финал'
                      : 'В архив'}
              </NextLink>
            </div>
          </div>
          {milestones.length > 0 && (
            <div className="flow mt-6">
              {milestones.map((p) => (
                <a className="row-link" key={p.id} href={'#shoot/new/' + p.id}>
                  <span>Снова встретиться · {p.name}</span>
                  <span>{pretty(p.next)}</span>
                  <Plus />
                </a>
              ))}
            </div>
          )}
        </section>
        <section className="manifesto">
          <div>
            <Label>О проекте</Label>
            <blockquote>
              Однажды мы захотим услышать, <em>какими мы были сегодня</em>
            </blockquote>
            <p>
              Я хочу запомнить, как мы смеёмся, подбираем слова и молчим перед ответом. Раз в несколько
              лет я буду ставить камеру на прежнее место и задавать те же вопросы. Сначала отвечу сам. В
              конце вернусь к своей первой записи.
            </p>
            <NextLink to="learn/traditions">Пять традиций съёмки</NextLink>
          </div>
          <figure>
            <img
              src={frame('run')}
              loading="lazy"
              alt="Двое детей бегут через освещённое солнцем поле"
            />
            <figcaption>Минута обычной жизни</figcaption>
          </figure>
        </section>
        <Timeline b={b} />
        <section className="contents">
          <SubHead title="Режиссёрская книга" />
          {(
            [
              [BookOpen, 'Подготовка', 'От приглашения до проверки звука', 'learn'],
              [Clapperboard, 'Интервью', 'Сценарий, чек-листы и режим съёмки', 'shoot'],
              [Archive, 'Архив', 'Люди, записи и сравнение по годам', 'archive'],
              [Check, 'После съёмки', 'Дневник, монтаж и хранение', 'post'],
            ] as const
          ).map(([Icon, title, sub, id], i) => (
            <a href={'#' + id} key={id}>
              <span className="mono">{pad(i + 1)}</span>
              <Icon />
              <strong>{title}</strong>
              <span>{sub}</span>
              <ArrowRight />
            </a>
          ))}
        </section>
      </div>
    </>
  )
}
