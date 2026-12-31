import { useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { rooms } from '../content/rooms'
import { Label, NextLink, Group, IconButton, Select } from './UI'
import { pad, route } from '../lib/format'
type Room = (typeof rooms)[number]
type Spot = { key: string; title: string; note: string; x: number; y: number; shape: ReactNode }
const m = (n: number) => String(n).replace('.', ',') + ' м'
function Body({ turn = 0, light = false }: { turn?: number; light?: boolean }) {
  return (
    <g transform={'rotate(' + turn + ')'}>
      <path
        d="M-39-8Q-38-31-13-31H13Q38-31 39-8V8H-39Z"
        fill={light ? '#dac9ae' : '#91634a'}
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        d="M-38-18q4-20 38-20t38 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M-9 12L0 25L9 12" fill="#ca9d75" stroke="currentColor" strokeWidth="1.5" />
      <circle r="19" fill="#bb865e" stroke="currentColor" strokeWidth="2" />
      <path d="M-17 9Q-14-2-4 3T17 6A18 18 0 1 0-17 9" fill="#493a31" />
    </g>
  )
}
function Cam({ angle }: { angle: number }) {
  return (
    <g transform={'rotate(' + angle + ')'} stroke="currentColor" strokeWidth="2">
      <path d="M-11-8v-20h22v20" fill="#c6bdab" />
      <path d="M-13-25h26M-12-19h24" strokeWidth="3" />
      <rect x="-25" y="-10" width="50" height="27" rx="4" fill="#494942" />
      <circle cx="15" cy="-2" r="3" fill="#ed9679" stroke="none" />
      <path d="M-18 10h28" stroke="#fff4dd" />
    </g>
  )
}
function LampShape({ angle }: { angle: number }) {
  return (
    <g transform={'rotate(' + angle + ')'} stroke="currentColor" strokeWidth="2">
      <path d="M-13-26h26L32 8h-64Z" fill="#dcc094" />
      <rect x="-36" y="6" width="72" height="9" rx="3" fill="#ffefc0" />
      <path d="M0-28v-11m-9 0h18" strokeWidth="4" />
    </g>
  )
}
function Drawing({
  room,
  active,
  onPick,
}: {
  room: Room
  active: string
  onPick: (id: string) => void
}) {
  const two = !!room.b,
    solo = room.id === 'solo',
    pair = room.id === 'pair',
    small = room.id === 'small',
    win = room.key === 'Окно'
  const ax = solo ? 350 : small ? 243 : 373,
    ay = small ? 365 : 425
  const hx = small ? 414 : 350,
    hy = small ? 172 : 159
  const ix = small ? 179 : 288,
    iy = small ? 310 : 403
  const angle = (x: number, y: number) => (Math.atan2(hx - x, y - hy) * 180) / Math.PI
  const spots: Spot[] = [
    {
      key: 'guest',
      x: pair ? 292 : hx,
      y: hy,
      title: solo ? 'Я' : pair ? 'Герой 1' : 'Герой',
      note: solo
        ? 'Отметьте положение стула. Смотрите чуть ниже объектива, читая, а затем прямо в линзу. Проверьте себя в движении.'
        : 'Разверните стул немного к ведущему. Расслабленные плечи, стопы на полу. Измерьте высоту глаз. ' +
          (pair ? 'У двух лиц одна дистанция до камеры A.' : ''),
      shape: <Body turn={solo ? 0 : small ? 44 : 12} />,
    },
    {
      key: 'a',
      x: ax,
      y: ay,
      title: 'A · ' + m(room.a),
      note:
        'Основная камера. Неподвижный ' +
        (pair ? 'общий план на двоих' : 'средний план') +
        ' на уровне глаз. Стартовая дистанция ' +
        m(room.a) +
        ' до лица. Оставьте место для движения рук и проверьте реальную резкость.',
      shape: <Cam angle={angle(ax, ay)} />,
    },
    {
      key: 'background',
      x: 350,
      y: 32,
      title: 'Фон · ' + m(room.back),
      note:
        'От стула до фона около ' +
        m(room.back) +
        '. Разделите силуэт и стену светом или тоном. Проверьте личные документы и отражения в зеркалах.',
      shape: <path d="M-128 8H128M-127 15H127" stroke="currentColor" strokeWidth="2" />,
    },
    {
      key: 'key',
      x: win ? 56 : 110,
      y: win ? 270 : 321,
      title: win ? 'Окно' : room.key,
      note:
        (win
          ? 'Окно слева даёт мягкий боковой свет. При прямом солнце сдвиньте стул или рассейте свет штатной шторой.'
          : room.id === 'night'
            ? 'Отразите свет подходящего прибора от нейтральной стены. Не накрывайте горячие лампы тканью.'
            : 'Поставьте источник чуть выше лица, примерно в 1–1,5 м, начните с 45° и смотрите по теням. Держите стойку вне прохода и кадра.') +
        ' Снимите светлую стену для проверки полос.',
      shape: win ? (
        <g fill="#e1c788" stroke="currentColor" strokeWidth="2">
          <rect x="-10" y="-74" width="20" height="148" />
          <path d="M-10-25H10M-10 25H10M0-74V74" />
        </g>
      ) : (
        <LampShape angle={-119} />
      ),
    },
    {
      key: 'host',
      x: solo ? 350 : ix,
      y: solo ? 357 : iy,
      title: solo ? 'Экран' : 'Ведущий',
      note: solo
        ? 'Только один вопрос на экране, верхний край под объективом. Не закрывайте себе объектив крышкой дисплея.'
        : 'Сядьте рядом с камерой A. Глаза на уровне глаз героя. Во время всего ответа смотрите на человека, не на экран. Не заслоняйте источник.',
      shape: solo ? (
        <g stroke="currentColor" strokeWidth="2" fill="#c0b59f">
          <rect x="-30" y="-12" width="60" height="26" rx="3" />
          <path d="M-34-12h68M-21-5h42m-42 6h42m-36 6h30" />
        </g>
      ) : (
        <Body turn={small ? 235 : 192} light />
      ),
    },
    {
      key: 'axis',
      x: small ? 295 : 310,
      y: small ? 245 : 272,
      title: solo ? 'Взгляд' : 'Ось 180°',
      note: solo
        ? 'Прямой взгляд в объектив здесь заменяет собеседника. Закройте отражение собственного лица, если оно отвлекает.'
        : 'Вообразите прямую от человека к ведущему. Камеры остаются с одной стороны этой прямой. Тогда при смене ракурса направление взгляда сохранится.',
      shape: <circle r="8" fill="#fbf4df" stroke="currentColor" strokeWidth="2" />,
    },
  ]
  if (pair)
    spots.push({
      key: 'guest2',
      x: 411,
      y: hy,
      title: 'Герой 2',
      note: 'Второй голос — на свой канал. Спросите, удобно ли говорить по очереди. Следите за реакцией слушающего, не выдавайте её за реакцию на другую реплику.',
      shape: <Body turn={22} light />,
    })
  if (two)
    spots.push({
      key: 'b',
      x: 548,
      y: 345,
      title: 'B · ' + m(room.b),
      note:
        'Дополнительный план примерно в ' +
        m(room.b) +
        '. Сдвиг относительно A около 35–40°. Снимите крупнее, не пересекая ось. ' +
        (pair
          ? 'Выберите одного говорящего на смысловой блок.'
          : 'Проверьте, что контур носа не закрывает дальний глаз.'),
      shape: <Cam angle={angle(548, 345)} />,
    })
  if (room.id === 'three') {
    spots.push({
      key: 'fill',
      x: 617,
      y: 218,
      title: 'Заполнение',
      note: 'Белый отражатель или более слабый мягкий свет с теневой стороны. Ослабьте его, если лицо становится плоским.',
      shape: <LampShape angle={104} />,
    })
    spots.push({
      key: 'rim',
      x: 545,
      y: 87,
      title: 'Контровой',
      note: 'Высоко за плечом, вне кадра. Подсветите край волос. Проверьте, что прибор не светит в объектив B.',
      shape: <LampShape angle={73} />,
    })
  }
  if (room.id === 'night')
    spots.push({
      key: 'practical',
      x: 550,
      y: 102,
      title: 'Лампа в кадре',
      note: 'Слабая лампа в глубине даёт тёплое пятно. Избегайте пересвета абажура и разноцветных теней на коже.',
      shape: (
        <g stroke="currentColor" strokeWidth="2">
          <circle r="28" fill="#e3c88a" />
          <circle r="12" fill="#fff4d7" />
        </g>
      ),
    })
  if (['one', 'soft', 'double', 'day'].includes(room.id))
    spots.push({
      key: 'fill',
      x: 617,
      y: 190,
      title: 'Отражатель',
      note: 'Светлая стена или белая поверхность возвращает часть света в тень. Сдвигайте ближе и дальше, пока лицо не сохранит объём.',
      shape: (
        <rect
          x="-5"
          y="-49"
          width="10"
          height="98"
          transform="rotate(18)"
          fill="#fffdf3"
          stroke="currentColor"
          strokeWidth="2"
        />
      ),
    })
  const focus = spots.find((a) => a.key === active) || spots[1]
  const textAt = (spot: Spot) =>
    spot.key === 'background'
      ? [0, -8]
      : spot.key === 'axis'
        ? [0, 34]
        : spot.key === 'host' && solo
          ? [105, 1]
          : spot.key === 'host'
            ? [-45, 49]
            : spot.key === 'a'
              ? [20, 50]
              : spot.key === 'key' && win
                ? [24, 103]
                : (spot.key === 'fill' && win) || (spot.key === 'fill' && room.id !== 'three')
                  ? [-22, 74]
                  : [0, 48]
  return (
    <div className="diagram-combo">
      <div className="blueprint">
        <svg viewBox="0 0 700 510" role="group" aria-label="Интерактивная схема сверху">
          <defs>
            <pattern id="grid" patternUnits="userSpaceOnUse" width="22" height="22">
              <path d="M22 0H0V22" stroke="#bdb19a" strokeOpacity=".31" fill="none" />
            </pattern>
            <marker
              id="look"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M0 0L10 5 0 10Z" fill="#9c4936" />
            </marker>
          </defs>
          <rect width="700" height="510" fill="#eee8d9" />
          <rect width="700" height="510" fill="url(#grid)" />
          <path
            d="M23 371V45H186M513 45H677V464H533M23 388V464H106"
            fill="none"
            stroke="#918674"
            strokeWidth="2"
          />
          <path
            d={win ? 'M59 188L439 78 448 218 59 349Z' : 'M87 287L398 91 433 188 130 347Z'}
            fill="#ebc46d"
            opacity=".29"
          />
          {room.id === 'three' && (
            <path
              d="M554 87L344 136 372 207Z M624 201L331 118 346 212 627 239Z"
              fill="#e9b05d"
              opacity=".25"
            />
          )}
          <path
            d={
              'M' +
              ax +
              ' ' +
              ay +
              'L' +
              (hx - (pair ? 143 : 91)) +
              ' ' +
              (hy - 43) +
              ' H' +
              (hx + (pair ? 143 : 91)) +
              ' Z'
            }
            stroke="#6b796e"
            strokeDasharray="5 6"
            strokeWidth="1.4"
            fill="#799385"
            fillOpacity=".13"
          />
          {two && (
            <g>
              <path
                d={'M548 345L' + (pair ? 390 : 322) + ' 100 L' + (pair ? 357 : 287) + ' 148Z'}
                fill="#8d685a"
                fillOpacity=".13"
                stroke="#94544b"
                strokeDasharray="5 6"
                strokeWidth="1.5"
              />
              <path d="M361 279 Q405 278 438 239" fill="none" stroke="#94544b" strokeWidth="1.6" />
              <text x="400" y="296" fill="#803626">
                ≈ 36°
              </text>
            </g>
          )}
          <line
            x1={hx}
            y1={hy - 50}
            x2={solo ? ax : ix}
            y2={solo ? ay : iy}
            stroke="#9c4936"
            strokeDasharray="5 5"
            strokeWidth="1.7"
            markerEnd="url(#look)"
          />
          {pair && (
            <>
              <line
                x1="292"
                y1="173"
                x2={ix}
                y2={iy - 36}
                stroke="#9c4936"
                strokeDasharray="4 4"
                markerEnd="url(#look)"
              />
              <line
                x1="411"
                y1="173"
                x2={ix + 10}
                y2={iy - 36}
                stroke="#9c4936"
                strokeDasharray="4 4"
                markerEnd="url(#look)"
              />
            </>
          )}
          <text x="142" y={win ? 216 : 243} fill="#775322">
            ≈ 45°
          </text>
          <text x="37" y="73" className="svg-note">
            ВИД СВЕРХУ
          </text>
          {spots.map((spot) => {
            const [x, y] = textAt(spot)
            return (
              <g
                transform={'translate(' + spot.x + ' ' + spot.y + ')'}
                key={spot.key}
                tabIndex={0}
                role="button"
                aria-label={spot.title}
                aria-pressed={focus.key === spot.key}
                onClick={() => onPick(spot.key)}
                onKeyDown={(e) => {
                  if (['Enter', ' '].includes(e.key)) {
                    e.preventDefault()
                    onPick(spot.key)
                  }
                }}
                className="room-spot"
              >
                <circle
                  r="41"
                  fill="transparent"
                  stroke={focus.key === spot.key ? '#a8442f' : 'transparent'}
                  strokeWidth="2.3"
                  strokeDasharray="6 4"
                />
                {spot.shape}
                <text x={x} y={y} textAnchor="middle">
                  {spot.title}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="spot-buttons">
        {spots.map((x) => (
          <button key={x.key} aria-pressed={focus.key === x.key} onClick={() => onPick(x.key)}>
            {x.title}
          </button>
        ))}
      </div>
      <div className="spot-info" aria-live="polite">
        <Label>{focus.title}</Label>
        <p>{focus.note}</p>
      </div>
    </div>
  )
}
function Figure({
  x,
  scale,
  flip = 1,
  alt = false,
  front = false,
}: {
  x: number
  scale: number
  flip?: number
  alt?: boolean
  front?: boolean
}) {
  return (
    <g transform={'translate(' + x + ' 61) scale(' + scale * flip + ' ' + scale + ')'}>
      <path
        d="M-77 146Q-75 87-56 79L-17 64L-18 37H16L21 64L57 80Q74 85 76 146"
        fill={alt ? '#765540' : '#4a554b'}
      />
      <path fill="#ba8867" d="M-14 40H15L18 66L0 84L-17 66Z" />
      <path fill="#d7a47f" d="M-33-10Q-31-42 1-42Q36-41 32 0L25 31Q19 50-2 51L-28 31Z" />
      <path
        d={
          front
            ? 'M0-41Q32-42 31 0L26 30Q16 49 1 50L-4 8L1-17Z'
            : 'M3-40Q36-41 32 4L24 36Q10 51-4 51L-13 9Z'
        }
        fill="#9c6c56"
        opacity=".53"
      />
      <path
        d="M-31-5Q-39-44-11-48Q23-56 36-32L33 13L23-15L7-27Q-22-12-26-21Z"
        fill={alt ? '#4b3224' : '#403a31'}
      />
      <g
        transform={front ? 'translate(0 0)' : 'translate(-7 0)'}
        fill="none"
        stroke="#4a3128"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="M-20 1h8M8 1h8M-5 3l-5 12 6 1M-10 26q6 4 15 0" />
      </g>
    </g>
  )
}
function Viewfinder({ room, close = false }: { room: Room; close?: boolean }) {
  const pair = room.id === 'pair',
    night = room.id === 'night',
    wide = room.id === 'small'
  return (
    <figure className="viewfinder">
      <svg
        viewBox="0 0 320 180"
        role="img"
        aria-label={close ? 'Пример крупного плана с B' : 'Пример композиции с A'}
      >
        <rect width="320" height="180" fill={night ? '#302b25' : '#968570'} />
        <rect
          width="65"
          height="180"
          fill={room.key === 'Окно' ? '#ead5aa' : night ? '#43332a' : '#ab9882'}
        />
        <path d="M6 0v180M27 0v180M49 0v180" stroke="#fffbeb" opacity=".16" strokeWidth="10" />
        <path
          d="M215 174V30H315V174M216 109H316"
          stroke="#514437"
          fill="#695a50"
          strokeWidth="5"
          opacity=".58"
        />
        {night && (
          <g>
            <rect x="72" y="85" width="3" height="66" fill="#5a462c" />
            <path d="M50 93L60 57H87L96 93Z" fill="#e2b569" />
          </g>
        )}
        {pair && !close ? (
          <>
            <Figure x={106} scale={0.84} flip={-1} alt />
            <Figure x={215} scale={0.84} />
          </>
        ) : (
          <Figure
            x={room.id === 'solo' ? 160 : close ? 188 : 181}
            scale={close ? 1.18 : wide ? 0.79 : 0.93}
            front={room.id === 'solo'}
          />
        )}
        <path
          d="M0 60H320 M106 0V180M213 0V180"
          stroke="#fff8e6"
          strokeDasharray="4 5"
          fill="none"
          opacity=".56"
        />
      </svg>
      <figcaption>
        {close
          ? 'B · Крупный'
          : pair
            ? 'A · Оба в кадре'
            : room.id === 'solo'
              ? 'A · В объектив'
              : 'A · Средний план'}
      </figcaption>
    </figure>
  )
}
export function Diagram({ id }: { id?: string }) {
  const room = rooms.find((r) => r.id === id) || rooms[0]
  const index = rooms.indexOf(room)
  const [spot, pick] = useState('a')
  function change(id: string) {
    pick('a')
    route('learn/diagrams/' + id)
  }
  return (
    <div className="flow">
      <div className="diagram-select">
        <Select
          label="Схема комнаты"
          value={room.id}
          onChange={change}
          options={rooms.map((r, i) => [r.id, pad(i + 1) + ' · ' + r.name])}
        />
        <Group>
          <IconButton label="Предыдущая схема" onClick={() => change(rooms[(index + 8) % 9].id)}>
            <ArrowLeft />
          </IconButton>
          <IconButton label="Следующая схема" onClick={() => change(rooms[(index + 1) % 9].id)}>
            <ArrowRight />
          </IconButton>
        </Group>
      </div>
      <div className="diagram-layout">
        <Drawing room={room} active={spot} onPick={pick} />
        <aside className="flow">
          <Label>Расстановка · {pad(index + 1)} / 09</Label>
          <h2>{room.name}</h2>
          <p>{room.desc}</p>
          <Viewfinder room={room} />
          {!!room.b && <Viewfinder room={room} close />}
          <p className="muted text-sm">
            Нажимайте на предметы или подписи под схемой. Расстояния и углы — ориентиры для первой пробы.
            Рисунок без строгого масштаба.
          </p>
          <NextLink to="shoot">Сохранить параметры в карточке встречи</NextLink>
        </aside>
      </div>
    </div>
  )
}
