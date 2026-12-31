import { useEffect, useRef, useState } from 'react'
import {
  FileArchive,
  ArrowRight,
  Download,
  FileCheck2,
  Upload,
  LockKeyhole,
  RefreshCcw,
  ShieldCheck,
} from 'lucide-react'
import { useBook, useSave, getBook, replaceBook } from '../lib/store'
import { acceptUpdate, installApp, usePwa } from '../lib/pwa'

import {
  Head,
  Tabs,
  LinkButton,
  NextLink,
  Button,
  Group,
  Label,
  Notice,
  SubHead,
  Check,
  Fold,
  Modal,
  External,
} from '../components/UI'
import { unpack, saveJson, differences } from '../lib/backup'
import { pretty, number } from '../lib/format'
import { type Book } from '../lib/schema'
function Summary({ b }: { b: Book }) {
  return (
    <div className="backup-summary">
      {[
        ['Участники', b.people.length],
        ['Встречи', b.sessions.length],
        ['Фото', Object.keys(b.attachments).length],
        ['Сценарии', b.scripts.length],
      ].map(([label, n]) => (
        <div key={label}>
          <strong>{n}</strong>
          <small>{label}</small>
        </div>
      ))}
    </div>
  )
}
function Backup() {
  const b = useBook(),
    status = useSave()
  const input = useRef<HTMLInputElement>(null)
  const [working, work] = useState(false),
    [error, msg] = useState(''),
    [ok, good] = useState('')
  const [review, show] = useState<{ data: Book; expected: number }>()
  const [accept, agree] = useState(false)
  const [saved, checked] = useState(false)
  const locked = b.sessions.some((s) => s.status === 'live')
  function clear() {
    msg('')
    good('')
    agree(false)
    checked(false)
  }
  async function backup(bundle = false) {
    clear()
    work(true)
    try {
      if (bundle) {
        const { saveBundle } = await import('../lib/bundle')
        await saveBundle(getBook())
      } else await saveJson(getBook())
      good(
        'Копия проверена перед скачиванием. Убедитесь, что файл сохранился. Для проверки с диска откройте его кнопкой ниже.',
      )
    } catch (e) {
      msg((e as Error).message || 'Проверьте место на устройстве.')
    } finally {
      work(false)
    }
  }
  async function verify(file: File) {
    clear()
    work(true)
    try {
      let data: Book
      if (file.name.toLowerCase().endsWith('.zip')) {
        const { readBundle } = await import('../lib/bundle')
        try {
          data = await readBundle(new Uint8Array(await file.arrayBuffer()))
        } catch {
          throw new Error(
            'ZIP повреждён или создан другой программой. Проверьте копию на исходном устройстве.',
          )
        }
      } else data = await unpack(await file.text())
      show({ data, expected: getBook().rev })
    } catch (e) {
      msg((e as Error).message || 'Не удалось прочитать файл.')
    } finally {
      work(false)
    }
  }
  async function apply() {
    if (!review || !accept || !saved || locked || working) return
    work(true)
    try {
      await replaceBook(review.data, review.expected)
      show(undefined)
      clear()
      good('Копия восстановлена. Проверьте имена, таймкоды и фото в разделе «Архив».')
    } catch (e) {
      msg((e as Error).message)
      show(undefined)
    } finally {
      work(false)
    }
  }
  return (
    <div className="aside-grid">
      <div className="flow">
        <SubHead title="Копия архива" />
        <p>
          Данные хранятся в этом браузере на этом устройстве. Синхронизации нет. Очистка данных сайта,
          приватный режим и нехватка места могут привести к потере записей.
        </p>
        <Summary b={b} />
        <small>
          Формат 2 · ревизия {b.rev} {b.modified ? ' · изменено ' + pretty(b.modified) : ''}
        </small>
        <Group>
          <Button onClick={() => backup()} disabled={working}>
            <Download />
            Сохранить копию JSON
          </Button>
          <Button variant="outline" disabled={working} onClick={() => backup(true)}>
            <FileArchive />
            ZIP с фото
          </Button>
          <Button variant="outline" disabled={working} onClick={() => input.current?.click()}>
            <Upload />
            Проверить и импортировать
          </Button>
          <input
            type="file"
            hidden
            ref={input}
            accept=".json,.zip,application/json,application/zip"
            aria-label="Выбрать копию JSON"
            onChange={(e) => {
              const f = e.currentTarget.files?.[0]
              e.currentTarget.value = ''
              if (f) void verify(f)
            }}
          />
        </Group>
        <p className="muted text-sm">
          JSON содержит фото внутри. В ZIP та же книга и папка с отдельными изображениями. Для
          восстановления выберите ZIP целиком, не распаковывая. Большие архивы удобнее проверять на
          ноутбуке со свободной памятью.
        </p>
        {working && <p role="status">Проверяю структуру, контрольную сумму и фотографии…</p>}
        {ok && (
          <Notice variant="good">
            {ok} <NextLink to="archive">В архив</NextLink>
          </Notice>
        )}
        {error && <Notice variant="danger">{error}</Notice>}
        <Notice>
          <LockKeyhole className="inline mr-2" /> В копии есть ответы, разрешения, дневники и все
          добавленные фото. JSON не зашифрован. Храните его на защищённом носителе. Видео, звук и файлы
          из текстовых ссылок переносите отдельно.
        </Notice>
        <div className="prose">
          <SubHead title="С ноутбука на телефон" />
          <ol>
            <li>
              Закончите ввод, дождитесь сохранения. Скачайте JSON на ноутбук. Выберите этот файл для
              проверки и закройте окно без восстановления.
            </li>
            <li>
              Передайте файл напрямую на своё устройство, например кабелем или AirDrop. Сохраните
              локально в «Файлах». Избегайте общих папок.
            </li>
            <li>
              Сначала откройте сайт на телефоне. Если планируете запускать с домашнего экрана, установите
              приложение и откройте именно его. Хранилища разных браузеров и режимов запуска могут
              различаться.
            </li>
            <li>
              В настройках нажмите «Проверить и импортировать». Проверьте состав, сохраните текущее
              состояние отдельно и подтвердите замену. В одной копии нет автоматического объединения
              изменений с другого устройства.
            </li>
            <li>
              Перезапустите приложение, откройте несколько встреч и фото. Перед переходом обратно
              перенесите свежую копию тем же способом. Держите один основной экземпляр.
            </li>
          </ol>
        </div>
        <Fold title="Копия не открывается">
          <p>
            Сохраните старые файлы. Убедитесь, что это исходный JSON или ZIP приложения, загрузка
            закончилась и версия приложения обновлена. Сравните размер с файлом на первом устройстве.
            Повторите перенос. При несовпадении суммы используйте более раннюю проверенную копию. До
            успешного открытия не очищайте браузер.
          </p>
        </Fold>
      </div>
      <aside className="flow">
        <StorageInfo />
        <NextLink to="post/storage">Как сохранить исходники на годы</NextLink>
        <NextLink to="settings/privacy">Кто может видеть данные</NextLink>
      </aside>
      {review && (
        <Modal
          wide
          title="Проверка копии"
          subtitle="До перезаписи"
          onClose={() => {
            if (!working) show(undefined)
          }}
        >
          <div className="flow">
            <Notice variant="good">
              <FileCheck2 className="inline mr-2" /> Контрольная сумма SHA-256, структура, ссылки и
              изображения проверены. Изменений пока нет.
            </Notice>
            <Summary b={review.data} />
            <p>
              В файле · {review.data.modified ? pretty(review.data.modified) : 'новый архив'} · ревизия{' '}
              {review.data.rev}. Сумма выявляет повреждение файла и не подтверждает авторство.
            </p>
            <div className="scroll-table">
              <table>
                <thead>
                  <tr>
                    <th>Данные</th>
                    <th>Здесь</th>
                    <th>В файле</th>
                    <th>Конфликты</th>
                    <th>Исчезнут</th>
                  </tr>
                </thead>
                <tbody>
                  {differences(b, review.data).map((row) => (
                    <tr key={row.title}>
                      <td>{row.title}</td>
                      <td>{row.local}</td>
                      <td>{row.incoming}</td>
                      <td>{row.conflicts}</td>
                      <td>{row.lost}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted text-sm">
              Конфликт означает, что одна запись имеет разные версии. В столбце «Исчезнут» указаны
              записи, отсутствующие в файле. Настройки, флажки, фото, разрешения и подборки также будут
              заменены полностью.
            </p>
            {locked ? (
              <Notice variant="danger">Закончите активное интервью, прежде чем заменять архив.</Notice>
            ) : (
              <>
                {review.data.sessions.some((s) => s.status === 'live') && (
                  <Notice>В копии есть открытая беседа. Проверьте счётчики после восстановления.</Notice>
                )}
                <Group>
                  <Button
                    variant="outline small"
                    disabled={working}
                    onClick={async () => {
                      work(true)
                      try {
                        await saveJson(b, 'before-restore')
                        checked(true)
                      } catch {
                        show(undefined)
                        msg('Не получилось сохранить текущую версию. Импорт отменён.')
                      } finally {
                        work(false)
                      }
                    }}
                  >
                    <Download />
                    Скачать текущий архив отдельно
                  </Button>
                </Group>
                <Check
                  label="У меня есть отдельная копия или здесь ещё нет нужных данных"
                  checked={saved}
                  onChange={checked}
                />
                <Check
                  label="Заменить местный архив данными из проверенного файла"
                  checked={accept}
                  onChange={agree}
                />
              </>
            )}
            <Group>
              <Button
                variant="danger"
                disabled={!accept || !saved || working || locked || status !== 'ready'}
                onClick={apply}
              >
                Восстановить с заменой
              </Button>
              <Button disabled={working} variant="plain" onClick={() => show(undefined)}>
                Закрыть без изменений
              </Button>
            </Group>
          </div>
        </Modal>
      )}
    </div>
  )
}
function StorageInfo() {
  const [storage, set] = useState<StorageEstimate>()
  const [result, respond] = useState('')
  const info = usePwa()
  useEffect(() => {
    navigator.storage
      ?.estimate?.()
      .then(set)
      .catch(() => {})
  }, [])
  return (
    <div className="sheet flow">
      <Label>На этом устройстве</Label>
      <p>
        {info.offline
          ? 'Сайт доступен офлайн.'
          : info.failed
            ? 'Офлайн-копия недоступна в этом режиме.'
            : 'Готовим офлайн-копию…'}
      </p>
      {storage?.usage !== undefined && (
        <p>Использовано около {number(storage.usage / 1e6)} МБ для всего адреса сайта.</p>
      )}
      {navigator.storage?.persist && (
        <Button
          variant="outline small"
          onClick={async () => {
            try {
              respond(
                (await navigator.storage.persist())
                  ? 'Браузер разрешил постоянное хранение. Очистка по-прежнему может удалить данные.'
                  : 'Браузер не предоставил постоянное хранение. Делайте копии регулярно.',
              )
            } catch {
              respond('Запрос недоступен. Сохраняйте копии на диске.')
            }
          }}
        >
          Запросить постоянное хранение
        </Button>
      )}
      {result && <small role="status">{result}</small>}
      <NextLink to="settings/install">Установка и обновления</NextLink>
    </div>
  )
}
function Privacy() {
  return (
    <div className="reading flow prose">
      <h2>Кто видит архив</h2>
      <p>
        Публичны код приложения, универсальные вопросы, учебные схемы и иллюстрации. Семь постановочных
        иллюстраций созданы с помощью ImageGen и не относятся к чьим-либо записям. Приложение не
        запрашивает доступ к камере, микрофону или адресной книге. Оно не отправляет записи на GitHub, в
        аналитику или сервисы ИИ.
      </p>
      <p>
        Встречи, разрешения и уменьшенные фото лежат в IndexedDB. Во время сохранения при перезагрузке
        временно используется sessionStorage этой вкладки. Защищайте учётную запись устройства,
        блокируйте экран и храните резервные файлы в зашифрованном месте. Обложка капсулы, тёмный экран и
        фильтры показа не шифруют содержимое.
      </p>
      <h3>Общий адрес GitHub Pages</h3>
      <p>
        База «poka-my-zdes:local-archive», кэш «poka-my-zdes::shell» и область service worker ограничены
        логикой приложения. Работник обслуживает только путь этой книги. У сайтов одного протокола, хоста
        и порта общая область хранения. Другие проекты на том же домене технически могут получить доступ
        к IndexedDB или удалить её, несмотря на разные пути. Для особо чувствительных интервью
        используйте отдельный доверенный адрес и отдельный профиль браузера.
      </p>
      <p>
        При открытии и обновлении GitHub обслуживает обычные запросы файлов сайта. Внешние ссылки
        открываются только по нажатию без передачи адреса этой страницы. Содержимое архива не помещается
        в адреса ссылок.
      </p>
      <h3>Разрешения и отзыв</h3>
      <p>
        Каждому участнику объясните, зачем нужна запись, кто увидит её и как передумать. Отметьте только
        согласованные варианты. Прежде чем включать материал в публичный монтаж, покажите точный отрывок
        и сохраните подтверждение в его карточке. Для пары важны решения обоих.
      </p>
      <p>
        Отзыв в профиле закрывает все связанные встречи для подборок. Отзыв в одной встрече действует
        только на неё. При отзыве отдельно пересмотрите диски, экспорт, готовые видео и ранее переданные
        копии. Закрытые ответы доступны в собственных записях, пока вы их не удалите.
      </p>
      <Group>
        <External url="https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy">
          MDN · общий источник
        </External>
        <External url="https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria">
          MDN · хранение данных
        </External>
      </Group>
      <LinkButton to="settings" variant="outline">
        К резервным копиям
        <ArrowRight />
      </LinkButton>
    </div>
  )
}
function Installation() {
  const pwa = usePwa(),
    b = useBook(),
    save = useSave(),
    busy = b.sessions.some((s) => s.status === 'live') || save !== 'ready'
  return (
    <div className="reading flow prose">
      <h2>С книгой без сети</h2>
      <Notice variant={pwa.offline ? 'good' : ''}>
        <ShieldCheck className="inline mr-2" />
        {pwa.offline
          ? 'Офлайн-копия установлена. Проверьте запуск без сети на нужном устройстве.'
          : pwa.failed
            ? 'Не удалось включить офлайн-режим. Откройте опубликованный адрес по HTTPS в обычном режиме браузера.'
            : 'Оставьте страницу открытой. Сохраняем оболочку и справочник в кэш.'}
      </Notice>
      {pwa.standalone && <p>Книга открыта как отдельное приложение.</p>}
      {pwa.prompt && (
        <Button onClick={() => void installApp()}>
          <Download />
          Установить приложение
        </Button>
      )}
      <p>
        Первый раз откройте сайт с интернетом. Дождитесь сообщения о готовности. Затем включите авиарежим
        и перезагрузите страницу. Библиотека, схемы, PDF и архив работают из локальной копии. Для
        перехода на сайты источников нужна сеть.
      </p>
      <h3>Телефон и планшет</h3>
      <p>
        На iPhone и iPad откройте ссылку в Safari. В меню «Поделиться» выберите «На экран Домой» и
        подтвердите добавление. На Android в меню поддерживаемого браузера выберите установку или
        добавление на главный экран. Если открывается отдельная пустая база, восстановите в ней JSON,
        сохранённый из исходного браузера.
      </p>
      <h3>Ноутбук</h3>
      <p>
        В Chrome или Edge проверьте значок установки в адресной строке или меню приложений. Если такой
        команды нет, используйте закладку и проверьте офлайн-режим. Не полагайтесь на приватное окно.
      </p>
      <h3>Обновление</h3>
      <p>
        Сохраните копию, подключитесь к сети, закройте все вкладки книги и снова откройте сайт. При
        первой загрузке новой версии она устанавливается в фоне и активируется после закрытия прежних
        вкладок. Записи в IndexedDB остаются на месте. Не очищайте данные сайта для обновления.
      </p>
      {pwa.update && (
        <Button disabled={busy} onClick={acceptUpdate}>
          <RefreshCcw />
          Обновить сейчас
        </Button>
      )}
      <NextLink to="settings">Как перенести записи</NextLink>
    </div>
  )
}
export function Settings({ tab }: { tab?: string }) {
  return (
    <div className="wrap page">
      <Head title="Настройки" over="На вашем устройстве" />
      <Tabs
        active={'settings' + (tab ? '/' + tab : '')}
        items={[
          ['settings', 'Копии и перенос'],
          ['settings/privacy', 'Приватность'],
          ['settings/install', 'Установка и обновления'],
        ]}
      />
      {tab === 'privacy' ? <Privacy /> : tab === 'install' ? <Installation /> : <Backup />}
    </div>
  )
}
