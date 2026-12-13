// The floating Ask the tutor button keeps clear of the page's own buttons: while it would cover one it slides away,
// and once there is nothing under it, it is back where it was.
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
  const base = away.test((await fab.getAttribute('class')) || '');
  const r = await fab.evaluate((el) => {
    el.style.transition = 'none'; // its resting place, not part way through a slide
    const was = el.classList.contains('away');
    el.classList.remove('away');
    const box = el.getBoundingClientRect().toJSON() as DOMRect;
    el.classList.toggle('away', was);
    el.style.transition = '';
    return box;
  });

  // a button of the page's own, right under it (the page changing makes the floating button look again)
  await pageHelper.page.evaluate((r) => {
    const under = document.createElement('button');
    under.id = 'under-the-tutor-button';
    under.textContent = 'Under';
    under.style.cssText = `position:fixed;left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px;z-index:5`;
    document.getElementById('main')!.appendChild(under);
  }, r);
  await placeNow();
  await expect(fab).toHaveClass(away);
  await expect(fab).toBeHidden();

  await pageHelper.page.evaluate(() => document.getElementById('under-the-tutor-button')!.remove());
  await placeNow();
  if (base) await expect(fab).toHaveClass(away);
  else await expect(fab).not.toHaveClass(away);
});
