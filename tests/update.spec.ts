import { test, expect } from '@playwright/test'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { once } from 'node:events'
import type { AddressInfo } from 'node:net'
import { blankBook } from '../src/lib/model'
import { dbName } from '../src/lib/store'

test('upgrading an offline version keeps records and unrelated caches on the origin', async ({
  browser,
  browserName,
}, info) => {
  test.skip(
    browserName !== 'chromium' || info.project.name !== 'chromium' || !!process.env.SITE_URL,
    'Local production worker update test',
  )
  let second = false
  const publicDir = path.resolve('dist')
  const types: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
    '.svg': 'image/svg+xml',
    '.webmanifest': 'application/manifest+json',
  }
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost')
      if (!url.pathname.startsWith('/poka-my-zdes/')) throw Error()
      const file = path.resolve(publicDir, url.pathname.slice('/poka-my-zdes/'.length) || 'index.html')
      if (!file.startsWith(publicDir + path.sep)) throw Error()
      const bytes = await readFile(file)
      res.setHeader('content-type', types[path.extname(file)] || 'text/plain')
      res.setHeader('cache-control', 'no-store')
      res.end(
        second && file.endsWith('sw.js')
          ? bytes.toString().replace(/const name\s*=\s*prefix\s*\+/, "const name = prefix + 'update-' +")
          : bytes,
      )
    } catch {
      res.writeHead(404)
      res.end()
    }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const context = await browser.newContext()
  try {
    const page = await context.newPage()
    const site = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/poka-my-zdes/'
    await page.goto(site + '#settings/install')
    await expect(page.getByText(/Офлайн-копия установлена/)).toBeVisible({ timeout: 20000 })
    await page.evaluate(async () => {
      await caches.open('another-site-test-cache')
    })
    await page.goto(site + '#shoot/new')
    await page.getByLabel('Имя или псевдоним').fill('Контроль обновления')
    await page.getByRole('button', { name: 'Создать встречу' }).click()
    await expect(page.locator('.consent')).toBeVisible()
    await expect(page.locator('.saved')).toContainText('На устройстве')
    await page.goto(site + '#settings/install')
    second = true
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready
      await registration.update()
    })
    await page.getByRole('button', { name: 'Обновить сейчас' }).click()
    await page.waitForFunction(async () => (await caches.keys()).some((k) => k.includes('update-')))
    await expect
      .poll(() =>
        page.evaluate(
          async () => (await caches.keys()).filter((k) => k.startsWith('poka-my-zdes::shell')).length,
        ),
      )
      .toBe(1)
    expect(await page.evaluate(async () => await caches.has('another-site-test-cache'))).toBe(true)
    await context.setOffline(true)
    await page.goto(site + '#archive')
    await page.reload()
    await expect(page.getByText('Контроль обновления', { exact: true })).toBeVisible()
  } finally {
    await context.close()
    server.closeAllConnections()
    server.close()
  }
})

test('v1 IndexedDB storage and checked archive migration remain usable', async ({
  page,
  browserName,
}, info) => {
  test.skip(
    browserName !== 'chromium' || info.project.name !== 'chromium' || !!process.env.SITE_URL,
    'Local version migration fixture',
  )
  const before: Record<string, unknown> = {
    ...blankBook(),
    schema: 1,
    settings: { rehearsal: 'Тест миграции' },
  }
  delete before.attachments
  delete before.cut
  delete before.plans
  delete before.rehearsal
  await page.goto('icons/mark.svg')
  await page.evaluate(
    ({ dbName, before }) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open(dbName, 1)
        request.onupgradeneeded = () => {
          request.result.createObjectStore('books')
        }
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const db = request.result,
            t = db.transaction('books', 'readwrite')
          t.objectStore('books').put(before, 'main')
          t.oncomplete = () => {
            db.close()
            resolve()
          }
        }
      }),
    { dbName, before },
  )
  await page.goto('#shoot/rehearsal')
  await expect(page.getByLabel('Выводы после прогона')).toHaveValue('Тест миграции')
  await page.getByLabel('Выводы после прогона').fill('Тест после обновления')
  await expect(page.locator('.saved')).toHaveText(/На устройстве/)
  await page.reload()
  await expect(page.getByLabel('Выводы после прогона')).toHaveValue('Тест после обновления')
})
