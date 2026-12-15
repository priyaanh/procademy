/*
 * Access and speed: what screen readers hear, reading comfort, time limits, and a quicker, sturdier site. Each part
 * says which need it answers; the settings for them are on Settings, in Reading and access and This device.
 */
import { installAccess } from './access.ts';
import { installNotice } from './app-notice.ts';
import { installBackOnline, installFetchAhead, installSearchWarmup, installUpdateWait } from './background.ts';
import { installDeviceCare } from './device-care.ts';
import { frame } from './frame.ts';
import { onPageRedraw } from './page-drawing.ts';
import { installTutorKept } from './tutor-kept.ts';

export function installAccessAndSpeed(): void {
  installNotice();
  const { placeSkip } = installAccess();
  const { settingsCards } = installDeviceCare();
  const flushFree = installUpdateWait();
  const aheadOnPage = installFetchAhead();
  installBackOnline();
  installTutorKept();
  installSearchWarmup();

  // after each page draws: the skip link, Settings' cards, a waiting update, the likely next page
  let drawQueued = false;
  const afterDraw = () => {
    drawQueued = false;
    placeSkip();
    settingsCards();
    flushFree();
    if (window.requestIdleCallback) window.requestIdleCallback(aheadOnPage, { timeout: 3000 });
    else setTimeout(aheadOnPage, 1500);
  };
  const queueDraw = () => {
    if (!drawQueued) {
      drawQueued = true;
      requestAnimationFrame(afterDraw);
    }
  };
  new MutationObserver(queueDraw).observe(frame.main, { childList: true });
  onPageRedraw(queueDraw);
  window.addEventListener('hashchange', () => setTimeout(afterDraw, 0));
  afterDraw();
}
