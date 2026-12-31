import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2, Check as Done } from 'lucide-react'
import {
  SubHead,
  Select,
  Segments,
  Button,
  IconButton,
  Notice,
  Area,
  Label,
  NextLink,
  LinkButton,
  Group,
  Empty,
  Field,
  type Opt,
} from './UI'
import { clips, type Clip } from '../lib/cut'
import { toggle } from '../lib/model'
import { edit, useBook } from '../lib/store'
import { pad, uid } from '../lib/format'
import { type PlanRow } from '../lib/schema'
import { drama, reactionSteps } from '../content/post'
import { Chapters } from '../pages/Learn'

function ClipView({ item }: { item?: Clip }) {
  if (!item)
    return <Notice>Фрагмент недоступен. Проверьте согласия, ограничения или выберите другой.</Notice>
  return (
    <div className="cut-preview">
      <Label>
        {item.type} · {item.date}
      </Label>
      <h4>
        {item.name}　<span className="mono">{item.time || 'Без таймкода'}</span>
      </h4>
      <p className="text-sm muted">{item.title}</p>
      {item.text && <blockquote>{item.text}</blockquote>}
      <Group>
        <span className={'badge ' + (item.public ? 'good' : '')}>
          {item.public ? 'Отрывок согласован' : item.family ? 'Для семейного просмотра' : 'Личный архив'}
        </span>
        <NextLink to={'session/' + item.sid + (item.type === 'Дневник' ? '/diary' : '/answers')}>
          К записи
        </NextLink>
      </Group>
    </div>
  )
}
function options(items: Clip[]): Opt[] {
  return [
    ['', 'Выберите фрагмент'],
    ...items.map(
      (t) =>
        [
          t.id,
          t.name +
            ' · ' +
            t.type +
            ' · ' +
            t.date +
            ' · ' +
            t.time +
            ' · ' +
            (t.text || t.title).slice(0, 68),
        ] as [string, string],
    ),
  ]
}
function Scene({ row, n, total, list }: { row: PlanRow; n: number; total: number; list: Clip[] }) {
  function set(fields: Partial<PlanRow>) {
    edit((d) => {
      const el = d.plans.find((p) => p.id === row.id)
      if (el) Object.assign(el, fields)
    })
  }
  function move(to: number) {
    edit((d) => {
      const [r] = d.plans.splice(n, 1)
      d.plans.splice(to, 0, r)
    })
  }
  const first = list.find((c) => c.id === row.first),
    story = list.find((c) => c.id === row.story)
  const unavailable = (!!row.story && !story) || (!!row.first && !first)
  return (
    <article className="scene-plan flow">
      <div className="split">
        <Label>Сцена {pad(n + 1)}</Label>
        <Group>
          <IconButton label="Сцену выше" disabled={n === 0} onClick={() => move(n - 1)}>
            <ArrowUp />
          </IconButton>
          <IconButton label="Сцену ниже" disabled={n === total - 1} onClick={() => move(n + 1)}>
            <ArrowDown />
          </IconButton>
          <IconButton
            label="Удалить сцену"
            onClick={() => {
              if (confirm('Убрать сцену из плана? Исходные записи останутся.'))
                edit((d) => {
                  d.plans = d.plans.filter((x) => x.id !== row.id)
                })
            }}
          >
            <Trash2 />
          </IconButton>
        </Group>
      </div>
      <Field label="Название или вопрос сцены" value={row.note} onChange={(note) => set({ note })} />
      <div className="grid2">
        <div className="flow tight">
          <Select
            label="1. Мой первоначальный ответ"
            options={options(list.filter((t) => t.self))}
            value={first ? row.first : ''}
            onChange={(first) => set({ first })}
          />
          {row.first && <ClipView item={first} />}
        </div>
        <div className="flow tight">
          <Select
            label="2. История близкого"
            options={options(list.filter((t) => !t.self))}
            value={story ? row.story : ''}
            onChange={(story) => set({ story })}
          />
          {row.story && <ClipView item={story} />}
        </div>
      </div>
      {unavailable ? (
        <Notice variant="danger">
          Один из источников закрыт. Сцена исключена из плана показа. Выберите новый источник и проверьте
          свои заметки.
        </Notice>
      ) : (
        <>
          <div className="grid2">
            <Area
              label="3. Моя реакция сегодня"
              placeholder="Что я слышу теперь? Мнение могло остаться прежним."
              value={row.reaction}
              onChange={(reaction) => set({ reaction })}
            />
            <Area
              label="4. Что я хочу сделать"
              placeholder="Можно оставить открытым"
              value={row.action}
              onChange={(action) => set({ action })}
            />
          </div>
          <small>
            {!first || !story
              ? 'Выберите оба источника.'
              : first.public && story.public
                ? 'Два отрывка согласованы. Проверьте права на остальной материал и согласуйте готовый монтаж.'
                : 'Только для личной работы. Публичный показ сцены закрыт.'}
          </small>
        </>
      )}
    </article>
  )
}
export function Reaction() {
  const b = useBook(),
    list = clips(b)
  function add(story?: Clip) {
    const first = story ? list.find((x) => x.self && x.qid === story.qid) : undefined
    edit((d) => {
      d.plans.push({
        id: uid(),
        first: first?.id || '',
        story: story?.id || '',
        reaction: '',
        action: '',
        note: '',
      })
    })
  }
  const diaries = list.filter((t) => t.type === 'Дневник' && !t.self)
  const self = b.people.find((p) => p.role === 'self')
  return (
    <div className="flow">
      <div className="aside-grid">
        <div className="flow">
          <Label>Финал цикла</Label>
          <h2>Разговор с собой прежним</h2>
          <p>
            Первые слова останутся в исходной записи. Снимите новый ответ отдельно. Можно не изменить
            мнение, оставить паузу или вопрос открытым.
          </p>
          <div className="lesson-steps">
            {reactionSteps.map((step, i) => (
              <div key={i}>
                <span>{pad(i + 1)}</span>
                <p>{step}</p>
              </div>
            ))}
          </div>
        </div>
        <aside className="flow">
          <Label>Варианты драматургии</Label>
          <Chapters list={drama} open />
          {self ? (
            <LinkButton to="shoot/new/role/closing/60" arrow>
              Записать реакцию
            </LinkButton>
          ) : (
            <LinkButton to="shoot/new/self" arrow>
              Первая самостоятельная запись
            </LinkButton>
          )}
          <NextLink to="archive/sessions">Открыть дневники встреч</NextLink>
        </aside>
      </div>
      <SubHead title="Монтажный план">
        <Button variant="outline" onClick={() => add()}>
          <Plus />
          Добавить сцену
        </Button>
      </SubHead>
      <Notice>
        Здесь личный план. Ссылки на отрывки проверяются по актуальным согласиям. В публичной подборке
        доступны лишь отдельно одобренные фрагменты. Ограничения в тексте или отзыв исключают запись из
        выбора.
      </Notice>
      {!!diaries.length && (
        <div className="sheet flow">
          <Label>Из дневников · {diaries.length}</Label>
          {diaries.map((item) => (
            <div key={item.id} className="split">
              <div>
                <strong>
                  {item.name} · {item.time}
                </strong>
                <p>{item.text}</p>
              </div>
              <Button
                variant="outline small"
                onClick={() => add(item)}
                disabled={b.plans.some((p) => p.story === item.id)}
              >
                <Plus />В план
              </Button>
            </div>
          ))}
          <small>
            Если в первой самостоятельной записи есть ответ на тот же вопрос, он подставится как вариант.
            Его можно заменить.
          </small>
        </div>
      )}
      {!b.plans.length && (
        <Empty
          title="С какой истории начать?"
          action={
            <Button onClick={() => add()}>
              <Plus />
              Первая сцена
            </Button>
          }
        >
          В дневнике встречи сохраните цитату или фрагмент и выберите связанный вопрос. Здесь можно
          сопоставить его с собственной записью вручную.
        </Empty>
      )}
      {b.plans.map((row, i) => (
        <Scene key={row.id} n={i} row={row} total={b.plans.length} list={list} />
      ))}
    </div>
  )
}
export function Selection() {
  const b = useBook(),
    all = clips(b)
  const [mode, set] = useState('public'),
    [q, search] = useState('')
  const source = all.filter(
    (t) => mode === 'private' || (mode === 'family' && t.family) || (mode === 'public' && t.public),
  )
  const possible = source.filter((t) =>
    (t.title + ' ' + t.text + ' ' + t.name + ' ' + t.type)
      .toLowerCase()
      .includes(q.trim().toLowerCase()),
  )
  const selected = b.cut.map((id) => source.find((t) => t.id === id)).filter((t): t is Clip => !!t)
  const change = (id: string) => edit((d) => toggle(d.cut, id))
  function move(item: Clip, target: Clip) {
    edit((d) => {
      const i = d.cut.indexOf(item.id),
        j = d.cut.indexOf(target.id)
      d.cut[i] = target.id
      d.cut[j] = item.id
    })
  }
  return (
    <div className="flow">
      <h2>Отбор фрагментов</h2>
      <Segments
        label="Для кого монтаж"
        value={mode}
        onChange={set}
        options={[
          ['public', 'Для публикации'],
          ['family', 'Для семьи'],
          ['private', 'Для себя'],
        ]}
      />
      <Notice>
        {mode === 'public'
          ? 'Нужны согласие на отрывки и отметка на каждом выбранном фрагменте. Само разрешение на полный выпуск этого не заменяет.'
          : mode === 'family'
            ? 'Только с разрешением всех участников на просмотр в семье.'
            : 'Для личного просмотра при действующем согласии на запись и хранение. Этот режим не разрешает показ.'}{' '}
        Запреты, отзывы и текстовые ограничения имеют приоритет.
      </Notice>
      <div className="aside-grid">
        <div className="flow">
          <Field
            type="search"
            label="Поиск по вопросам, меткам и участникам"
            value={q}
            onChange={search}
          />
          {!possible.length && (
            <Empty
              title="Подходящих фрагментов пока нет"
              action={
                <LinkButton to="archive/sessions" variant="outline">
                  К записям
                </LinkButton>
              }
            >
              Проверьте согласия и сохраните ответ с цитатой, метку или связанный отрывок в дневнике. Для
              открытого показа понадобится подтверждение точного фрагмента.
            </Empty>
          )}
          {possible.map((t) => (
            <div className="cut-entry" key={t.id}>
              <ClipView item={t} />
              <Button
                variant="outline small"
                aria-pressed={b.cut.includes(t.id)}
                onClick={() => change(t.id)}
              >
                {b.cut.includes(t.id) ? (
                  <>
                    <Done />
                    Убрать
                  </>
                ) : (
                  <>
                    <Plus />В подборку
                  </>
                )}
              </Button>
            </div>
          ))}
        </div>
        <aside className="sheet flow">
          <Label>Доступно в подборке · {selected.length}</Label>
          {!selected.length && (
            <p>
              Выберите материалы слева или выше. Порядок сохраняется для всех режимов, доступ проверяется
              при каждом открытии.
            </p>
          )}
          {selected.map((item, i) => (
            <div className="flow tight" key={item.id}>
              <ClipView item={item} />
              <Group>
                <IconButton
                  label="Фрагмент выше"
                  disabled={i === 0}
                  onClick={() => move(item, selected[i - 1])}
                >
                  <ArrowUp />
                </IconButton>
                <IconButton
                  label="Фрагмент ниже"
                  disabled={i === selected.length - 1}
                  onClick={() => move(item, selected[i + 1])}
                >
                  <ArrowDown />
                </IconButton>
                <IconButton label="Убрать фрагмент" onClick={() => change(item.id)}>
                  <Trash2 />
                </IconButton>
              </Group>
            </div>
          ))}
          <NextLink to="post/final">Собрать план реакции</NextLink>
        </aside>
      </div>
    </div>
  )
}
