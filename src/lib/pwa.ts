import { useSyncExternalStore } from 'react'
interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>
  userChoice: Promise<{ outcome: string }>
}
let install: InstallPrompt | undefined
let waiting: ServiceWorker | undefined
let applyAfterSave = false
let state = { offline: false, update: false, prompt: false, standalone: false, failed: false }
const listeners = new Set<() => void>()
function patch(next: Partial<typeof state>) {
  state = { ...state, ...next }
  listeners.forEach((f) => f())
}
function subscribe(f: () => void) {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}
export function usePwa() {
  return useSyncExternalStore(subscribe, () => state)
}
export async function installApp() {
  if (!install) return
  try {
    await install.prompt()
    await install.userChoice
  } finally {
    install = undefined
    patch({ prompt: false })
  }
}
export function acceptUpdate() {
  if (!waiting) return
  applyAfterSave = true
  waiting.postMessage('ACTIVATE')
}
function offer(reg: ServiceWorkerRegistration) {
  if (reg.waiting && navigator.serviceWorker.controller) {
    waiting = reg.waiting
    patch({ update: true })
  }
}
export function register() {
  patch({ standalone: matchMedia('(display-mode: standalone)').matches })
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    install = e as InstallPrompt
    patch({ prompt: true })
  })
  window.addEventListener('appinstalled', () => patch({ standalone: true, prompt: false }))
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
    patch({ failed: true })
    return
  }
  const base = new URL(import.meta.env.BASE_URL, location.origin)
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (applyAfterSave) location.reload()
  })
  navigator.serviceWorker
    .register(new URL('sw.js', base), { scope: base.pathname, updateViaCache: 'none' })
    .then((reg) => {
      offer(reg)
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed') offer(reg)
          else if (worker.state === 'redundant' && !reg.active) patch({ failed: true })
        })
      })
      void navigator.serviceWorker.ready.then((active) => {
        if (active.scope === base.href) patch({ offline: true })
      })
    })
    .catch(() => patch({ failed: true }))
}
