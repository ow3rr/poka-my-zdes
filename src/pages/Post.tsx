import { useRef, useState, type PointerEvent } from 'react'
import { ArrowRight, Download, ImagePlus, RotateCcw } from 'lucide-react'
import { useBook, edit } from '../lib/store'
import { frame, number, pad } from '../lib/format'
import { archiveSize, cropX, cropWidth } from '../lib/cut'
import { readPicture } from '../lib/backup'
import {
  Head,
  Tabs,
  LinkButton,
  NextLink,
  Button,
  IconButton,
  Notice,
  Group,
  Label,
  Check,
  SubHead,
  Field,
  Fold,
  CopyText,
} from '../components/UI'
import { Sources } from '../components/Sources'
import { Chapters } from './Learn'
import { Reaction, Selection } from '../components/Cut'
import { resolveSteps, stories, deliveries, preservation, directory } from '../content/post'
import './post.css'
const tabs: [string, string][] = [
  ['post', 'DaVinci Resolve'],
  ['post/final', 'Финал цикла'],
  ['post/select', 'Фрагменты'],
  ['post/crop', 'Кадр 9:16'],
  ['post/ideas', 'Идеи роликов'],
  ['post/storage', 'Хранение'],
]
function Resolve() {
  const b = useBook()
  const count = resolveSteps.filter((_, i) => b.settings['resolve' + i] === 'yes').length
  return (
    <>
      <div className="aside-grid">
        <div className="flow">
          <Label>Практикум · DaVinci Resolve</Label>
          <h2>Сначала услышать историю</h2>
          <p>
            Если открываете программу впервые, начните с одной камеры и одной минуты. Команды приведены
            для английского интерфейса. Названия и доступность кодеков зависят от версии Resolve,
            операционной системы и лицензии. Проверьте короткую пробу до длинного монтажа.
          </p>
          <div className="sheet flow">
            <h3>Простая версия за один проход</h3>
            <p>
              Создайте локальный проект с частотой камеры A. В Media Pool перетащите её проверенную
              копию. В Edit откройте клип, отметьте начало I и конец O, перенесите кусок на таймлайн.
              Оставьте вопрос и паузу после ответа.
            </p>
            <p>
              Подстройте громкость речи и добавьте короткий титр. Без эффектов и музыки. В Deliver
              выгрузите MP4 H.264 с AAC в папку просмотра. Посмотрите результат от начала до конца и
              сохраните проект.
            </p>
          </div>
          <SubHead title="Полный маршрут" over={'Изучено · ' + count + ' из ' + resolveSteps.length} />
          <div>
            {resolveSteps.map(([title, text, test], i) => (
              <Fold
                key={title}
                title={title}
                pre={pad(i + 1)}
                side={b.settings['resolve' + i] === 'yes' ? '✓' : undefined}
                initial={i === 0}
              >
                <div className="flow">
                  <p>{text}</p>
                  <Notice>{test}</Notice>
                  <Check
                    label="Этап изучен"
                    checked={b.settings['resolve' + i] === 'yes'}
                    onChange={(v) =>
                      edit((d) => {
                        d.settings['resolve' + i] = v ? 'yes' : ''
                      })
                    }
                  />
                </div>
              </Fold>
            ))}
          </div>
          <SubHead title="Три версии фильма" />
          <Chapters list={deliveries} open />
        </div>
        <aside className="flow">
          <figure className="post-still">
            <img src={frame('edit')} alt="Монтаж фильма на домашнем компьютере" />
            <figcaption>Работа над фильмом</figcaption>
          </figure>
          <h3>Перед показом</h3>
          <p>
            Проверьте условия доступа у всех героев, таймкоды закрытых фраз и случайные лица на
            фотографиях. Покажите черновик участникам. Программа не удаляет фрагменты из внешнего
            видеопроекта автоматически.
          </p>
          <NextLink to="post/select">Проверить отрывки</NextLink>
          <NextLink to="post/final">Собрать финал цикла</NextLink>
          <NextLink to="post/storage">Как сохранить исходники</NextLink>
        </aside>
      </div>
      <Sources ids={['training', 'edit', 'fairlight']} />
    </>
  )
}
function Crop() {
  const [pos, set] = useState(0.5),
    [face, show] = useState(true),
    [sub, words] = useState(true)
  const [image, change] = useState(''),
    [error, msg] = useState('')
  const upload = useRef<HTMLInputElement>(null)
  const dragging = useRef<{ id: number; offset: number } | undefined>(undefined)
  const x = cropX(pos)
  const src = image || frame('portrait')
  function drag(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const p = ((e.clientX - box.left) / box.width) * 100
    if (e.type === 'pointerdown') {
      e.currentTarget.setPointerCapture(e.pointerId)
      dragging.current = {
        id: e.pointerId,
        offset: p >= x && p <= x + cropWidth ? p - x : cropWidth / 2,
      }
    }
    if (dragging.current?.id !== e.pointerId) return
    set(Math.min(1, Math.max(0, (p - dragging.current.offset) / (100 - cropWidth))))
  }
  const guides = (
    <>
      {face && <i className="face-zone" />}
      {sub && <i className="text-zone" />}
    </>
  )
  return (
    <div className="flow">
      <Label>16:9 → 9:16</Label>
      <h2>Удержать лицо в кадре</h2>
      <p>
        Передвигайте рамку мышью, пальцем или ползунком. Загрузите пробный горизонтальный стоп-кадр. Он
        останется в памяти этой страницы и не попадёт в архив.
      </p>
      <div className="crop-layout">
        <div className="flow">
          <div
            className="landscape"
            onPointerDown={drag}
            onPointerMove={drag}
            onLostPointerCapture={() => (dragging.current = undefined)}
            data-testid="landscape"
          >
            <img src={src} alt="Исходник 16 на 9" draggable={false} />
            <div
              className="crop-frame"
              style={{ left: x + '%', width: cropWidth + '%' }}
              data-testid="crop-frame"
            >
              {guides}
              <span aria-hidden="true">↔</span>
            </div>
          </div>
          <div className="crop-slider">
            <Field
              label={'Положение по горизонтали · ' + Math.round(pos * 100) + '%'}
              type="range"
              min="0"
              max="1000"
              value={Math.round(pos * 1000)}
              onChange={(v) => set(+v / 1000)}
            />
            <IconButton label="Вернуть рамку в центр" onClick={() => set(0.5)}>
              <RotateCcw />
            </IconButton>
          </div>
          <Group>
            <Button variant="outline small" onClick={() => upload.current?.click()}>
              <ImagePlus />
              Свой стоп-кадр
            </Button>
            <input
              hidden
              type="file"
              ref={upload}
              aria-label="Выбрать стоп-кадр"
              accept="image/png,image/webp,image/jpeg"
              onChange={async (e) => {
                const f = e.currentTarget.files?.[0]
                e.currentTarget.value = ''
                if (!f) return
                msg('')
                try {
                  change(await readPicture(f))
                  set(0.5)
                } catch (e) {
                  msg((e as Error).message)
                }
              }}
            />
            {image && (
              <Button
                variant="plain small"
                onClick={() => {
                  change('')
                  set(0.5)
                }}
              >
                Вернуть пример
              </Button>
            )}
          </Group>
          {error && <Notice variant="danger">{error}</Notice>}
        </div>
        <div className="portrait-preview" data-testid="portrait-preview">
          <img
            src={src}
            alt="Предпросмотр 9 на 16"
            draggable={false}
            style={{ width: 10000 / cropWidth + '%', left: (-x * 100) / cropWidth + '%' }}
          />
          {guides}
          {sub && (
            <span className="sample-text">
              Какой момент ты
              <br />
              хочешь запомнить?
            </span>
          )}
        </div>
      </div>
      <Group>
        <Check label="Зона лица" checked={face} onChange={show} />
        <Check label="Зона субтитров" checked={sub} onChange={words} />
      </Group>
      <p className="muted text-sm">
        Вертикальный кадр занимает {number(cropWidth)}% ширины исходника. Для UHD это примерно 1215 ×
        2160 пикселей до масштабирования. Левый край на исходнике 3840 × 2160 —{' '}
        {Math.round((3840 * x) / 100)} пикс. Прочие пропорции снимка сначала приводятся к 16:9 с обрезкой
        по центру.
      </p>
      <div className="grid2">
        <div className="sheet flow">
          <h3>Обе камеры горизонтально</h3>
          <p>
            Лучше для общего архива и длинной беседы. На A снимите устойчиво и чуть шире, держите лицо
            внутри будущей полосы 9:16. Двух человек в одном узком кадре уместить трудно. Для каждого
            подготовьте отдельное кадрирование.
          </p>
        </div>
        <div className="sheet flow">
          <h3>Вторая камера вертикально</h3>
          <p>
            Даёт больше деталей для коротких фрагментов, если A уверенно пишет всё интервью. Зафиксируйте
            поворот, угол взгляда и резкость. Этот ракурс оставляет меньше свободы для горизонтальных
            склеек.
          </p>
        </div>
      </div>
      <p>
        В Resolve дублируйте таймлайн, задайте 1080 × 1920 и в Inspector подберите масштаб с заполнением
        высоты и сдвиг X. Для движущегося героя используйте плавные ключевые кадры. Оставьте запас справа
        под кнопки, сверху и снизу под интерфейс. Зоны здесь ориентировочные, проверьте реальный просмотр
        перед показом.
      </p>
    </div>
  )
}
const fields = [
  ['a', 'Камера A, Мбит/с', 100],
  ['b', 'Камера B, Мбит/с', 60],
  ['sound', 'Отдельный звук, Мбит/с', 2.304],
  ['minutes', 'Минут на одну запись', 60],
  ['people', 'Съёмок за цикл', 1],
  ['cycles', 'Число циклов', 1],
  ['copies', 'Всего копий с основной', 3],
] as const
function size(n: number) {
  return n >= 1000 ? number(n / 1000) + ' ТБ' : n < 1 ? number(n * 1000) + ' МБ' : number(n) + ' ГБ'
}
export function Calculator() {
  const b = useBook()
  const data = Object.fromEntries(
    fields.map(([key, , initial]) => [key, b.settings['calc-' + key] ?? String(initial)]),
  )
  const n = (key: string) => Number(data[key].replace(',', '.'))
  const valid = fields.every(
    ([key], i) =>
      data[key].trim() &&
      Number.isFinite(n(key)) &&
      n(key) < 1000000 &&
      n(key) >= (i === 1 || i === 2 ? 0 : i < 4 ? 0.01 : 1) &&
      (i < 4 || Number.isInteger(n(key))),
  )
  const sizes = archiveSize(
    [n('a'), n('b'), n('sound')],
    n('minutes'),
    n('people'),
    n('cycles'),
    n('copies'),
  )
  return (
    <section className="calculator flow">
      <SubHead title="Сколько места займёт архив" />
      <p>
        Начальные числа — пример расчёта. Введите битрейты из файлов тестовой записи. Для одной камеры
        укажите ноль у B. Если звук уже включён в битрейт файлов, поставьте ноль для отдельного звука.
      </p>
      <div className="aside-grid">
        <div className="fields">
          {fields.map(([key, label], i) => (
            <Field
              key={key}
              type="number"
              step={i >= 4 ? '1' : 'any'}
              label={label}
              min={i === 1 || i === 2 ? '0' : i >= 4 ? '1' : '0.01'}
              value={data[key]}
              onChange={(v) =>
                edit((d) => {
                  d.settings['calc-' + key] = v
                })
              }
              hint={
                key === 'people'
                  ? 'Для отдельных интервью — число участников. Совместную запись считайте один раз.'
                  : undefined
              }
            />
          ))}
        </div>
        <div className="storage-result" aria-live="polite">
          {valid ? (
            <>
              <Label>Одна запись</Label>
              <h3>{size(sizes.once)}</h3>
              <Label>Все оригиналы</Label>
              <h3 data-testid="originals">{size(sizes.originals)}</h3>
              <hr />
              <Label>С учётом всех копий</Label>
              <h2 data-testid="copies">{size(sizes.total)}</h2>
              <p>При запасе 20% · {size(sizes.total * 1.2)}</p>
            </>
          ) : (
            <p>
              Проверьте числа. Для количества съёмок, циклов и копий нужны положительные целые значения.
            </p>
          )}
        </div>
      </div>
      <small>
        Десятичные ГБ. Сумма Мбит/с × секунды ÷ 8000 × съёмки × циклы. Переменный битрейт, накладные
        расходы, монтажные файлы и мастер изменят итог. Запас указан отдельно.
      </small>
    </section>
  )
}
function Storage() {
  return (
    <>
      <Calculator />
      <SubHead title="Файлы на десятилетия" />
      <div className="aside-grid">
        <div className="flow">
          <h3>Структура папки встречи</h3>
          <pre className="directory">{directory}</pre>
          <CopyText value={directory} />
          <p>
            Для нового экспорта используйте дату, анонимный код участника, цикл, назначение и версию.
            Например, <code>YYYY-MM-DD_P01_C01_REVIEW_v02.mp4</code>. Сопоставление кодов, имён и условий
            доступа храните отдельно от копии для показа.
          </p>
          <Chapters list={preservation} open />
        </div>
        <aside className="sheet flow">
          <Label>После каждой встречи</Label>
          <h3>Проверьте до очистки карт</h3>
          <p>
            Должны читаться исходники обеих камер, звук, дневник, разрешения, настройки и фотографии. В
            JSON нет оригиналов видео. Нужны оба архива.
          </p>
          <LinkButton to="settings" variant="outline">
            <Download />
            Копия книги
          </LinkButton>
          <NextLink to="shoot">Чек-листы встречи</NextLink>
        </aside>
      </div>
      <Sources ids={['copies', 'oralArchive', 'preserve', 'integrity']} />
    </>
  )
}
export function Post({ tab }: { tab?: string }) {
  return (
    <div className="wrap page">
      <Head title="Монтаж" over="Режиссёрская книга　/　05">
        <LinkButton to="archive/sessions" variant="outline small">
          К записям <ArrowRight />
        </LinkButton>
      </Head>
      <Tabs items={tabs} active={'post' + (tab ? '/' + tab : '')} />
      {tab === 'final' ? (
        <Reaction />
      ) : tab === 'select' ? (
        <Selection />
      ) : tab === 'crop' ? (
        <Crop />
      ) : tab === 'ideas' ? (
        <div className="reading flow">
          <h2>Короткие истории</h2>
          <p>
            Одна мысль и одна законченная сцена на ролик. Начните с вопроса, оставьте собственную
            интонацию и время после ответа. Уточните у каждого участника границы именно этой публикации.
          </p>
          <Chapters list={stories} open />
          <Group>
            <NextLink to="post/select">Выбрать отрывки</NextLink>
            <NextLink to="post/crop">Примерить 9:16</NextLink>
          </Group>
        </div>
      ) : tab === 'storage' ? (
        <Storage />
      ) : (
        <Resolve />
      )}
    </div>
  )
}
