/* The whole app in jsdom, started fresh for each test file (Vitest project "app": tests/app/**\/*.test.ts), as the
   browser checks load it (tests/setup/app-entry.ts): every tool up front, the store in memory, no Firebase.
   Tests in one file share that app in order, as a learner's session would; files never share anything, so they run
   side by side. */
import '@testing-library/jest-dom/vitest';
import { afterAll } from 'vitest';
import './browser-gaps.ts';

// timers the app sets while a file runs are ended with the file, as closing a tab would: one firing after the file's
// page is gone (a header redraw queued by the last save) would find no requestAnimationFrame and fail the run
const pending = new Set<ReturnType<typeof setTimeout>>();
const realSetTimeout = globalThis.setTimeout,
  realClearTimeout = globalThis.clearTimeout,
  realSetInterval = globalThis.setInterval,
  realClearInterval = globalThis.clearInterval;
globalThis.setTimeout = ((fn: (...a: unknown[]) => void, ms?: number, ...args: unknown[]) => {
  const id = realSetTimeout(() => {
    pending.delete(id);
    fn(...args);
  }, ms);
  pending.add(id);
  return id;
}) as typeof setTimeout;
globalThis.clearTimeout = ((id?: ReturnType<typeof setTimeout>) => {
  if (id !== undefined) pending.delete(id);
  realClearTimeout(id);
}) as typeof clearTimeout;
globalThis.setInterval = ((fn: (...a: unknown[]) => void, ms?: number, ...args: unknown[]) => {
  const id = realSetInterval(fn, ms, ...args);
  pending.add(id);
  return id;
}) as typeof setInterval;
globalThis.clearInterval = ((id?: ReturnType<typeof setInterval>) => {
  if (id !== undefined) pending.delete(id);
  realClearInterval(id);
}) as typeof clearInterval;
afterAll(() => {
  for (const id of pending) {
    realClearTimeout(id);
    realClearInterval(id);
  }
  pending.clear();
});

(globalThis as { __APP_VERSION__?: string }).__APP_VERSION__ = 'test';
(window as { PROCADEMY_FIREBASE?: null }).PROCADEMY_FIREBASE = null;
document.body.innerHTML =
  '<header class="top"></header><main id="main"></main><div id="root" style="padding:16px"></div>';

// PREVIEW=practice bun run test:app: the screens named (comma-separated) are switched on before the app starts, so
// the tests run against a React screen still being finished (router.tsx reads procademy.preview.v1 once, at start)
if (process.env.PREVIEW) localStorage.setItem('procademy.preview.v1', JSON.stringify(process.env.PREVIEW.split(',')));

await import('./app-entry.ts');
