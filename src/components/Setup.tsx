import { useState } from 'react'
import { ArrowUpRight, Copy } from 'lucide-react'
import { patchSession, useBook } from '../lib/store'
import { rooms, setupFields } from '../content/rooms'
import { byDate } from '../lib/model'
import { pretty } from '../lib/format'
import { Area, Field, Fold, Label, Photo, Group, Button, Select, SubHead, NextLink, Notice } from './UI'
import type { Session } from '../lib/schema'
export function Setup({ s }: { s: Session }) {
  const b = useBook()
  const prev = b.sessions
    .filter(
      (t) =>
        t.id !== s.id &&
        t.status === 'done' &&
        t.people.some((k) => s.people.includes(k)) &&
        byDate(t, s) < 0,
    )
    .sort(byDate)
    .at(-1)
  function patch(key: string, value: string) {
    patchSession(s.id, (d) => {
      d.setup[key] = value
    })
  }
  const [copied, set] = useState(false)
  return (
    <div className="aside-grid">
      <div className="flow">
        <SubHead title="Паспорт кадра" />
        {prev && (
          <div className="sheet flow">
            <Label>Прошлая съёмка · {pretty(prev.date)}</Label>
            {prev.images.frame && (
              <img src={b.attachments[prev.images.frame]} alt="Стоп-кадр прошлой съёмки" />
            )}
            <Group>
              <Button
                variant="outline small"
                onClick={() => {
                  if (
                    !Object.values(s.setup).some(Boolean) ||
                    confirm('Заменить параметры кадра предыдущими значениями? Фотографии сохранятся.')
                  ) {
                    patchSession(s.id, (d) => {
                      d.setup = { ...prev.setup }
                    })
                    set(true)
                  }
                }}
              >
                <Copy />
                {copied ? 'Скопировано' : 'Повторить параметры'}
              </Button>
              <a className="text-link" href={'#session/' + prev.id + '/setup'}>
                Прошлая схема
                <ArrowUpRight />
              </a>
            </Group>
            {prev.shots.repeat && <Notice>Бытовая сцена · {prev.shots.repeat}</Notice>}
          </div>
        )}
        <Select
          label="Выбранная схема"
          value={s.setup.roomId || ''}
          options={[['', 'Свой вариант'], ...rooms.map((r) => [r.id, r.name] as [string, string])]}
          onChange={(v) => patch('roomId', v)}
        />
        <NextLink to={'learn/diagrams/' + (s.setup.roomId || 'day')}>Открыть схемы</NextLink>
        <div className="fields">
          {setupFields.map(([key, title]) => (
            <Area
              key={key}
              value={s.setup[key]}
              label={title}
              rows={3}
              onChange={(v) => patch(key, v)}
            />
          ))}
        </div>
        <Fold title="Техника на этой встрече">
          <p className="muted text-sm">
            Снимок комплекта на момент создания встречи. Изменения здесь относятся только к этой записи.
          </p>
          {s.gear.map((item, i) => (
            <div className="flow my-6" key={item.id}>
              <h4>{item.title}</h4>
              <div className="fields">
                {(
                  [
                    ['model', 'Модель'],
                    ['lens', 'Оптика или подключение'],
                    ['details', 'Характеристики'],
                    ['test', 'Тест на месте'],
                  ] as const
                ).map(([k, label]) => (
                  <Field
                    key={k}
                    label={label}
                    value={item[k]}
                    onChange={(v) =>
                      patchSession(s.id, (d) => {
                        d.gear[i][k] = v
                      })
                    }
                  />
                ))}
              </div>
            </div>
          ))}
          <Button
            variant="outline"
            onClick={() => {
              if (confirm('Заменить список техники этой встречи на текущий из подготовки?'))
                patchSession(s.id, (d) => {
                  d.gear = structuredClone(b.gear)
                })
            }}
          >
            Взять текущий комплект
          </Button>
        </Fold>
      </div>
      <aside className="sheet flow">
        <Label>Визуальная память</Label>
        {(
          [
            ['frame', 'Стоп-кадр портрета'],
            ['lights', 'Фото расстановки света'],
            ['plan', 'План комнаты'],
          ] as const
        ).map(([key, title]) => (
          <Photo
            key={key}
            label={title}
            image={s.images[key]}
            onChange={(d, img) => {
              d.sessions.find((t) => t.id === s.id)!.images[key] = img
            }}
          />
        ))}
        <small>
          Локальные копии JPEG до 1440 пикселей по длинной стороне. Оригиналы храните отдельно. Видео в
          приложение не загружается.
        </small>
        <NextLink to="learn/gear">Техника и настройки</NextLink>
      </aside>
    </div>
  )
}
