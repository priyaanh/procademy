/*
 * The list of keyboard shortcuts drawn by React (src/shell/keys.tsx) is what app.js drew as HTML, with the tutor's
 * line (T) that src/tutor/tutor-ui.ts used to add to it once it was open. The old side is app.js's code, copied.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';

vi.hoisted(() => {
  Object.assign(globalThis, { window: globalThis }); // icons.ts puts ICONS on window
});
await import('../../src/shell/icons.ts');
const { KeysList, GO } = await import('../../src/shell/keys.tsx');

const ROWS: [string, [string, string][]][] = [
  [
    'Anywhere',
    [
      ['/', 'Search'],
      ['?', 'This list of shortcuts'],
      ['Esc', 'Close a menu or panel'],
      // added since app.js: the sidebar put in order (src/shell/side-order.ts)
      ['Alt + Up', 'Move a page or course up the sidebar'],
      ['Alt + Down', 'Move a page or course down the sidebar'],
    ],
  ],
  [
    'Go to',
    [
      ['G then H', 'Home'],
      ['G then P', 'Practice'],
      ['G then C', 'Courses'],
      ['G then T', 'Tutor'],
    ],
  ],
  [
    'Practice',
    [
      ['Enter', 'Check, then go to the next question'],
      ['1 to 4', 'Choose an answer'],
      ['H', 'Take a hint'],
      ['S', 'Skip for now'],
    ],
  ],
  [
    'Tutor',
    [
      ['Enter', 'Send'],
      ['Shift + Enter', 'A new line'],
    ],
  ],
  [
    'Calculators',
    [
      ['Enter', 'Work it out'],
      ['Esc', 'Clear the line'],
      ['Ctrl + Z', 'Undo on the graphing calculator'],
    ],
  ],
];
const oldKeys = (k: string) =>
  k
    .split(' then ')
    .map((y) =>
      y
        .split(' + ')
        .map((x) => `<kbd>${x}</kbd>`)
        .join(' + '),
    )
    .join(' then ');
const oldList = () =>
  `<div class="keys-groups">${ROWS.map(
    ([g, list]) =>
      `<section><h3>${g}</h3><dl>${g === 'Tutor' ? '<dt data-key-tutor=""><kbd>T</kbd></dt><dd>Open or close the tutor</dd>' : ''}${list
        .map(([k, w]) => `<dt>${oldKeys(k)}</dt><dd>${w}</dd>`)
        .join('')}</dl></section>`,
  ).join(
    '',
  )}</div><p class="small keys-more"><a href="#/help/keyboard">Using the keyboard</a>: practice and every page without a mouse.</p>`;

test('the list of shortcuts is the old one, with the tutor line', () => {
  expect(renderToStaticMarkup(createElement(KeysList))).toBe(oldList());
});

test('G then a letter goes to the pages the list names', () => {
  expect(GO).toEqual({ h: '#/', p: '#/unlimited', c: '#/courses', t: '#/tutor' });
});
