import { defineConfig, devices } from '@playwright/test';

/*
 * End-to-end tests (tests/e2e): a learner's journeys through the built site (vite build + vite preview, as it is
 * published), in Chrome, Safari (WebKit) and Firefox, on computers and phones.
 *   bun run test:e2e                     every browser
 *   bun run test:e2e --project=chromium  one
 *   bun run test:e2e --ui                watch them run
 */
// a port of this run's own, chosen once here (the workers inherit it), and never a server already running: on the
// shared 4173 a second run's preview was reused, and the journeys quietly tested that run's build
process.env.E2E_PORT ||= String(20000 + (process.pid % 20000));
const PORT = Number(process.env.E2E_PORT);

export default defineConfig({
  testDir: 'tests/e2e',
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
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'iphone', use: { ...devices['iPhone 14'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: {
    // E2E_PREBUILT: dist/ is already built (CI hands it over from the build job; tests/run.sh builds it first)
    command: `${process.env.E2E_PREBUILT ? '' : 'node_modules/.bin/vite build --logLevel error && '}node_modules/.bin/vite preview --port ${PORT} --strictPort --host 127.0.0.1 --bypass-lock`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
