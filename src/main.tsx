import { Component, lazy, Suspense, useEffect, useState, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Shell, sections } from './components/Shell'
import { Button, Notice, Group } from './components/UI'
const Live = lazy(async () => ({ default: (await import('./pages/Live')).Live }))
const SessionPage = lazy(async () => ({ default: (await import('./pages/Session')).SessionPage }))
const Shoot = lazy(async () => ({ default: (await import('./pages/Shoot')).Shoot }))
const Archive = lazy(async () => ({ default: (await import('./pages/Archive')).Archive }))
const Settings = lazy(async () => ({ default: (await import('./pages/Settings')).Settings }))
import { register } from './lib/pwa'
const Learn = lazy(async () => ({ default: (await import('./pages/Learn')).Learn }))
const Post = lazy(async () => ({ default: (await import('./pages/Post')).Post }))
const Scripts = lazy(async () => ({ default: (await import('./pages/Scripts')).Scripts }))
import { Home } from './pages/Home'
import { boot, useSave, getBook } from './lib/store'
import { saveJson } from './lib/backup'
import './style.css'
import './home.css'

class Boundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false }
  static getDerivedStateFromError() {
    return { error: true }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <main className="wrap page-head flow">
        <h1>Не удалось открыть страницу</h1>
        <Notice variant="danger">
          Вернитесь на главную. Если сбой повторится, сохраните копию архива перед обновлением.
        </Notice>
        <Group>
          <Button
            onClick={() => {
              location.hash = 'home'
              location.reload()
            }}
          >
            На главную
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              saveJson(getBook()).catch(() =>
                alert('Не удалось создать копию. Сохраните данные браузера.'),
              )
            }
          >
            Сохранить копию
          </Button>
        </Group>
      </main>
    )
  }
}
function App() {
  const status = useSave()
  const [hash, setHash] = useState(location.hash)
  const parts = hash.slice(1).split('/')
  const [page] = parts
  const earlier = useRef('')
  const active =
    page === 'session' ? 'shoot' : sections.some((s) => s.id === page) ? page : page || 'home'
  useEffect(() => {
    const handle = () => setHash(location.hash)
    window.addEventListener('hashchange', handle)
    return () => window.removeEventListener('hashchange', handle)
  }, [])
  useEffect(() => {
    const sectionName =
      sections.find((s) => s.id === active)?.label ??
      (active === 'settings' ? 'Настройки' : active === 'live' ? 'Интервью' : 'Книга')
    document.title = (active === 'home' ? '' : sectionName + ' · ') + 'Пока мы здесь'
    const sameDrawing =
      earlier.current.startsWith('#learn/diagrams') && hash.startsWith('#learn/diagrams')
    earlier.current = hash
    if (sameDrawing) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    document.querySelector<HTMLElement>('#content')?.focus({ preventScroll: true })
  }, [hash, active])
  if (status === 'loading')
    return (
      <main className="wrap page-head">
        <h1>Пока мы здесь</h1>
        <p role="status">Открываем локальный архив…</p>
      </main>
    )
  if (status === 'locked')
    return (
      <main className="wrap page-head flow">
        <h1>Архив не открылся</h1>
        <Notice variant="danger">
          Приложение не заменяет прежние данные пустым архивом. Убедитесь, что браузер разрешает
          локальное хранилище, есть свободное место и другие вкладки приложения закрыты. Если версия
          старше данных, обновите сайт. Не очищайте данные сайта.
        </Notice>
        <Button onClick={() => location.reload()}>Повторить</Button>
      </main>
    )
  if (page === 'live')
    return (
      <Suspense
        fallback={
          <div className="live-loading" role="status">
            Открываем интервью…
          </div>
        }
      >
        <Live id={parts[1]} />
      </Suspense>
    )
  let content: ReactNode = <Home />
  if (page === 'post') content = <Post tab={parts[1]} />
  if (page === 'learn') content = <Learn parts={parts} />
  if (page === 'settings') content = <Settings tab={parts[1]} />
  if (page === 'archive') content = <Archive parts={parts} />
  if (page === 'shoot') content = <Shoot parts={parts} />
  if (page === 'session') content = <SessionPage parts={parts} />
  if (page === 'scripts') content = <Scripts parts={parts} />
  return (
    <Shell active={active}>
      <Suspense
        fallback={
          <div className="wrap page-head" role="status">
            Открываем раздел…
          </div>
        }
      >
        {content}
      </Suspense>
    </Shell>
  )
}
createRoot(document.getElementById('root')!).render(
  <Boundary>
    <App />
  </Boundary>,
)
register()
void boot()
