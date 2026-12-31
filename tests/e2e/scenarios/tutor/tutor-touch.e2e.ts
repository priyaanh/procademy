// The tutor page by touch, as chat apps work on an iPad held upright (where Your chats is a drawer): a swipe left on
// the conversation pulls the drawer in with the finger and a swipe right pushes it away, and a press and hold on a
// chat opens its menu without opening the chat. (Each piece on its own: src/tutor/tutor-touch.test.tsx.)
import type { Locator, Page } from '@playwright/test';
import { COMPUTER, expect, test } from '../../utils/index.ts';

const now = Date.UTC(2026, 11, 30, 15);
const chat = (id: string, title: string) => ({
  id,
  title,
  created: now,
  updated: now,
  about: 'general',
  level: 'auto',
  style: 'explain',
  lang: 'en',
  messages: [
    { role: 'user', content: 'How do I add fractions with different bottoms?' },
    { role: 'assistant', content: 'Find a common denominator first, then add the tops.' },
  ],
});

/** a finger across the screen, a move each frame: returns whether the drawer's slide was held by the finger */
const fingerSwipe = (target: Locator, x0: number, x1: number, y = 600) =>
  target.evaluate(
    async (el, [x0, x1, y]) => {
      const frame = () => new Promise((done) => requestAnimationFrame(done));
      const send = (type: string, x: number) => {
        const t = new Touch({ identifier: 1, target: el, clientX: x, clientY: y! });
        el.dispatchEvent(
          new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true }),
        );
      };
      let held = false;
      send('touchstart', x0!);
      for (let i = 1; i <= 10; i++) {
        await frame();
        send('touchmove', x0! + ((x1! - x0!) * i) / 10);
        await frame();
        const side = document.getElementById('ai-side');
        if (side?.getAnimations().some((a) => a.playState === 'paused')) held = true;
      }
      send('touchend', x1!);
      return held;
    },
    [x0, x1, y],
  );

async function openTutor(page: Page, goto: (hash: string) => Promise<unknown>) {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 820, height: 1100 });
  await goto('#/');
  await page.evaluate(
    (chats) => localStorage.setItem('procademy.chats.v1', JSON.stringify({ chats })),
    [chat('c1', 'Adding fractions'), chat('c2', 'Area of a circle')],
  );
  await goto('#/tutor/c1');
}

test.describe('the tutor page by touch', { tag: COMPUTER }, () => {
  test.beforeEach(async ({ pageHelper }) => {
    await openTutor(pageHelper.page, (hash) => pageHelper.goto(hash));
  });

  test('tutor touch: a swipe left pulls Your chats in with the finger, and a swipe right pushes it away', async ({
    pageHelper,
  }) => {
    const { page } = pageHelper;
    const history = page.getByRole('button', { name: 'History', exact: true });
    const chats = page.getByRole('navigation', { name: 'Your chats' });
    await expect(chats).toBeHidden();
    expect(await fingerSwipe(page.locator('#ai-thread'), 700, 380)).toBe(true);
    await expect(chats).toBeVisible();
    await expect(history).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#ai-side')).toHaveJSProperty('open', true);
    expect(await fingerSwipe(page.locator('#ai-side .ai-hist'), 520, 800)).toBe(true);
    await expect(history).toHaveAttribute('aria-expanded', 'false');
    await expect(chats).toBeHidden();
  });

  test('tutor touch: a press and hold on a chat opens its menu, and the chat on screen stays', async ({
    pageHelper,
  }) => {
    const { page } = pageHelper;
    await page.getByRole('button', { name: 'History', exact: true }).click();
    const other = page.getByRole('navigation', { name: 'Your chats' }).getByRole('link', { name: /Area of a circle/ });
    await expect(other).toBeVisible();
    await other.evaluate(async (el) => {
      const t = new Touch({ identifier: 1, target: el, clientX: 600, clientY: 300 });
      el.dispatchEvent(new TouchEvent('touchstart', { touches: [t], changedTouches: [t], bubbles: true }));
      await new Promise((done) => setTimeout(done, 650));
      el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t], bubbles: true }));
      (el as HTMLElement).click(); // the tap that ends the hold
    });
    await expect(page.getByRole('menu', { name: 'Options for Area of a circle' })).toBeVisible();
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeVisible();
    await expect(page).toHaveURL(/#\/tutor\/c1$/);
  });
});
