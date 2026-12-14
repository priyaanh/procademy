import { defineConfig, devices } from '@playwright/test';

/*
 * Live checks of what needs real services (tests/live/*.live.ts): the tutor against the free AI services, unlimited
 * mode on this device, reading a photo and a PDF, the picture AI. By hand only, never in CI: they wait on the free
 * services (one answer about every 30 seconds) and download the on-device model (about 350 MB) each run.
 *   bun run test:live-tutor                 (./tests/run.sh --live-tutor runs it after everything else)
 *   TUTOR_MODEL=Qwen3-0.6B-q4f16_1-MLC bun run test:live-tutor tutor    that on-device model instead of the cloud
 * They run in the built site (vite build + vite preview) with its security policy on, one at a time, in Playwright's
 * full Chromium: its lighter headless shell has no WebGPU, which unlimited mode needs. The published site's own check
 * after a deploy is playwright.live.config.ts.
 */
// a port of this run's own, as in playwright.config.ts
process.env.E2E_PORT ||= String(20000 + (process.pid % 20000));
const PORT = Number(process.env.E2E_PORT);

export default defineConfig({
  testDir: 'tests/live',
  testMatch: '**/*.live.ts',
  outputDir: '.playwright/live-tutor-results',
  // one file at a time, in the order of their names (01-tutor first, while the free services still have their whole
  // allowance: the site's checks ask the tutor too), each in one page, in order
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 20 * 60_000,
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chromium',
    launchOptions: { args: ['--enable-unsafe-webgpu'] },
    baseURL: `http://127.0.0.1:${PORT}/`,
    trace: 'retain-on-failure',
  },
  webServer: {
    // E2E_PREBUILT: dist/ is already built (tests/run.sh builds it first)
    command: `${process.env.E2E_PREBUILT ? '' : 'node_modules/.bin/vite build --logLevel error && '}node_modules/.bin/vite preview --port ${PORT} --strictPort --host 127.0.0.1 --bypass-lock`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
