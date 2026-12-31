import { useState, useEffect, type ReactNode } from 'react'
import {
  Settings2,
  Menu,
  X,
  CircleAlert,
  ArrowUpRight,
  Aperture,
  BookOpen,
  Film,
  Home,
  Video,
  Archive,
  Check,
  Download,
  CloudOff,
} from 'lucide-react'
import { Button, IconButton, LinkButton, Notice, Group } from './UI'
import { flush, useBook, useSave } from '../lib/store'
import { saveJson } from '../lib/backup'

export const sections = [
  { id: 'home', label: 'Главная', icon: Home },
  { id: 'learn', label: 'Подготовка', icon: BookOpen },
  { id: 'scripts', label: 'Сценарии', icon: Aperture },
  { id: 'shoot', label: 'Съёмка', icon: Video },
  { id: 'archive', label: 'Архив', icon: Archive },
  { id: 'post', label: 'Монтаж', icon: Film },
]
export function Mark() {
  return (
    <svg viewBox="0 0 36 30" className="brand-icon" aria-hidden="true">
      <path
        d="M1 10V2h9m16 0h9v8m0 10v8h-9m-16 0H1v-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      />
      <circle cx="18" cy="15" r="6.3" fill="var(--oxide)" />
    </svg>
  )
}
function Brand() {
  return (
    <a href="#home" className="brand" aria-label="Пока мы здесь · Главная">
      <Mark />
      Пока мы здесь
    </a>
  )
}
export function StatusBanner() {
  const book = useBook(),
    save = useSave()
  const [failed, msg] = useState(false)
  if (save !== 'failed' && save !== 'conflict') return null
  return (
    <div className="emergency">
      <Notice variant="danger">
        <strong>
          {save === 'failed'
            ? 'Сохранение не удалось. Проверьте свободное место.'
            : 'В другой вкладке есть изменения. Автосохранение остановлено.'}
        </strong>{' '}
        Сохраните текущие правки отдельным файлом перед перезагрузкой.{' '}
        {failed && 'Не удалось создать файл.'}
        <Group>
          <Button variant="small" onClick={() => saveJson(book, 'rescue').catch(() => msg(true))}>
            <Download />
            Сохранить копию
          </Button>
          {save === 'failed' && (
            <Button variant="small outline" onClick={() => flush()}>
              Повторить запись
            </Button>
          )}
        </Group>
      </Notice>
    </div>
  )
}
function SaveSignal() {
  const save = useSave()
  const [online, set] = useState(navigator.onLine)
  useEffect(() => {
    function change() {
      set(navigator.onLine)
    }
    window.addEventListener('online', change)
    window.addEventListener('offline', change)
    return () => {
      window.removeEventListener('online', change)
      window.removeEventListener('offline', change)
    }
  }, [])
  return (
    <span className="saved">
      {!online ? (
        <>
          <CloudOff />
          Офлайн
        </>
      ) : save === 'ready' ? (
        <>
          <Check />
          На устройстве
        </>
      ) : save === 'saving' ? (
        'Сохранение…'
      ) : (
        <>
          <CircleAlert />
          Проверьте копию
        </>
      )}
    </span>
  )
}
export function Shell({ active, children }: { active: string; children: ReactNode }) {
  const [menu, set] = useState(false)
  const b = useBook()
  const live = b.sessions.find((s) => s.status === 'live')
  useEffect(() => {
    function hide() {
      set(false)
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') hide()
    }
    window.addEventListener('hashchange', hide)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('hashchange', hide)
      window.removeEventListener('keydown', key)
    }
  }, [])
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
      >
        К содержанию
      </a>
      <header className="top">
        <div className="wrap mast">
          <Brand />
          <nav className={'topnav ' + (menu ? 'expanded' : '')} aria-label="Основные разделы" id="nav">
            {sections.map(({ id, label, icon: Icon }) => (
              <a
                href={'#' + id}
                key={id}
                aria-current={active === id ? 'page' : undefined}
                onClick={() => set(false)}
              >
                <Icon />
                {label}
              </a>
            ))}
            <a className="mobile-only" href="#settings" onClick={() => set(false)}>
              <Settings2 />
              Настройки и копии
            </a>
          </nav>
          <div className="right-nav">
            <a
              className="iconbtn"
              href="#settings"
              title="Настройки и копии"
              aria-label="Настройки и копии"
              aria-current={active === 'settings' ? 'page' : undefined}
            >
              <Settings2 />
            </a>
            <IconButton
              className="menu-btn"
              label={menu ? 'Закрыть меню' : 'Меню'}
              aria-expanded={menu}
              aria-controls="nav"
              onClick={() => set((v) => !v)}
            >
              {menu ? <X /> : <Menu />}
            </IconButton>
          </div>
        </div>
      </header>
      {menu && <div className="backdrop" onClick={() => set(false)} />}
      <StatusBanner />
      {live && (
        <div className="live-banner">
          <a className="wrap" href={'#live/' + live.id}>
            <span className="red-dot" />
            Интервью открыто
            <span>
              Вернуться <ArrowUpRight />
            </span>
          </a>
        </div>
      )}
      <main id="content" tabIndex={-1}>
        {children}
      </main>
      <footer className="wrap footer">
        <div>
          <Brand />
          <p>
            Личный архив в этом браузере.
            <br />
            Сохраняйте копии отдельно.
          </p>
        </div>
        <div className="footlinks">
          <a href="#learn/sources">Источники</a>
          <a href="#settings/privacy">Приватность</a>
          <a href="#settings">Резервная копия</a>
          <a href="#settings/install">Установка</a>
        </div>
        <div className="foot-status">
          <SaveSignal />
          <LinkButton to="settings" variant="plain small">
            Настройки
            <ArrowUpRight />
          </LinkButton>
        </div>
      </footer>
    </>
  )
}
