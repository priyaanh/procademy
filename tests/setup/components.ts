/* Shared by every component test (the Vitest project "component": src/**\/*.test.tsx, in jsdom): Testing Library's
   matchers (toBeVisible, toHaveAccessibleName…) and a clean page after each test, so no test sees another's markup. */
import '@testing-library/jest-dom/vitest';
import './browser-gaps.ts';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup();
  document.body.className = '';
  for (const el of document.querySelectorAll('.toast')) el.remove();
});
