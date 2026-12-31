import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

test('navigation, narrow layout, all photos and local font files', async ({ page }) => {
  const failed: string[] = []
  page.on('response', (r) => {
    if (r.status() >= 400) failed.push(r.url().split('/').pop() || 'file')
  })
  const url = [
    'home',
    'learn',
    'learn/listen',
    'learn/gear',
    'learn/diagrams/small',
    'learn/diagrams/pair',
    'learn/diagrams/solo',
    'scripts',
    'scripts/library',
    'shoot',
    'shoot/new',
    'shoot/rehearsal',
    'archive',
    'archive/compare',
    'post',
    'post/final',
    'post/crop',
    'post/storage',
    'settings',
    'settings/privacy',
  ]
  for (const name of url) {
    await page.goto('#' + name)
    await expect(page.locator('main#content')).toBeVisible()
    await page.evaluate(async () => {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      )
      for (const image of document.images) {
        image.loading = 'eager'
        await image.decode()
      }
      await document.fonts.ready
    })
    const dims = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth])
    expect(dims[0], name).toBeLessThanOrEqual(dims[1] + 1)
    await expect(page.locator('main h1:visible')).toHaveCount(1)
  }
  await page.goto('#home')
  const menu = page.getByRole('button', { name: 'Меню', exact: true })
  if (await menu.isVisible()) {
    await menu.click()
    await page.getByRole('navigation', { name: 'Основные разделы' }).getByText('Подготовка').click()
    await expect(page.locator('.opening')).toBeVisible()
    if ((page.viewportSize()?.width || 0) < 600) {
      await page.getByRole('button', { name: 'Все вкладки раздела' }).click()
      await page.getByRole('dialog').getByText('Источники').click()
    } else await page.locator('nav.tabs').getByText('Источники').click()
  } else await page.getByRole('navigation', { name: 'Основные разделы' }).getByText('Подготовка').click()
  await expect(page).toHaveURL(/#learn/)
  expect(failed).toEqual([])
})

test('WCAG A and AA checks on introduction, study, archive and backup', async ({ page }, info) => {
  test.skip(
    !['chromium', 'narrow'].includes(info.project.name),
    'Accessibility scan on the two reference viewports',
  )
  for (const route of ['home', 'learn/diagrams/three', 'scripts/library', 'archive', 'settings']) {
    await page.goto('#' + route)
    await expect(page.locator('main#content')).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(violations.map((v) => [route, v.id, v.nodes[0]?.target])).toEqual([])
  }
})
