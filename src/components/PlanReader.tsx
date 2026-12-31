import { useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useBook } from '../lib/store'
import { clips } from '../lib/cut'
import { pad } from '../lib/format'
import { Button, Group, Label, Notice } from './UI'

export function PlanReader() {
  const b = useBook()
  const [page, set] = useState(0)
  const pool = clips(b)
  const ready = b.plans.flatMap((row) => {
    const first = pool.find((c) => c.id === row.first && c.self)
    const story = pool.find((c) => c.id === row.story && !c.self)
    return first && story ? [{ row, first, story }] : []
  })
  const index = Math.max(0, Math.min(page, ready.length - 1))
  const current = ready[index]
  if (!current)
    return (
      <Notice>
        Здесь появятся сцены из «Монтаж → Финал цикла», у которых выбраны оба доступных фрагмента. Пока
        можно отвечать на вопросы без воспроизведения отрывков.
      </Notice>
    )
  const { row, first, story } = current
  return (
    <div className="flow plan-reader">
      <Label>
        Сцена {pad(index + 1)} из {pad(ready.length)}
      </Label>
      {row.note && <h3>{row.note}</h3>}
      <p>
        Посмотрите исходники на отдельном устройстве в наушниках. Камеры и таймеры продолжают работать,
        если вы их не остановили.
      </p>
      {[first, story].map((c, i) => (
        <div key={c.id} className="flow tight">
          <Label>
            {i + 1} · {i ? 'История близкого' : 'Первая запись'}
          </Label>
          <h4>
            {c.name} · {c.date}
          </h4>
          <p className="mono">{c.time || 'Сверьте с исходником'}</p>
          <p>{c.title}</p>
          {c.text && <blockquote className="serif">{c.text}</blockquote>}
        </div>
      ))}
      <div>
        <Label>3 · Моя реакция</Label>
        <p>{row.reaction || 'Что я сейчас слышу? В чём моё мнение осталось прежним?'}</p>
      </div>
      <div>
        <Label>4 · Действие</Label>
        <p>{row.action || 'Что я хочу сделать, если вообще хочется что-то менять?'}</p>
      </div>
      <Notice>Личная работа с материалом. Показ готовой сцены согласуйте отдельно.</Notice>
      <Group>
        <Button variant="outline small" disabled={!index} onClick={() => set(index - 1)}>
          <ArrowLeft />
          Назад
        </Button>
        <Button
          variant="outline small"
          disabled={index >= ready.length - 1}
          onClick={() => set(index + 1)}
        >
          Дальше
          <ArrowRight />
        </Button>
      </Group>
    </div>
  )
}
