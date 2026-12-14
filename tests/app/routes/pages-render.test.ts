// Every page draws: the main routes (and a friendly page for an address that isn't one), each course's skill map
// and its first unit, and every skill's lesson and a practice question, with no stray markup in the words shown.
import { describe, expect, test } from 'vitest';
import { go, main, text } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE,
  V = VIEWS;
const skillIds = Object.keys(A.skills).filter((id) => A.whereIs(id));

describe('the main routes', () => {
  test.each(['#/', '#/courses', '#/progress', '#/settings', '#/search/fraction', '#/review', '#/nowhere'])(
    'route %s renders',
    async (hash) => {
      S.reset();
      await go(hash);
      expect(text(main()).length).toBeGreaterThan(20);
    },
  );
});

describe.each(A.courses.map((c) => [c.id, c] as const))('course %s', (id, c) => {
  const mapUnits = c.units.filter((u) => u.skills.some((sid) => A.skills[sid]));

  test(`course page ${id}: the skill map opens each of its ${mapUnits.length} units`, async () => {
    const m = await go('#/course/' + id);
    expect(m.querySelectorAll('.sm-unit')).toHaveLength(mapUnits.length);
    for (const u of mapUnits) expect(m.querySelector(`.sm-unit[href="#/unit/${id}/${u.id}"]`), u.id).not.toBeNull();
    expect(m.querySelector('.unit-card')).toBeNull();
    expect(text(m)).toContain(c.title);
  });

  const u = c.units[0]!;
  test(`unit page ${id}/${u.id}: ${u.skills.length} skills + unlimited + test + quiz + boss + worksheet`, async () => {
    const m = await go(`#/unit/${id}/${u.id}`);
    expect(m.querySelectorAll('.skills li')).toHaveLength(u.skills.length + 6);
    for (const href of [
      `#/quiz/${id}/${u.id}`,
      `#/boss/${id}/${u.id}`,
      `#/worksheet/unit/${id}/${u.id}`,
      `#/unlimited/unit/${id}/${u.id}`,
    ])
      expect(m.querySelector(`a[href="${href}"]`), href).not.toBeNull();
  });
});

test('document title carries the brand', async () => {
  await go('#/courses');
  expect(document.title).toContain('Procademy');
});

test(`all ${skillIds.length} skills render a learn article and a practice question`, () => {
  // drawn straight into a spare element, as the suite did, so a thousand pages don't each wait on the router
  const root = document.getElementById('root')!;
  const bad: string[] = [];
  for (const id of skillIds) {
    V.skill(root, id);
    const learn = text(root.querySelector('.learn'));
    V.practice(root, id);
    const qtext = text(root.querySelector('.question'));
    const hasAnswer = root.querySelector('#ans') || root.querySelector('#choices button');
    if (learn.length < 100 || qtext.length < 3 || !hasAnswer)
      bad.push(`${id} learn=${learn.length} q=${qtext.length} answer=${!!hasAnswer}`);
  }
  root.innerHTML = '';
  expect(bad).toEqual([]);
}, 120_000);

test('no raw tags or entities leak into visible text', () => {
  const stray: string[] = [];
  for (const id of skillIds)
    for (const sd of ['v1', 'v2']) {
      const q = A.question(id, sd);
      const el = document.createElement('div');
      el.innerHTML = q.prompt + q.hints.join('') + (q.choices || []).join('');
      const tx = el.textContent ?? '';
      if (/&lt;|&gt;|&amp;|<\/?\w+>|undefined|NaN/.test(tx)) stray.push(`${id} ${sd}: ${tx.slice(0, 120)}`);
    }
  expect(stray).toEqual([]);
});
