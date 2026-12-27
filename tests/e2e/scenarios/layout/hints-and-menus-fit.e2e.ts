// A box's hint (its placeholder) and a menu's choice show their words in full, never cut off mid-word: on a narrow
// phone for the hints, and on a small laptop and a wide screen for the menus whose choices are long.
import type { Locator } from '@playwright/test';
import { COMPUTER, expect, PHONE, test } from '../../utils/index.ts';

/** how much wider the box's hint is than the room inside the box (0 or less: it fits) */
const hintOverflow = (box: Locator) =>
  box.evaluate((input: HTMLInputElement) => {
    const s = getComputedStyle(input);
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.font = s.font;
    const room = input.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    return Math.ceil(pen.measureText(input.placeholder).width - room);
  });

/** each choice of the menu chosen in turn: the ones wider than the room the menu shows them in */
const cutChoices = (menu: Locator) =>
  menu.evaluate(async (first: HTMLSelectElement) => {
    const id = first.id;
    const cut: string[] = [];
    for (let i = 0; i < first.options.length; i++) {
      const s = document.getElementById(id) as HTMLSelectElement; // a menu may be drawn afresh after a change
      s.selectedIndex = i;
      s.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 30));
      const now = document.getElementById(id) as HTMLSelectElement;
      const cs = getComputedStyle(now);
      const pen = document.createElement('canvas').getContext('2d')!;
      pen.font = cs.font;
      // the browser's own arrow takes about 1.4em, unless the menu draws its own (appearance: none)
      const arrow = cs.appearance === 'none' ? 0 : parseFloat(cs.fontSize) * 1.4;
      const room = now.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - arrow;
      const text = now.options[now.selectedIndex]!.text;
      if (pen.measureText(text).width > room + 1) cut.push(text);
    }
    return cut;
  });

test.describe('hints on a narrow phone', { tag: PHONE }, () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const [route, role, name] of [
    ['#/tiles', 'textbox', 'Your own equation'],
    ['#/unlimited/topics', 'textbox', 'Topic'],
    ['#/cpm', 'searchbox', 'Find a lesson'],
    ['#/courses', 'searchbox', 'Find a course'],
    ['#/words', 'searchbox', 'Find a word'],
    ['#/calc/100!', 'searchbox', 'Search your history'],
  ] as const) {
    test(`hint: "${name}" on ${route} shows in full`, async ({ pageHelper }) => {
      const { page } = pageHelper;
      await pageHelper.goto(route);
      const box = page.getByRole(role, { name, exact: true }).filter({ visible: true }).first();
      await expect(box).toBeVisible();
      expect(await hintOverflow(box)).toBeLessThanOrEqual(0);
    });
  }
});

test.describe('hints on a narrow phone, with practice saved', { tag: PHONE }, () => {
  test.use({ viewport: { width: 360, height: 740 }, learner: 'sam' });

  test('hint: "Pieces and exercises" in the piano log shows in full', async ({ pageHelper }) => {
    const { page } = pageHelper;
    await pageHelper.goto('#/piano');
    await pageHelper.dismissWhatsNew();
    const box = page.getByRole('textbox', { name: /^Pieces and exercises/ });
    await expect(box).toBeVisible();
    expect(await hintOverflow(box)).toBeLessThanOrEqual(0);
    // its examples are in the line under it
    await expect(page.getByText('Separate them with commas: Minuet in G, scales in D major.')).toBeVisible();
  });
});

test.describe('long choices in menus', { tag: COMPUTER }, () => {
  test.use({ learner: 'sam' });

  for (const width of [1024, 1440]) {
    test(`menus: a CPM chapter, a family's unit and skill, and the tutor's class lesson show in full at ${width} px`, async ({
      pageHelper,
    }) => {
      const { page } = pageHelper;
      await page.setViewportSize({ width, height: 900 });
      await pageHelper.goto('#/unlimited/courses');
      expect(await cutChoices(page.getByRole('combobox', { name: 'Chapter' }))).toEqual([]);
      await pageHelper.goto('#/family');
      // "Share practice with a class": its course, unit and skill
      const share = page.locator('.fam-pick');
      expect(await cutChoices(share.getByRole('combobox', { name: 'Unit' }))).toEqual([]);
      expect(await cutChoices(share.getByRole('combobox', { name: 'Skill' }))).toEqual([]);
      await pageHelper.goto('#/tutor');
      await page.getByRole('button', { name: 'Tutor settings', exact: true }).click(); // where Ask about is
      const about = page.getByRole('button', { name: 'Ask about' });
      await about.press('ArrowDown');
      const lesson = page.getByRole('menuitemradio', { name: /^My class lesson/ });
      await expect(lesson).toBeVisible();
      expect(await lesson.evaluate((option) => option.scrollWidth <= option.clientWidth)).toBe(true);
      await lesson.focus();
      await lesson.press('Enter');
      await expect(about).toBeFocused();
      // the choice shows beside the button, and the button says it
      await expect(about).toHaveAttribute('aria-description', /^My class lesson/);
    });
  }
});
