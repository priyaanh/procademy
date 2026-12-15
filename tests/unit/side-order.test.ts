/* The order the sidebar's lists are put in (src/shell/side-order.ts): a saved order applied to the menu.
   (Dragging and the keys: src/shell/side-order.test.tsx and the computer-sidebar journey.) */
import { describe, expect, test } from 'vitest';
import { inOrder } from '../../src/shell/side-order.ts';

const MENU = ['home', 'courses', 'unlimited', 'cpm', 'tutor', 'tools', 'progress'];
const same = (k: string) => k;

describe('inOrder', () => {
  test('nothing saved: the list as it is', () => {
    expect(inOrder(MENU, same, undefined)).toEqual(MENU);
    expect(inOrder(MENU, same, 'not a list')).toEqual(MENU);
  });

  test('the saved order, with pages it doesn’t name after it in their own order', () => {
    expect(inOrder(MENU, same, ['tools', 'home'])).toEqual([
      'tools',
      'home',
      'courses',
      'unlimited',
      'cpm',
      'tutor',
      'progress',
    ]);
  });

  test('a saved page that is gone, or something that isn’t a page name, is left out', () => {
    expect(inOrder(['home', 'tools'], same, ['gone', 3, 'tools', null, 'home'])).toEqual(['tools', 'home']);
  });

  test('works on any item through its key', () => {
    const items = [
      ['home', '#/'],
      ['tools', '#/tools'],
    ] as const;
    expect(inOrder(items, ([k]) => k, ['tools']).map(([, h]) => h)).toEqual(['#/tools', '#/']);
  });
});
