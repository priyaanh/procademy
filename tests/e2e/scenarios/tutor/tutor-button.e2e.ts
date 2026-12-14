// The floating Ask the tutor button keeps clear of the page's own buttons: while it would cover one it slides away,
// and once there is nothing under it, it is back where it was. Plain page content under it doesn't send it away.
import { expect, test } from '../../utils/index.ts';

test('tutor button: it steps aside while it would cover a button, and comes back', async ({ pageHelper }) => {
  await pageHelper.goto('#/settings');
  // the button whether it shows or has slid away (away, it is hidden)
  const fab = pageHelper.page.getByRole('button', { name: 'Ask the Procademy tutor', includeHidden: true });
  await expect(fab).toHaveCount(1);
  // where it rests at the top of Settings: placed now, as the suite did, rather than when the page's own wait ends
  const placeNow = () =>
    pageHelper.page.evaluate(() => (TUTORUI as typeof TUTORUI & { placeFab: () => void }).placeFab());
  await pageHelper.page.evaluate(() => window.scrollTo(0, 0));
  await placeNow();
  await pageHelper.page.waitForFunction(() => !document.getElementById('tutor-fab')!.getAnimations().length);
  const away = /\baway\b/;
  const r = await fab.evaluate((el) => {
    el.style.transition = 'none'; // its resting place, not part way through a slide
    const was = el.classList.contains('away');
    el.classList.remove('away');
    const box = el.getBoundingClientRect().toJSON() as DOMRect;
    el.classList.toggle('away', was);
    el.style.transition = '';
    return box;
  });
  /** put something of the page's own right under it (the page changing makes the floating button look again) */
  const putUnder = (tag: 'div' | 'button', id: string) =>
    pageHelper.page.evaluate(
      ({ r, tag, id }) => {
        const under = document.createElement(tag);
        under.id = id;
        under.textContent = 'Under';
        under.style.cssText = `position:fixed;left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px;z-index:5`;
        document.getElementById('main')!.appendChild(under);
      },
      { r, tag, id },
    );

  // words of the page (inside <main>, which only a script focuses) are not something to tap: it stays
  await putUnder('div', 'words-under-the-tutor-button');
  await placeNow();
  await expect(fab).not.toHaveClass(away);
  await expect(fab).toBeVisible();

  // a button is: it slides away
  await putUnder('button', 'button-under-the-tutor-button');
  await placeNow();
  await expect(fab).toHaveClass(away);
  await expect(fab).toBeHidden();

  // and with the button gone, it is back
  await pageHelper.page.evaluate(() => document.getElementById('button-under-the-tutor-button')!.remove());
  await placeNow();
  await expect(fab).not.toHaveClass(away);
  await expect(fab).toBeVisible();
});
