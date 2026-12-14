import { defineConfig, devices } from '@playwright/test';

/*
 * End-to-end tests (tests/e2e) through the built site (vite build + vite preview, as it is published), in Chrome only.
 * Only Chromium is installed (bunx playwright install chromium).
 *   - chromium and android: a learner's journeys (tests/e2e/scenarios), on a computer and on an Android phone
 *   - sweep: every page at phone width (tests/e2e/sweep), no script errors, leaked text or sideways scrolling
 *   bun run test:e2e                     the journeys, both
 *   bun run test:e2e --project=chromium  the computer only
 *   bun run test:e2e --ui                watch them run
 *   bun run test:sweep                   every page
 */
// a port of this run's own, chosen once here (the workers inherit it), and never a server already running: on the
// shared 4173 a second run's preview was reused, and the journeys quietly tested that run's build
process.env.E2E_PORT ||= String(20000 + (process.pid % 20000));
const PORT = Number(process.env.E2E_PORT);

export default defineConfig({
  // one file per feature, grouped by area (tests/e2e/scenarios/<area>/<feature>.e2e.ts); the helpers and fixtures
  // they share are in tests/e2e/helpers and tests/e2e/utils
  testDir: 'tests/e2e/scenarios',
  testMatch: '**/*.e2e.ts',
  outputDir: '.playwright/results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 1, // one retry everywhere: a busy computer can time out a reload; a real failure fails twice
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI
    ? [['list'], ['html', { outputFolder: '.playwright/report', open: 'never' }]]
    : [['list'], ['html', { outputFolder: '.playwright/report', open: 'never' }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    locale: 'en-US',
    timezoneId: 'UTC',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    // a test tagged @phone runs only on the phone, one tagged @computer only on the computer
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, grepInvert: /@phone/ },
    { name: 'android', use: { ...devices['Pixel 7'] }, grepInvert: /@computer/ },
    // not a journey: about 270 pages for each part, on a phone a little narrower than the Pixel 7
    {
      name: 'sweep',
      testDir: 'tests/e2e/sweep',
      testMatch: '**/*.sweep.ts',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
      timeout: 300_000,
    },
  ],
  webServer: {
    // E2E_PREBUILT: dist/ is already built (CI hands it over from the build job; tests/run.sh builds it first)
    command: `${process.env.E2E_PREBUILT ? '' : 'node_modules/.bin/vite build --logLevel error && '}node_modules/.bin/vite preview --port ${PORT} --strictPort --host 127.0.0.1 --bypass-lock`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
