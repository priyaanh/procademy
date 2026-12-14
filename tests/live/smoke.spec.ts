// The live site after a deploy: it serves this build, the app starts, the main pages render without errors, and
// the files a browser and a phone install need are there. A failure here makes CI roll the site back.
import { expect, test } from '@playwright/test';

const EXPECTED = process.env.EXPECTED_ENTRY || '';

test.describe.configure({ mode: 'serial' });

test('GitHub Pages serves this build', async ({ request }) => {
  test.skip(!EXPECTED, 'no EXPECTED_ENTRY given');
  test.setTimeout(6 * 60_000);
  // Pages' cache can take a few minutes to hand out a new deploy
  await expect
    .poll(async () => (await (await request.get(`./?check=${Date.now()}`)).text()).includes(EXPECTED), {
      timeout: 5 * 60_000,
      intervals: [5_000, 10_000, 20_000],
    })
    .toBe(true);
});

test('the files an install needs are there', async ({ request }) => {
  for (const [file, type] of [
    ['icon.svg', 'image/svg+xml'],
    ['icon-192.png', 'image/png'],
    ['apple-touch-icon.png', 'image/png'],
    ['manifest.webmanifest', 'manifest'],
  ] as const) {
    const r = await request.get(file);
    expect(r.status(), file).toBe(200);
    expect(r.headers()['content-type'], file).toContain(type);
  }
  const sw = await (await request.get('sw.js')).text();
  expect(sw).toMatch(/const VERSION = 'procademy-b[0-9a-f]{10}'/); // the build wrote its file list in
});

test('the sidebar shows the version being released', async ({ page }) => {
  const version = process.env.EXPECTED_VERSION;
  test.skip(!version, 'no EXPECTED_VERSION given');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  await expect(page.getByText(`Version ${version}`, { exact: true })).toBeVisible({ timeout: 30_000 });
});

for (const [route, heading] of [
  ['#/', /Good (morning|afternoon|evening)/],
  ['#/courses', /^Courses$/],
  ['#/course/math-7', /7th grade math/],
  ['#/practice/math7.add-negatives', /Adding negative numbers/],
] as const) {
  test(`${route} starts and renders without errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto(route);
    await expect(page.locator('html')).not.toHaveClass(/booting/, { timeout: 30_000 }); // the loading screen went
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    expect(errors).toEqual([]);
  });
}
