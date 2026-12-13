/* The whole app in jsdom, started fresh for each test file (Vitest project "app": tests/app/**\/*.test.ts), as the
   old browser suite loaded it: every tool up front, the store in memory, no Firebase, on the page suite.html had.
   Tests in one file share that app in order, as a learner's session would; files never share anything, so they run
   side by side. */
import '@testing-library/jest-dom/vitest';
import './browser-gaps.ts';

(globalThis as { __APP_VERSION__?: string }).__APP_VERSION__ = 'test';
(window as { PROCADEMY_FIREBASE?: null }).PROCADEMY_FIREBASE = null;
document.body.innerHTML =
  '<header class="top"></header><main id="main"></main><div id="root" style="padding:16px"></div>';

await import('../app-entry.ts');
