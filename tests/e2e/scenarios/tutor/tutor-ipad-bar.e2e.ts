// The tutor's prompt bar on an iPad: in a new chat it is at the top with the ways to start under it, which go away while
// the on-screen keyboard is up; in a chat it is at the bottom, and right above the keyboard while typing. Typing
// stretches it across the page, and the keyboard away, it is as it was. Chrome has no keyboard to open, so the
// visible height is made smaller as an iPad's is. (Following the keyboard on its own: src/shell/keyboard-room.test.tsx.)
import type { Page } from '@playwright/test';
import { COMPUTER, expect, test } from '../../utils/index.ts';

test.use({ hasTouch: true, isMobile: true });

const keyboard = (page: Page, height: number) =>
  page.evaluate((h) => {
    Object.defineProperty(window.visualViewport!, 'height', { configurable: true, get: () => window.innerHeight - h });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  }, height);

test.describe('the prompt bar on an iPad', { tag: COMPUTER }, () => {
  for (const [held, width, height, keys] of [
    ['upright', 820, 1180, 350],
    ['sideways', 1180, 820, 400],
    ['mini upright', 744, 1133, 330],
    ['mini sideways', 1133, 744, 380],
  ] as const)
    test(`tutor on an iPad, ${held}: the boxes are under the bar, and the keyboard takes their place`, async ({
      pageHelper,
    }) => {
      const { page } = pageHelper;
      await page.setViewportSize({ width, height });
      await pageHelper.goto('#/tutor');
      const bar = page.locator('.ai-box');
      const box = async () => (await bar.boundingBox())!;
      // the page slides in as it opens: measure it once it has settled
      await page.locator('main').evaluate((main) =>
        Promise.all(
          main
            .getAnimations({ subtree: true })
            .filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime))
            .map((a) => a.finished),
        ).then(() => undefined),
      );
      const rest = await box();
      expect(rest.y + rest.height).toBeLessThan(height / 2);

      // the boxes are under it, edge to edge with it, all on the screen with nothing in them cut off
      const ways = page.getByRole('group', { name: 'Ways to start' });
      const boxes = await ways.getByRole('button').evaluateAll((all) =>
        all.map((el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, cut: el.scrollHeight - el.clientHeight };
        }),
      );
      expect(boxes).toHaveLength(6);
      expect(Math.min(...boxes.map((b) => b.top))).toBeGreaterThan(rest.y + rest.height);
      expect(Math.max(...boxes.map((b) => b.bottom))).toBeLessThan(height);
      expect(Math.max(...boxes.map((b) => b.cut))).toBeLessThanOrEqual(0);
      expect(Math.abs(Math.min(...boxes.map((b) => b.left)) - rest.x)).toBeLessThan(1);
      expect(Math.abs(Math.max(...boxes.map((b) => b.right)) - rest.x - rest.width)).toBeLessThan(1);

      // the opening question sits right above the bar, at rest and over the keyboard
      const gap = async () => {
        const question = (await page.locator('.ai-prompt').boundingBox())!;
        return (await box()).y - (question.y + question.height);
      };
      expect(await gap()).toBeGreaterThan(10);
      expect(await gap()).toBeLessThan(40);

      await page.getByRole('textbox', { name: 'Your question' }).focus();
      await keyboard(page, keys);
      const main = (await page.locator('.ai-main').boundingBox())!;
      await expect.poll(async () => Math.round((await box()).width)).toBe(Math.round(main.width));
      const up = await box();
      expect(up.width).toBeGreaterThan(rest.width);
      expect(up.y + up.height).toBeLessThanOrEqual(height - keys);
      expect(await gap()).toBeLessThan(40);
      await expect(ways).toBeHidden();

      await page.getByRole('textbox', { name: 'Your question' }).blur();
      await keyboard(page, 0);
      // back where it was, to within a pixel
      await expect
        .poll(async () => {
          const now = await box();
          return Math.max(Math.abs(now.y - rest.y), Math.abs(now.x - rest.x), Math.abs(now.width - rest.width));
        })
        .toBeLessThan(1);
      await expect(ways).toBeVisible();

      // once there is a chat, the bar is at the bottom, and right above the keyboard
      await ways.getByRole('button', { name: /^Draw a graph/ }).click();
      const bottom = async () => {
        const now = await box();
        return now.y + now.height;
      };
      await expect.poll(bottom).toBeGreaterThan(height - 85);
      expect(await bottom()).toBeLessThan(height);
      await page.getByRole('textbox', { name: 'Your question' }).focus();
      await keyboard(page, keys);
      await expect.poll(bottom).toBeLessThanOrEqual(height - keys);
      expect(await bottom()).toBeGreaterThan(height - keys - 30);
    });

  test('tutor on an iPad: each of the ways to start does what it says', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await page.setViewportSize({ width: 820, height: 1180 });
    await pageHelper.goto('#/tutor');
    const ways = page.getByRole('group', { name: 'Ways to start' });
    await expect(ways.getByRole('button')).toHaveCount(6);
    await ways.getByRole('button', { name: /^Teach it back/ }).click();
    const question = page.getByRole('textbox', { name: 'Your question' });
    await expect(question).toHaveValue(/^Here’s how I’d explain/);
    await expect(question).toBeFocused();
    const file = page.waitForEvent('filechooser');
    await ways.getByRole('button', { name: /^Check my homework/ }).click();
    await file;
    await expect(question).toHaveValue(/^Check my homework/);
    await ways.getByRole('button', { name: /^Draw a graph/ }).click();
    await expect(page.locator('.ai-msg.user')).toContainText('Graph y = 2x + 1');
    await expect(ways).toBeHidden();
  });

  test('tutor on a phone: no room for the ways to start', async ({ pageHelper }) => {
    await pageHelper.page.setViewportSize({ width: 390, height: 844 });
    await pageHelper.goto('#/tutor');
    await expect(pageHelper.page.locator('.ai-prompt')).toBeVisible();
    await expect(pageHelper.page.getByRole('group', { name: 'Ways to start' })).toBeHidden();
  });
});
