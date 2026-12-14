/* What the live checks share: the built site in a Chromium of its own, with a throwaway profile on disk. A plain
   Playwright context keeps its storage in memory with a small quota, too small for the on-device tutor's model
   (hundreds of MB), which the tutor also starts by itself when the free services are busy. The profile is deleted
   when the file's checks are done. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { type BrowserContext, devices, type Page, type PlaywrightWorkerArgs, test } from '@playwright/test';

export interface Site {
  context: BrowserContext;
  page: Page;
  close(): Promise<void>;
}

/** open the site at `address` ('#/course/math-7') in a fresh Chromium with a profile on disk; `before` runs first */
export async function openSite(
  playwright: PlaywrightWorkerArgs['playwright'],
  address: string,
  before?: (page: Page) => Promise<unknown>,
): Promise<Site> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'procademy-live-'));
  const { defaultBrowserType: _, ...desktop } = devices['Desktop Chrome'];
  const context = await playwright.chromium.launchPersistentContext(dir, {
    ...desktop,
    // the full Chromium: its lighter headless shell has no WebGPU, which the on-device tutor needs
    channel: 'chromium',
    args: ['--enable-unsafe-webgpu'],
    baseURL: test.info().project.use.baseURL,
  });
  const page = context.pages()[0] ?? (await context.newPage());
  page.on('console', (m) => console.log(`  ${m.text()}`)); // the site's own notes: the tutor's progress, the policy
  if (before) await before(page);
  await page.goto(address);
  return {
    context,
    page,
    async close() {
      await context.close();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}
