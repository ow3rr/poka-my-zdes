import { useState } from 'react'
import { ArrowRight, Plus, Trash2, ArrowUpRight } from 'lucide-react'
import { useBook, edit } from '../lib/store'
import { newGear } from '../lib/model'
import type { Gear } from '../lib/schema'
import { frame, pad } from '../lib/format'
import {
  Area,
  Field,
  Fold,
  Label,
  Notice,
  Head,
  Tabs,
  LinkButton,
  NextLink,
  SubHead,
  Group,
  Button,
  IconButton,
  CopyText,
  Segments,
} from '../components/UI'
import { sources } from '../content/sources'
import { core } from '../content/core'
import { peers } from '../content/family'
import { traditions } from '../content/shoot'
import { phrases, lessons, cheat, soloSteps, soloVariants } from '../content/listening'
import { audioSteps, cameraTest, glossary, iphone, standard, kits } from '../content/camera'
import { Sources } from '../components/Sources'
import { Diagram } from '../components/Diagram'
import { PortraitFrame, SilentTimer } from '../components/Checklists'
import './learn.css'

const tabs: [string, string][] = [
  ['learn', 'Начало'],
  ['learn/listen', 'Беседа'],
  ['learn/traditions', 'Традиции'],
  ['learn/solo', 'Самозапись'],
  ['learn/gear', 'Камера и свет'],
  ['learn/diagrams', 'Схемы'],
  ['learn/audio', 'Звук'],
  ['learn/sources', 'Источники'],
]
export function Chapters({
  list,
  open = false,
}: {
  list: ReadonlyArray<readonly [string, string]>
  open?: boolean
}) {
  return (
    <div>
      {list.map(([title, text], i) => (
        <Fold key={title} pre={pad(i + 1)} title={title} initial={open && i === 0}>
          <p>{text}</p>
        </Fold>
      ))}
    </div>
  )
}
function Intro() {
  const links = [
    ['Пригласить без давления', 'Обсудить цель и договориться, кто увидит запись.', 'learn/listen'],
    [
      'Сначала записать себя',
      'Выбрать способ, сделать пробу, оставить первую запись отдельно.',
      'learn/solo',
    ],
    ['Выбрать вопросы', 'Собрать сценарий из общего ядра и личных тем.', 'scripts'],
    ['Найти место и свет', 'Развести камеры, проверить фон и выбрать крупность.', 'learn/diagrams'],
    ['Услышать оба голоса', 'Проверить петлички, шорохи и запас до перегрузки.', 'learn/audio'],
    ['Отрепетировать съёмку', 'Проверить комплект, запись, просмотр и резерв.', 'shoot/rehearsal'],
    ['Назначить встречу', 'Сохранить согласия, план, чек-листы и снимок сценария.', 'shoot/new'],
    ['После встречи', 'Заполнить дневник, собрать монтажный план, проверить копии.', 'post'],
  ]
  return (
    <>
      <section className="opening">
        <div>
          <Label>Перед первой встречей</Label>
          <h2>Сначала просто поговорите</h2>
          <p>
            Дайте человеку освоиться и показать, где ему удобно. Выключенная камера, несколько минут за
            чаем и право передумать помогут начать. Запись можно оставить на другой день.
          </p>
          <NextLink to="learn/listen">Взять текст приглашения</NextLink>
        </div>
        <img src={frame('listen')} alt="Собеседники улыбаются за чаем у окна" />
      </section>
      <div className="aside-grid">
        <div>
          <SubHead title="От приглашения до архива" />
          <div className="chapter-list">
            {links.map(([name, detail, path], i) => (
              <a href={'#' + path} key={path}>
                <span>{pad(i + 1)}</span>
                <div>
                  <h3>{name}</h3>
                  <p>{detail}</p>
                </div>
                <ArrowUpRight />
              </a>
            ))}
          </div>
        </div>
        <aside className="learn-aside flow">
          <Label>Три опоры</Label>
          <p className="serif">
            Спрашивайте по одному. Оставляйте место для тишины. Слушайте ответ до конца.
          </p>
          <hr />
          <NextLink to="learn/traditions">Пять традиций</NextLink>
          <NextLink to="learn/gear">Комплект и настройки</NextLink>
          <NextLink to="settings/install">Проверить офлайн-режим</NextLink>
        </aside>
      </div>
    </>
  )
}
function Listen() {
  return (
    <>
      <div className="aside-grid">
        <div>
          <SubHead title="С чего начать разговор" />
          <div className="flow">
            {phrases.map(([when, body], i) => (
              <section className="phrase" key={when}>
                <Label>
                  {pad(i + 1)}　/　{when}
                </Label>
                <blockquote>«{body}»</blockquote>
                <CopyText value={body} />
              </section>
            ))}
          </div>
          <SubHead title="Встреча за встречей" over="Практикум интервьюера" />
          {lessons.map(([title, lesson, person, bad, good], i) => (
            <Fold title={title} key={title} pre={pad(i + 1)} initial={i === 0}>
              <p>{lesson}</p>
              <div className="dialogue">
                <p>
                  <b>Собеседник</b>«{person}»
                </p>
                <p>
                  <b>Неудачно</b>«{bad}»
                </p>
                <p>
                  <b>Бережнее</b>«{good}»
                </p>
              </div>
            </Fold>
          ))}
        </div>
        <aside className="flow">
          <div className="sheet flow">
            <Label>Шпаргалка для пауз</Label>
            {cheat.map((t) => (
              <p className="serif" key={t}>
                {t}
              </p>
            ))}
            <CopyText value={cheat.join('\n')} />
          </div>
          <h3>Правило остановки</h3>
          <p>
            Отказ, знак рукой, слёзы, резкая замкнутость или просьба убрать фразу — повод выключить все
            устройства. Договоритесь, можно ли оставить уже записанное. Возвращайтесь к записи только
            после нового ясного согласия.
          </p>
          <h3>С детьми</h3>
          <p>
            Обсудите съёмку с родителем и отдельно с ребёнком. Проверьте согласие до игры и перед каждым
            новым действием. Пусть рядом будет взрослый, которому ребёнок доверяет. Не обсуждайте стыд,
            травмы, семейные тайны. Не просите выбирать, кого он любит больше. Никаких наград за
            откровенность.
          </p>
          <p>
            Меняйте формат каждые несколько минут. Вопрос, игра, вода, рисунок. Если ребёнок посмотрел на
            дверь или устал, предложите закончить. Чужой просмотр и публикацию решайте отдельно с обоими.
          </p>
          <NextLink to="scripts">Выбрать сценарий</NextLink>
        </aside>
      </div>
      <Sources ids={['oha', 'family', 'children', 'young', 'ethics']} />
    </>
  )
}
function Traditions() {
  return (
    <>
      <div className="aside-grid">
        <div className="reading">
          {traditions.map(([key, title, desc], i) => (
            <section className="tradition-chapter" key={key}>
              <SubHead title={title} over={'Традиция ' + pad(i + 1)} />
              <p>{desc}</p>
              {key === 'core' && (
                <>
                  <ol className="core-list">
                    {core.slice(0, 10).map((q, i) => (
                      <li key={q.id}>
                        <span>{pad(i + 1)}</span>
                        {q.text}
                      </li>
                    ))}
                  </ol>
                  <p>
                    Порядок в разговоре меняется, номера вопросов сохраняются. При чтении можно
                    согласовать род. В карточке ответа запишите точное звучание. С детьми пользуйтесь
                    пояснениями или пропустите вопрос.
                  </p>
                </>
              )}
              {key === 'minute' && (
                <>
                  <p>
                    Например, человек режет хлеб, встречает у двери или играет. Сначала спросите о съёмке
                    этого действия, затем выберите угол, в котором никто не вынужден повторять жесты. Не
                    заполняйте минуту разговорами. Послушайте шорох ткани, скрип двери и звук посуды.
                  </p>
                  <SilentTimer seconds={60} />
                </>
              )}
              {key === 'portrait' && (
                <>
                  <PortraitFrame />
                  <SilentTimer seconds={15} />
                  <p>
                    Поставьте отметку на полу и сохраните настройки в «Схеме кадра». Через годы соедините
                    портреты прямыми склейками по линии глаз без слов.
                  </p>
                </>
              )}
              {key === 'parent' && (
                <>
                  <blockquote>«{peers[0].text}»</blockquote>
                  <p>{peers[0].follow.join(' ')}</p>
                </>
              )}
              {key === 'final' && (
                <>
                  <blockquote>«{core[10].text}»</blockquote>
                  <p>
                    Оставьте несколько секунд до благодарности. Следующее действие — предложение снять
                    портрет. Если финал пропущен, поблагодарите так же тепло.
                  </p>
                </>
              )}
            </section>
          ))}
        </div>
        <aside className="sheet flow">
          <Label>Для сравнения</Label>
          <p>
            В каждой встрече откройте «Чек-листы». Отметьте готовность, отказ или перенос. Отказ не
            считается незавершённой задачей для следующего разговора.
          </p>
          <NextLink to="archive/compare">Сравнение по годам</NextLink>
          <NextLink to="post/ideas">Один вопрос через всю жизнь</NextLink>
        </aside>
      </div>
      <Sources ids={['oha', 'family', 'shoot']} />
    </>
  )
}
function Solo() {
  return (
    <>
      <div className="aside-grid">
        <div className="flow">
          <Label>Точка отсчёта</Label>
          <h2>Остаться наедине с камерой</h2>
          <p>
            Сегодняшняя версия вас не знает, что расскажут другие. Дайте ей отдельную запись, дату и
            файл. Не переснимайте ответы после бесед.
          </p>
          <div className="lesson-steps">
            {soloSteps.map((step, i) => (
              <div key={i}>
                <span>{pad(i + 1)}</span>
                <p>{step}</p>
              </div>
            ))}
          </div>
          <LinkButton to="shoot/new/self">
            Первая встреча <ArrowRight />
          </LinkButton>
          <SubHead title="Пять способов задать себе вопрос" />
          <Chapters list={soloVariants} />
        </div>
        <aside className="flow">
          <PortraitFrame />
          <Notice>
            Мой выбор для первого раза — ноутбук под объективом. Его экран свободен даже во время съёмки
            на телефон. Послание и финал лучше сказать прямо в камеру.
          </Notice>
          <NextLink to="learn/diagrams/solo">Схема самостоятельной записи</NextLink>
          <SubHead title="После последней беседы" />
          <p>
            Дайте себе время, откройте дневники, выберите по одной сцене и только потом посмотрите на
            себя в начале. Снимите новый ответ в отдельной встрече с ролью «Моя реакция».
          </p>
          <NextLink to="post/final">Собрать план реакции</NextLink>
        </aside>
      </div>
      <Sources ids={['oha', 'sound']} />
    </>
  )
}
function Equipment() {
  const b = useBook()
  function set(id: string, fields: Partial<Gear>) {
    edit((d) => {
      const g = d.gear.find((k) => k.id === id)
      if (g) Object.assign(g, fields)
    })
  }
  return (
    <div>
      <SubHead title="Мой комплект">
        <Button
          variant="outline small"
          onClick={() => edit((d) => d.gear.push(newGear('Новый предмет')))}
        >
          <Plus />
          Добавить
        </Button>
      </SubHead>
      <p className="muted mb-5">
        Заполните по фактической технике. Новая встреча получит собственную копию этих данных.
        Незаполненные характеристики остаются неизвестными.
      </p>
      {b.gear.map((item) => (
        <Fold
          key={item.id}
          title={item.title || 'Предмет'}
          side={item.test ? 'Есть результат' : 'Без теста'}
        >
          <div className="flow">
            <div className="fields">
              {(
                [
                  ['title', 'Название'],
                  ['model', 'Модель'],
                  ['lens', 'Объектив или подключение'],
                  ['details', 'Режимы и ограничения'],
                ] as const
              ).map(([field, label]) => (
                <Field
                  key={field}
                  label={label}
                  value={item[field]}
                  onChange={(v) => set(item.id, { [field]: v })}
                />
              ))}
            </div>
            <Area
              label="Результат теста"
              placeholder="Длительность, питание, нагрев, резкость, звук, файлы"
              value={item.test}
              onChange={(v) => set(item.id, { test: v })}
            />
            <IconButton
              label="Убрать из комплекта"
              onClick={() => {
                if (confirm('Убрать предмет из комплекта? Встречи не изменятся.'))
                  edit((d) => {
                    d.gear = d.gear.filter((k) => k.id !== item.id)
                  })
              }}
            >
              <Trash2 />
            </IconButton>
          </div>
        </Fold>
      ))}
      <div className="mt-7">
        <Notice>
          Проверьте выдвижение и замки секций, совместимость площадки, заявленную нагрузку с объективом и
          держателем. Стопорите наклон. Слегка потрогайте опору, проверьте люфт и дрожание на длинном
          фокусе. При сомнении оставьте технику на другой проверенной опоре.
        </Notice>
      </div>
    </div>
  )
}
function GearPage() {
  const [tab, set] = useState('kit')
  return (
    <>
      <div className="aside-grid">
        <div className="flow">
          <Segments
            value={tab}
            onChange={set}
            label="Техника"
            options={[
              ['kit', 'Мой комплект'],
              ['test', 'Тест камеры'],
              ['phone', 'iPhone'],
              ['frame', 'Портрет'],
              ['words', 'Словарь'],
            ]}
          />
          {tab === 'kit' ? (
            <>
              <Equipment />
              <SubHead title="Четыре варианта комплекта" />
              <Chapters list={kits} />
            </>
          ) : tab === 'test' ? (
            <>
              <h2>Выбор основной камеры</h2>
              <Chapters list={cameraTest} open />
            </>
          ) : tab === 'phone' ? (
            <>
              <h2>iPhone 17 Pro Max</h2>
              <Chapters list={iphone} open />
              <NextLink to="learn/audio">Проверить внешний звук</NextLink>
            </>
          ) : tab === 'frame' ? (
            <>
              <h2>Повторяемый портрет</h2>
              <Chapters list={standard} open />
              <PortraitFrame />
            </>
          ) : (
            <>
              <h2>Словарь камеры</h2>
              <Chapters list={glossary} open />
            </>
          )}
        </div>
        <aside className="flow">
          <img src={frame('camera')} alt="Камера на штативе и стул у окна" loading="lazy" />
          <div className="sheet flow">
            <Label>Стартовая проба · 50 Гц</Label>
            <h3>4K　25 кадр/с　1/50 с</h3>
            <p>
              Зафиксируйте баланс белого, снимите лицо и стену. Проверьте мерцание, яркость кожи и фокус
              в движении. Повторите пробу под реальным освещением.
            </p>
            <Group>
              <Button variant="outline small" onClick={() => set('test')}>
                Порядок теста
              </Button>
              <Button variant="outline small" onClick={() => set('phone')}>
                На iPhone
              </Button>
            </Group>
          </div>
          <NextLink to="learn/diagrams">Девять схем установки</NextLink>
          <NextLink to="shoot/rehearsal">Технический прогон</NextLink>
          <NextLink to="post/storage">Сколько нужно памяти</NextLink>
        </aside>
      </div>
      <Sources ids={['flicker', 'spec', 'video', 'apple', 'shutter', 'prores', 'axis', 'light']} />
    </>
  )
}
function Audio() {
  return (
    <>
      <div className="aside-grid">
        <div>
          <SubHead title="Слышать обоих" />
          <Chapters list={audioSteps} open />
        </div>
        <aside className="flow">
          <figure className="mic-scheme">
            <svg
              viewBox="0 0 360 295"
              role="img"
              aria-label="Петличка на груди в двадцати-тридцати сантиметрах от рта. Кабель закреплён с петлёй."
            >
              <rect width="360" height="295" fill="#ece6d8" />
              <path
                d="M75-10h132l-14 41-21 17v43l61 31c24 14 29 89 39 186H10l16-133q3-45 30-56l55-28V45L87 29Z"
                fill="#dfc5a5"
                stroke="#514539"
                strokeWidth="2"
              />
              <path
                d="M82 106l24-27 34 52 35-52 27 25 43 23Q266 138 273 300H6Q17 138 37 128Z"
                fill="#718075"
                stroke="#41423a"
                strokeWidth="2"
              />
              <path
                d="M84 105l20 60 35-33 42 32 19-60M140 132v166"
                fill="none"
                stroke="#303b34"
                strokeWidth="2"
              />
              <path
                d="M122 16q17 8 33-1"
                fill="none"
                stroke="#52372a"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M161 159v35q0 26-18 17t4-20q17-4 14 42v72"
                fill="none"
                stroke="#241f1d"
                strokeWidth="3"
              />
              <rect x="154" y="146" width="14" height="24" rx="6" fill="#211e1a" />
              <path d="M148 167h27" stroke="#211e1a" strokeWidth="6" />
              <path
                d="M212 16H240V144H185M174 160H237M176 210H236"
                stroke="#803626"
                strokeWidth="1.5"
                strokeDasharray="4,3"
                fill="none"
              />
              <g fontSize="13" fill="#632e24">
                <text x="250" y="78">
                  20–30 см
                </text>
                <text x="245" y="164">
                  Клипса
                </text>
                <text x="245" y="213">
                  Петля
                </text>
              </g>
            </svg>
            <figcaption>Пример крепления поверх рубашки</figcaption>
          </figure>
          <div className="sheet flow">
            <Label>Тест уровня</Label>
            <h3>−12…−6 dBFS</h3>
            <p>
              Пробный ориентир для пиков речи. Послушайте громкий смех, тихую фразу, разворот головы и 30
              секунд тишины. Красный индикатор хотя бы на одном устройстве требует повторной проверки.
            </p>
          </div>
          <NextLink to="shoot/rehearsal">Пройти пробный прогон</NextLink>
        </aside>
      </div>
      <Sources ids={['lav', 'voices', 'levels', 'sound']} />
    </>
  )
}
export function Learn({ parts }: { parts: string[] }) {
  const [, tab, id] = parts
  return (
    <div className="wrap page">
      <Head
        title={tab === 'diagrams' ? 'Схемы съёмки' : tab === 'sources' ? 'Источники' : 'Подготовка'}
        over="Режиссёрская книга　/　01"
      >
        <LinkButton variant="outline small" to="shoot/rehearsal" arrow>
          Пробный прогон
        </LinkButton>
      </Head>
      <Tabs items={tabs} active={'learn' + (tab ? '/' + tab : '')} />
      {tab === 'listen' ? (
        <Listen />
      ) : tab === 'traditions' ? (
        <Traditions />
      ) : tab === 'solo' ? (
        <Solo />
      ) : tab === 'gear' ? (
        <GearPage />
      ) : tab === 'diagrams' ? (
        <>
          <Diagram id={id} />
          <Sources ids={['light', 'axis', 'shoot']} />
        </>
      ) : tab === 'audio' ? (
        <Audio />
      ) : tab === 'sources' ? (
        <>
          <p className="lead">
            Материалы для самостоятельной проверки · {Object.keys(sources).length} ссылок
          </p>
          <p className="mt-4">
            Упражнения, сценарии, дистанции на схемах и стартовые настройки — авторские ориентиры.
            Названия меню и возможности зависят от версии программы, региона, модели и прошивки. Для
            открытия внешних материалов нужен интернет.
          </p>
          <Sources />
        </>
      ) : (
        <Intro />
      )}
    </div>
  )
}
