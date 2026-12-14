// A page is drawn each time the address changes, as app.js drew one on every hashchange: even when the address goes
// away and straight back before the page could draw (both changes are heard after the second one, so the router
// reads the same address twice), the page is drawn again, with whatever changed in between.
import { expect, test } from 'vitest';
import { go, main, returningLearner, text, tick } from '../helpers/index.ts';

/** wait until the browser has told the page about n address changes */
const heard = (n: number) =>
  new Promise<void>((done) => {
    let left = n;
    const one = () => {
      if (--left) return;
      removeEventListener('hashchange', one);
      done();
    };
    addEventListener('hashchange', one);
  });

test('routes: an address that goes away and straight back draws its page again', async () => {
  STORE.reset();
  returningLearner();
  STORE.setProfile({ name: 'Sam' });
  await go('#/');
  expect(text(main())).toContain('Sam');
  STORE.setProfile({ name: 'Ria' });
  const both = heard(2);
  location.hash = '#/settings';
  location.hash = '#/';
  await both;
  await tick(20);
  expect(text(main())).toContain('Ria');
});
