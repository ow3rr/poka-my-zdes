import { openDB, type IDBPDatabase } from 'idb'
import { produce } from 'immer'
import { useSyncExternalStore } from 'react'
import { type Book, type Person, type Session, migrate } from './schema'
import { blankBook } from './model'
import { now } from './format'

export const dbName = 'poka-my-zdes:local-archive'
let db: IDBPDatabase | undefined
let book = blankBook()
let status = 'loading' as 'loading' | 'ready' | 'saving' | 'failed' | 'conflict' | 'locked'
let revision = 0
let persisted: Book | undefined
let saving = false
let channel: BroadcastChannel | undefined
const recovery = dbName + ':outbox'
const writer = crypto.randomUUID()
// A reload can interrupt IndexedDB between the version check and the write.
// Keep only pending changes in this tab, and never replay over another edit.
function checkpoint() {
  if (status !== 'saving' || revision === book.rev) return
  try {
    const { attachments, ...data } = book
    const delta = Object.fromEntries(
      Object.entries(attachments).filter(([id, value]) => persisted?.attachments[id] !== value),
    )
    const ids = Object.keys(attachments)
    const pending = { writer, base: revision, stamp: persisted?.modified || '', data, delta, ids }
    sessionStorage.setItem(recovery, JSON.stringify(pending))
  } catch {
    /* IndexedDB is still primary if session storage is disabled or full. */
  }
}
function clearCheckpoint() {
  try {
    sessionStorage.removeItem(recovery)
  } catch {
    /* No access to tab storage. */
  }
}
async function recover() {
  if (!db) return
  try {
    const serialized = sessionStorage.getItem(recovery)
    if (!serialized) return
    const draft = JSON.parse(serialized)
    const last = await db.get('books', 'revision')
    const sameBase = revision === draft.base && book.modified === draft.stamp
    const partial = revision > draft.base && last?.writer === draft.writer && last?.rev === revision
    if (draft.data.rev <= revision || (!sameBase && !partial)) {
      clearCheckpoint()
      return
    }
    const images = { ...book.attachments, ...draft.delta }
    const attachments = Object.fromEntries(draft.ids.map((k: string) => [k, images[k]]))
    book = migrate({ ...draft.data, attachments })
    status = 'saving'
    await flush()
  } catch {
    /* A corrupt tab buffer must never replace the validated database. */ clearCheckpoint()
  }
}
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((f) => f())
function subscribe(f: () => void) {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}
export const getBook = () => book
export const useBook = () => useSyncExternalStore(subscribe, getBook)
export const useSave = () => useSyncExternalStore(subscribe, () => status)
async function readDb() {
  if (!db) throw new Error()
  const tx = db.transaction(['books', 'images'], 'readonly')
  const data = await tx.objectStore('books').get('main')
  if (!data) return blankBook()
  const images = tx.objectStore('images')
  const keys = await images.getAllKeys()
  const values = await images.getAll()
  await tx.done
  return migrate({
    ...data,
    attachments: { ...data.attachments, ...Object.fromEntries(keys.map((k, i) => [k, values[i]])) },
  })
}
export async function boot() {
  try {
    db = await openDB(dbName, 2, {
      upgrade(database) {
        if (!database.objectStoreNames.contains('books')) database.createObjectStore('books')
        if (!database.objectStoreNames.contains('images')) database.createObjectStore('images')
      },
      blocking() {
        db?.close()
        status = 'conflict'
        notify()
      },
      terminated() {
        status = 'failed'
        notify()
      },
    })
    book = await readDb()
    persisted = book
    revision = book.rev
    status = 'ready'
    await recover()
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(dbName)
      channel.onmessage = async ({ data }) => {
        if (typeof data !== 'number' || data <= revision || status !== 'ready') return
        try {
          const incoming = await readDb()
          if (status === 'ready' && incoming.rev > revision) {
            book = incoming
            persisted = book
            revision = book.rev
            notify()
          }
        } catch {
          status = 'conflict'
          notify()
        }
      }
    }
  } catch {
    status = 'locked'
  }
  notify()
}
export async function flush() {
  if (saving || !db || status === 'conflict' || status === 'locked') return
  saving = true
  try {
    while (revision !== book.rev) {
      const snapshot = book
      const { attachments, ...data } = snapshot
      const tx = db.transaction(['books', 'images'], 'readwrite')
      const records = tx.objectStore('books')
      const head = await records.get('revision')
      const prev = head ?? (await records.get('main'))
      if ((prev?.rev || 0) !== revision) {
        status = 'conflict'
        return
      }
      const images = tx.objectStore('images')
      const before = persisted?.attachments ?? {}
      const writes: Promise<unknown>[] = [
        records.put(data, 'main'),
        records.put({ rev: data.rev, writer }, 'revision'),
      ]
      if (attachments !== before || prev?.attachments) {
        for (const [key, value] of Object.entries(attachments))
          if (value !== before[key] || prev?.attachments) writes.push(images.put(value, key))
        for (const key of Object.keys(before)) if (!attachments[key]) writes.push(images.delete(key))
      }
      await Promise.all([...writes, tx.done])
      revision = snapshot.rev
      persisted = snapshot
      channel?.postMessage(revision)
    }
    status = 'ready'
    clearCheckpoint()
  } catch {
    status = 'failed'
  } finally {
    saving = false
    notify()
  }
}
export function edit(fn: (draft: Book) => void) {
  if (status === 'loading' || status === 'locked') return
  book = produce(book, (draft) => {
    fn(draft)
    draft.rev++
    draft.modified = now()
  })
  if (status !== 'conflict') status = 'saving'
  notify()
  void flush()
}
export function patchSession(id: string, fn: (draft: Session, b: Book) => void) {
  edit((b) => {
    const s = b.sessions.find((x) => x.id === id)
    if (s) fn(s, b)
  })
}
export function patchPerson(id: string, fn: (draft: Person, b: Book) => void) {
  edit((b) => {
    const p = b.people.find((x) => x.id === id)
    if (p) fn(p, b)
  })
}
export async function replaceBook(incoming: Book, expected: number) {
  if (status !== 'ready' || expected !== revision)
    throw new Error('Записи изменились. Проверьте файл ещё раз.')
  const old = book
  book = { ...incoming, modified: now(), rev: revision + 1 }
  status = 'saving'
  notify()
  await flush()
  if ((status as string) !== 'ready') {
    book = old
    notify()
    throw new Error('Не удалось сохранить копию. Существующий архив не заменён.')
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', (event) => {
    checkpoint()
    if (status === 'saving' || status === 'failed' || status === 'conflict') {
      event.preventDefault()
      event.returnValue = true
    }
  })
  window.addEventListener('pagehide', () => {
    checkpoint()
    if (status === 'saving') void flush()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) checkpoint()
  })
}
