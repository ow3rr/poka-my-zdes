import { defineConfig } from '@playwright/test'
const url = process.env.SITE_URL || 'http://127.0.0.1:4173/poka-my-zdes/'
export default defineConfig({
  fullyParallel: true,
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: process.env.CI ? 2 : 3,
  timeout: 60000,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  expect: { timeout: 8500 },
  use: {
    actionTimeout: 8500,
    baseURL: url,
    locale: 'ru-RU',
    timezoneId: 'Europe/Moscow',
    reducedMotion: 'reduce',
    acceptDownloads: true,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', viewport: { width: 1440, height: 940 } } },
    {
      name: 'webkit',
      use: {
        browserName: 'webkit',
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    { name: 'firefox', use: { browserName: 'firefox', viewport: { width: 1280, height: 800 } } },
    {
      name: 'tablet',
      use: {
        browserName: 'webkit',
        viewport: { width: 820, height: 1180 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'narrow',
      use: {
        browserName: 'chromium',
        viewport: { width: 320, height: 680 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: process.env.SITE_URL
    ? undefined
    : { command: 'npm run preview -- --strictPort', url, reuseExistingServer: !process.env.CI },
})
