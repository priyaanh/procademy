/*
 * Inside the phone's and the iPad's frames (device-view.html), the dev site says it is worked by touch, as it does on
 * the device, so it is laid out as there. Type with the computer's own keys: no keyboard comes up on the screen.
 * Added to the dev page by device-views.mts, before the app; never part of a build.
 */

/** the frames' window name, which the site inside reads */
export const TOUCH_FRAME = 'procademy-touch';

/** makes the window say its pointer is a finger */
export function actAsTouchDevice(win: Window = window): void {
  const ask = win.matchMedia.bind(win);
  win.matchMedia = (query) =>
    ask(query.replace(/\(pointer: coarse\)/g, '(min-width: 0px)').replace(/\(pointer: fine\)/g, '(max-width: 0px)'));
}

if (typeof window !== 'undefined' && window.name === TOUCH_FRAME) actAsTouchDevice();
