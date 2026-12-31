import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { rooms } from '../src/content/rooms'
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })
async function ready(page: Page) {
  await page.goto('#settings/install')
  await expect(page.getByText(/Офлайн-копия установлена/)).toBeVisible({ timeout: 30000 })
  await page.evaluate(() => navigator.serviceWorker.ready)
}
test('installation, scoped worker, offline nested reload, offline PDF', async ({
  page,
  browserName,
  context,
  baseURL,
}) => {
  const messages: string[] = []
  page.on('console', (e) => {
    if (e.type() === 'error')
      messages.push(e.location().url.split('/').pop() + ' ' + e.text().slice(0, 120))
  })
  page.on('requestfailed', (r) => {
    if (r.url().includes('/poka-my-zdes/'))
      messages.push('Failed ' + r.url().split('/').pop() + ' ' + r.failure()?.errorText)
  })
  await ready(page)
  expect(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)).toBe(baseURL)
  const manifest = await page.evaluate(
    async () =>
      await (await fetch(document.querySelector<HTMLLinkElement>('link[rel=manifest]')!.href)).json(),
  )
  expect(manifest.start_url).toBe('./')
  expect(manifest.scope).toBe('./')
  await page.goto('#learn/diagrams/double')
  await expect(page.locator('.blueprint')).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.blueprint')).toBeVisible()
  await expect(page.locator('.viewfinder')).toHaveCount(2)
  await page.goto('#scripts')
  await expect(page.locator('.script-editor')).toBeVisible()
  await page.getByLabel('С кем разговор').selectOption('mom')
  await button(page, '120 мин').click()
  await expect(page.locator('.edit-line').filter({ hasText: 'мы бы подружились' })).toHaveCount(1)
  if (browserName === 'chromium') {
    const wait = page.waitForEvent('download', { timeout: 15000 })
    await button(page, 'Скачать PDF').click()
    const file = await wait,
      raw = await readFile(await file.path())
    expect(raw.subarray(0, 4).toString()).toBe('%PDF')
    expect(raw.length).toBeGreaterThan(20000)
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('.print-document')).toBeVisible()
    await expect(page.locator('.print-document')).toContainText(
      'Что из того, что есть в твоей жизни сегодня',
    )
    await expect(page.locator('header.top')).toBeHidden()
  }
  await context.setOffline(false)
  expect(messages).toEqual([])
})
test('library, favorites, own question, saved order and immutable last question', async ({
  page: p,
}) => {
  await p.goto('#scripts/library')
  await p.getByLabel('Найти вопрос').fill('через пять лет')
  await expect(p.locator('.question-row').first()).toBeVisible()
  await p.locator('.question-row').first().getByRole('button', { name: 'Избранное' }).click()
  await p.locator('.question-row').first().getByRole('button', { name: 'Приоритет' }).click()
  await p.getByLabel('Найти вопрос').clear()
  await p.getByLabel('Подборка').selectOption('fav')
  await expect(p.locator('.question-row')).toHaveCount(1)
  await button(p, 'Свой вопрос').click()
  await p.getByLabel('Формулировка', { exact: true }).fill('Пробный вопрос для проверки')
  await button(p, 'Сохранить вопрос').click()
  await p.getByLabel('Подборка').selectOption('own')
  await expect(p.locator('.question-row')).toHaveCount(1)
  await button(p, 'Добавить в сценарий').click()
  await button(p, 'Добавить').click()
  await p.getByRole('link', { name: 'Открыть', exact: true }).click()
  await expect(p.locator('.edit-line').filter({ hasText: 'Пробный вопрос для проверки' })).toHaveCount(1)
  const first = p.locator('.edit-line').first()
  const title = await first.locator('.line-text span').nth(1).innerText()
  await first.getByRole('button', { name: 'Переместить ниже' }).click()
  await expect(p.locator('.edit-line').nth(1)).toContainText(title.trim())
  await p.reload()
  await expect(p.locator('.edit-line').nth(1)).toContainText(title.trim())
  await expect(p.locator('.edit-line').last()).toContainText('сохранить навсегда?')
  await expect(
    p.locator('.edit-line').last().getByRole('button', { name: 'Исключить из сценария' }),
  ).toHaveCount(0)
})
test('selectable diagrams, framing controls and bitrate calculator', async ({ page: p }) => {
  await p.goto('#learn/diagrams')
  for (const room of rooms) {
    await p.getByLabel('Схема комнаты').selectOption(room.id)
    await expect(p.locator('.diagram-layout h2')).toHaveText(room.name)
    await expect(p.locator('.viewfinder')).toHaveCount(room.b ? 2 : 1)
    await p.locator('.blueprint [role=button]').first().press('Enter')
    await expect(p.locator('.spot-info')).toContainText(room.id === 'solo' ? 'стула' : 'стул')
    await expect(p.locator('.blueprint [role=button]').first()).toHaveAttribute('aria-pressed', 'true')
  }
  await p.goto('#post/crop')
  const rect = p.getByTestId('crop-frame')
  const before = await rect.boundingBox()
  await expect(rect).toBeVisible()
  const viewport = await p.getByTestId('landscape').boundingBox()
  expect(before!.width / viewport!.width).toBeCloseTo(0.3164, 3)
  await p.getByRole('slider').press('End')
  await expect.poll(async () => (await rect.boundingBox())!.x).toBeGreaterThan(before!.x)
  await p.getByTestId('landscape').click({ position: { x: 12, y: 12 } })
  await expect.poll(async () => (await rect.boundingBox())!.x).toBeLessThan(before!.x)
  await p.getByLabel('Зона субтитров').uncheck()
  await expect(p.locator('.sample-text')).toHaveCount(0)
  await p.goto('#post/storage')
  await p.getByLabel('Камера B, Мбит/с').fill('0')
  await p.getByLabel('Отдельный звук, Мбит/с').fill('0')
  await expect(p.getByTestId('originals')).toHaveText('45 ГБ')
  await expect(p.getByTestId('copies')).toHaveText('135 ГБ')
})
test('manual cycle change, edit and silent fifteen second clock', async ({ page: p }) => {
  await p.goto('#home')
  await button(p, 'Настроить').click()
  await button(p, '3 года').click()
  await button(p, 'Сохранить шкалу').click()
  await p.locator('.era-list button').nth(1).click()
  await expect(p.locator('.cycle-year')).toHaveText('2030')
  await p.reload()
  await expect(p.locator('.cycle-year')).toHaveText('2030')
  await p.goto('#learn/traditions')
  const timer = p.locator('.silent').last()
  await timer.getByRole('button', { name: 'Старт' }).click()
  await expect(timer.locator('[role=timer]')).not.toHaveText('00:15')
  await timer.getByRole('button', { name: 'Пауза' }).click()
  const left = await timer.locator('[role=timer]').innerText()
  await p.waitForTimeout(1200)
  await expect(timer.locator('[role=timer]')).toHaveText(left)
  await timer.getByRole('button', { name: 'Продолжить' }).click()
  await expect(timer.getByRole('status')).toContainText('Время вышло', { timeout: 18000 })
  await expect(p.locator('audio,video')).toHaveCount(0)
  await timer.getByRole('button', { name: 'Сбросить' }).click()
  await expect(timer.locator('[role=timer]')).toHaveText('00:15')
})

test('reorder by pointer and touch without moving either closing line', async ({ page }, info) => {
  test.skip(
    !['chromium', 'narrow'].includes(info.project.name),
    'Mouse and touch dispatch in reference Chromium sizes',
  )
  await page.goto('#scripts')
  const source = page.locator('.edit-line').nth(0)
  const target = page.locator('.edit-line').nth(1)
  const original = await source.locator('.line-text>span').nth(1).innerText()
  await source.scrollIntoViewIfNeeded()
  if (info.project.name === 'chromium') {
    await source.locator('.drag').dragTo(target)
  } else {
    const cdp = await page.context().newCDPSession(page)
    await page.evaluate(() => document.fonts.ready)
    await source.evaluate((el) => el.scrollIntoView({ block: 'start' }))
    const a = await source.locator('.drag').boundingBox(),
      b = await target.locator('.drag').boundingBox()
    const x = a!.x + 12,
      from = a!.y + 14,
      to = b!.y + 15
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: from }] })
    for (let i = 1; i <= 8; i++)
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: from + ((to - from) * i) / 8 }],
      })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await cdp.detach()
  }
  await expect(target.locator('.line-text>span').nth(1)).toContainText(original.trim())
  await expect(page.locator('.edit-line').last()).toContainText('сохранить навсегда?')
})
