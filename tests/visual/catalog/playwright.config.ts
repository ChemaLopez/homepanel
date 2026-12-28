import { fileURLToPath } from 'node:url'
import { defineConfig } from '@playwright/test'

const root = fileURLToPath(new URL('../../../', import.meta.url))

export default defineConfig({
  testDir: '.',
  testMatch: '**/*.spec.ts',
  outputDir: './results',
  snapshotPathTemplate: '{testDir}/baselines/{arg}{ext}',
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env.CI,
  updateSnapshots: 'none',
  use: {
    baseURL: 'http://127.0.0.1:4192',
    browserName: 'chromium',
    headless: true,
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    timezoneId: 'UTC',
    locale: 'es-ES',
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    launchOptions: { args: ['--disable-lcd-text', '--font-render-hinting=none'] },
  },
  expect: { toHaveScreenshot: { animations: 'disabled', caret: 'hide', scale: 'css', threshold: 0, maxDiffPixels: 0 } },
  webServer: {
    command: 'npm run catalog:visual:serve',
    cwd: root,
    url: 'http://127.0.0.1:4192/catalogo/luz',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
