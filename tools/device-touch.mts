/*
 * Inside the phone's and the iPad's frames (device-view.html), the dev site acts as it does on the device: it says it
 * is worked by touch, and a stand-in keyboard comes up when a text box is clicked, taking its share of the visible
 * height as the real one does. Its key at the bottom right, or a click outside the box, puts it away; type with the
 * computer's own keys. Added to the dev page by device-views.mts, before the app; never part of a build.
 */

/** the frames' window name, which the site inside reads */
export const TOUCH_FRAME = 'procademy-touch';

/** how tall the keyboard is on a screen this size: a phone's, an iPad's held upright, an iPad's held sideways */
export const keyboardHeight = (width: number, height: number): number =>
  width < 700 ? 336 : width > height ? 400 : 350;

const TYPED =
  'textarea, input:not([type=checkbox], [type=radio], [type=range], [type=color], [type=file], [type=button], [type=submit]), [contenteditable=true]';
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** makes the window a touch screen with a stand-in keyboard; returns what undoes the listening */
export function actAsTouchDevice(win: Window & typeof globalThis = window): () => void {
  const doc = win.document;
  const view = win.visualViewport;
  const ask = win.matchMedia.bind(win);
  win.matchMedia = (query) =>
    ask(query.replace(/\(pointer: coarse\)/g, '(min-width: 0px)').replace(/\(pointer: fine\)/g, '(max-width: 0px)'));

  let keys: HTMLElement | null = null;
  let tapped = 0;
  const resized = () => view?.dispatchEvent(new win.Event('resize'));
  const height = () => keyboardHeight(win.innerWidth, win.innerHeight);
  const full = view && Object.getOwnPropertyDescriptor(win.VisualViewport.prototype, 'height');
  if (view && full?.get)
    Object.defineProperty(view, 'height', {
      configurable: true,
      get: () => full.get!.call(view) - (keys ? height() : 0),
    });

  const down = () => {
    keys?.remove();
    keys = null;
    resized();
  };
  const up = () => {
    if (keys) return;
    keys = doc.createElement('div');
    keys.setAttribute('aria-hidden', 'true');
    keys.dataset.deviceKeyboard = '';
    keys.style.cssText = `position:fixed;inset:auto 0 0;height:${height()}px;z-index:2147483647;display:flex;flex-direction:column;justify-content:center;gap:10px;padding:12px;background:light-dark(#d3d6dd,#2b2d33);color:light-dark(#1c2333,#e6eaf2);font:500 18px -apple-system,sans-serif;user-select:none;color-scheme:inherit`;
    const key = (label: string, grow: number) => {
      const k = doc.createElement('span');
      k.textContent = label;
      k.style.cssText = `flex:${grow} 1 0;max-width:${grow * 90}px;height:52px;display:grid;place-items:center;border-radius:8px;background:light-dark(#fff,#55585f)`;
      return k;
    };
    const row = (...list: HTMLElement[]) => {
      const r = doc.createElement('div');
      r.style.cssText = 'display:flex;justify-content:center;gap:8px';
      r.append(...list);
      keys!.append(r);
    };
    for (const letters of ROWS) row(...[...letters].map((l) => key(l, 1)));
    const away = key('Hide', 1.5);
    away.style.cursor = 'pointer';
    away.addEventListener('click', () => (doc.activeElement as HTMLElement | null)?.blur());
    row(key('', 6), away);
    keys.addEventListener('mousedown', (ev) => ev.preventDefault()); // the box keeps the typing
    doc.body.append(keys);
    resized();
  };

  const stop = new win.AbortController();
  const on = { capture: true, signal: stop.signal };
  doc.addEventListener('pointerdown', () => (tapped = Date.now()), on);
  // as on the device, only a tap brings the keyboard up, not a box the page picks by itself
  const typedIn = (el: EventTarget | null) => el instanceof win.Element && el.matches(TYPED);
  doc.addEventListener('focusin', (ev) => typedIn(ev.target) && Date.now() - tapped < 1000 && up(), on);
  doc.addEventListener('click', (ev) => typedIn(ev.target) && ev.target === doc.activeElement && up(), on);
  doc.addEventListener('focusout', () => win.setTimeout(() => typedIn(doc.activeElement) || down()), on);
  return () => {
    stop.abort();
    down();
  };
}

if (typeof window !== 'undefined' && window.name === TOUCH_FRAME) actAsTouchDevice();
