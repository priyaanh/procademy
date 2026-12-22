// CPM chapter test prep: a test date makes a plan, a readiness meter and a calendar file; the practice test asks a
// question from each lesson; the result goes lesson by lesson; Home counts down.
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers/index.ts';
import { playAll, session } from '../helpers/player.ts';

const A = ACADEMY,
  S = STORE;
const chapter = A.cpmById('cc2')!.chapters.find((ch) => A.cpmSkills(ch.lessons).length >= 3)!;

beforeAll(() => {
  S.reset();
  S.setProfile({ prep: null });
});

describe('the plan', () => {
  const days = () => main().querySelectorAll('.prep-days li');

  test('test prep: a date makes a plan: prep sets, a practice test the day before, a warm-up on the day', async () => {
    await go(`#/prep/cc2/${chapter.n}`);
    await typeInto(page().getByLabelText('Test date'), S.dayShift(S.today(), 3));
    await user.click(page().getByRole('button', { name: 'Create the plan' }));
    const pp = S.get().profile.prep!;
    expect(pp).toBeTruthy();
    expect(pp.ch).toBe(chapter.n);
    expect(days()).toHaveLength(4);
    expect(text(main())).toMatch(/Today: Prep set/);
    expect(text(main())).toMatch(/in 3 days/);
  });

  test('test prep: the plan, a readiness meter, and every lesson with how ready it is', () => {
    expect(text(days()[2])).toMatch(/Practice test/);
    expect(text(days()[3])).toMatch(/Warm-up/);
    expect(main().querySelectorAll('.prep-lessons li').length).toBeGreaterThanOrEqual(3);
    expect(text(main().querySelector('.prep-pct'))).toMatch(/\d+%/);
  });

  test('test prep: the plan goes into a calendar file, one reminder a day', async () => {
    await user.click(page().getByRole('button', { name: 'Add to calendar' }));
    const ics = PREP._lastIcs ?? '';
    expect(ics.match(/BEGIN:VEVENT/g) ?? []).toHaveLength(4);
    expect(ics).toContain('DTSTART;VALUE=DATE:' + S.dayShift(S.today(), 3).replace(/-/g, ''));
  });
});

describe('the practice test', () => {
  let tses: ReturnType<typeof session>;

  test('test prep: the practice test asks a question from each lesson, with no hints', async () => {
    await go(`#/prep/cc2/${chapter.n}/test`);
    tses = session();
    expect(tses.kind).toBe('chapter-test');
    expect(tses.items.length).toBeGreaterThanOrEqual(8);
    for (const it of tses.items) expect(it.lesson).toBeTruthy();
    expect(document.getElementById('hint')).not.toBeInTheDocument();
  });

  test('test prep: the result goes lesson by lesson, with practice for the lessons missed, and the day is marked done', async () => {
    await playAll([0]);
    const pt = S.get().profile.prep!.tests![0]!;
    expect(main().querySelector('.prep-result li.miss')).toBeInTheDocument();
    expect(main().querySelectorAll('.prep-result li.ok').length).toBeGreaterThanOrEqual(1);
    expect(pt).toBeTruthy();
    // all but the first right (the set's own count, read after it is played: a missed question can come back)
    expect(pt.right).toBe(tses.items.length - 1);
    expect(S.get().profile.prep!.done![S.today()]).toBeTruthy();
  });
});

test('test prep: Home shows the countdown', async () => {
  await go('#/');
  expect(text(main().querySelector('.prep-home'))).toMatch(/test in 3 days/);
});

test('a plan uses the selected topics and available days in its calendar and practice test', async () => {
  S.setProfile({ prep: null });
  await go(`#/prep/cc2/${chapter.n}`);
  const topics = [...main().querySelectorAll<HTMLInputElement>('input[name="prep-topic"]')];
  for (const box of topics.slice(1)) await user.click(box);
  const weekday = new Date(S.today() + 'T12:00').getDay();
  for (const box of main().querySelectorAll<HTMLInputElement>('input[name="prep-weekday"]')) {
    if (Number(box.value) !== weekday) await user.click(box);
  }
  await typeInto(page().getByLabelText('Test date'), S.dayShift(S.today(), 4));
  await user.click(page().getByRole('button', { name: 'Create the plan' }));
  expect(main().querySelectorAll('.prep-days li')).toHaveLength(2);
  await go(`#/prep/cc2/${chapter.n}/test`);
  expect(session().items.length).toBeGreaterThan(0);
  expect(new Set(session().items.map((it) => it.lesson))).toEqual(new Set([topics[0]!.value]));
});
