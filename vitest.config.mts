import { defineConfig } from 'vitest/config';

// Kept apart from vite.config.mts, so the tests run without the site's build plugins.
export default defineConfig({
  test: {
    projects: [
      {
        // the content rules, in Node (it reads the TypeScript core directly)
        // a skill's 300 seeds take about a second, several on a busy computer
        test: { name: 'unit', include: ['tests/unit/**/*.test.ts'], environment: 'node', testTimeout: 30_000 },
      },
      {
        // one small test per component, beside it (src/**/x.test.tsx): Testing Library in jsdom, by role, label and
        // words on screen, as a person finds things
        test: {
          name: 'component',
          include: ['src/**/*.test.tsx'],
          environment: 'jsdom',
          setupFiles: ['tests/setup/components.ts'],
        },
      },
      {
        // the real site in headless Chrome: snapshots of every page (tests/parity/)
        test: {
          name: 'parity',
          include: ['tests/parity/**/*.test.ts'],
          environment: 'node',
          testTimeout: 30 * 60_000,
          hookTimeout: 5 * 60_000,
          fileParallelism: false,
        },
      },
    ],
  },
});
