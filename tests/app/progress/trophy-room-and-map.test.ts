// The trophy room: stickers, the streak calendar with a saved day, the week and certificates; a certificate to print
// with the learner's name; and the treasure map. Making the room's picture draws on a canvas, which jsdom has not
// got: that check is in tests/e2e/scenarios/progress/trophy-room-picture.e2e.ts.
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto } from '../helpers.ts';
import { hook } from '../tools/labs-hooks.ts';

const A = ACADEMY,
  S = STORE;
let t0 = '';
let unit = '';

beforeAll(() => {
  t0 = S.today();
  S.reset();
  S.setProfile({ welcomed: true, seenNews: 'n12', name: 'Pia', grade: 7, enrolled: ['math-7'] });
  // practice three days ago, two days ago and today; yesterday kept by a streak saver
  for (const k of [-3, -2, 0]) S.get().days[S.dayShift(t0, k)] = { q: 20, right: 18, pts: 200 };
  S.get().savers.used[S.dayShift(t0, -1)] = true;
  // the first unit of 7th grade math finished
  const u7 = A.courseById('math-7')!.units[0]!;
  unit = u7.id;
  for (const id of u7.skills) S.setSkill(id, { level: 3, tries: 5, right: 5 });
});

test('streak calendar: a day a streak saver kept is marked, and doesn’t break the streak', () => {
  expect(TROPHIES.longest()).toBe(3);
  expect(TROPHIES.calendar(S.dayShift(t0, -1).slice(0, 7))).toMatch(/class="kept/);
});

test('trophy room: stickers, the week, the streak calendar and a certificate ready to print', async () => {
  await go('#/trophies');
  const room = hook<{ stickers: string[]; certificates: string[] }>('__trophies');
  expect(room.stickers).toContain('q50');
  expect(main().querySelectorAll('.tr-stickers li')).toHaveLength(TROPHIES.STICKERS.length);
  expect(room.certificates).toContain(`#/certificate/unit/math-7/${unit}`);
  expect(main().querySelector('#week .wk-sum')).toBeInTheDocument();
  expect(main().querySelector('.sc-cal td.did')).toBeInTheDocument();
});

describe('certificates', () => {
  test('certificate: a finished unit has a certificate with the learner’s name, ready to print', async () => {
    await go(`#/certificate/unit/math-7/${unit}`);
    expect(text(page().getByRole('article', { name: 'Certificate' }))).toMatch(/Certificate of completion/i);
    expect(text(document.getElementById('cert-who'))).toBe('Pia');
    expect(page().getByRole('button', { name: 'Print it' })).toBeInTheDocument();
  });

  test('certificate: the name on it can be changed before printing', async () => {
    await typeInto(page().getByRole('textbox', { name: 'Name on the certificate' }), 'Pia H');
    expect(text(document.getElementById('cert-who'))).toBe('Pia H');
  });

  test('certificate: an unfinished course says what is left', async () => {
    await go('#/certificate/course/math-7');
    expect(text(main())).toMatch(/Not quite finished/);
    expect(main().querySelectorAll('.cert-left li').length).toBeGreaterThan(0);
  });
});

test('treasure map: an island for each unit, with an X on a finished one', async () => {
  await go('#/map');
  const map = hook<{ course: string; units: { done: boolean }[]; all: boolean }>('__map');
  expect(map.course).toBe('math-7');
  expect(map.units[0]!.done).toBe(true);
  expect(map.all).toBeFalsy();
  expect(main().querySelectorAll('.tm-wide .tm-stop')).toHaveLength(map.units.length);
  expect(main().querySelector('.tm-wide .tm-stop.done .tm-x')).toBeInTheDocument();
});
