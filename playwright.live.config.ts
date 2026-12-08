import { defineConfig, devices } from '@playwright/test';

/*
 * The published site, checked right after a deploy (CI's verify-live job) or by hand:
 *   LIVE_URL=https://priyaanh.github.io/procademy/ bun run test:live
 * EXPECTED_ENTRY (the built index.html's main script, e.g. assets/index-abc.js) makes it wait until GitHub Pages
 * serves this build rather than the one before.
 */
export default defineConfig({
  testDir: 'tests/live',
  outputDir: '.playwright/live-results',
  retries: 1,
  reporter: [['list']],
  use: { baseURL: process.env.LIVE_URL || 'https://priyaanh.github.io/procademy/', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
