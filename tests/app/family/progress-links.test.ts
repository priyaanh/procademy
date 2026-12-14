// Family and class: a learner's progress link carries a short, checked summary; opening it asks before adding them,
// an older link never replaces a newer one, Remove takes them off, and the report offers the link.
import { waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, returningLearner, user } from '../helpers/index.ts';

const S = STORE;
type Summary = NonNullable<ReturnType<typeof FAMILY.read>>;

let code = '',
  sum: Summary | null = null;

beforeAll(() => {
  S.reset();
  returningLearner();
  S.setProfile({ grade: 7, enrolled: ['math-7'], name: 'Priyaan' });
  localStorage.removeItem('procademy.vs.v1');
  localStorage.removeItem('procademy.family.v1');
  const t0 = S.today(),
    mon = S.dayShift(t0, -((new Date(t0 + 'T12:00').getDay() + 6) % 7));
  for (const k of [-7, -6, -5, -4, -2]) S.get().days[S.dayShift(mon, k)] = { q: 10, right: 8, pts: 0 };
  S.get().days[t0] = { q: 4, right: 4, pts: 0 };
  code = FAMILY.link().split('#/family/add/')[1]!;
  sum = FAMILY.read(code);
});

describe('a progress link', () => {
  test('family: a progress link carries a short, checked summary and nothing more', () => {
    expect(sum).not.toBeNull();
    expect(sum!.name).toBe('Priyaan');
    expect(sum!.grade).toBe(7);
    expect(sum!.week.q).toBe(4);
    expect(sum!.courses[0]!.id).toBe('math-7');
    expect(sum!.next.length).toBeGreaterThan(0);
    expect(Object.keys(JSON.parse(DRAW.decode(code)!) as object).sort()).toEqual(
      'counts,courses,gm,goal,grade,id,last,min,name,next,slips,streak,t,today,ups,v,w7,week'.split(','),
    );
  });

  test('family: a link with impossible numbers is refused', () => {
    const forged = { ...sum!, courses: [{ id: 'nope', pct: 50 }], week: { days: 9, q: 1, right: 0 } };
    expect(FAMILY.read(DRAW.encode(JSON.stringify(forged)))).toBeNull();
  });
});

describe('the Family and class page', () => {
  test('family: opening a progress link asks before adding', async () => {
    await go('#/family/add/' + code);
    expect(page().getByRole('heading', { level: 1, name: 'Add Priyaan’s progress?' })).toBeInTheDocument();
  });

  test('family: the page shows learners on this device and those who shared a link', async () => {
    await user.click(page().getByRole('button', { name: 'Add to Family and class' }));
    await waitFor(() => expect(location.hash).toBe('#/family'));
    await waitFor(() => expect(page().getByRole('heading', { name: 'Shared with you' })).toBeInTheDocument());
    expect(FAMILY.shared()).toHaveLength(1);
    expect(main().querySelectorAll('.fam-card').length).toBeGreaterThanOrEqual(2);
  });

  test('family: an older link doesn’t replace a newer one', () => {
    expect(FAMILY.add({ ...sum!, t: sum!.t - 1000 })).toBeFalsy();
    expect(FAMILY.shared()).toHaveLength(1);
  });

  test('family: Remove takes a learner off', async () => {
    const shared = page().getByRole('heading', { name: 'Shared with you' }).parentElement!.nextElementSibling!;
    await user.click(within(shared as HTMLElement).getByRole('button', { name: 'Remove' }));
    expect(FAMILY.shared()).toHaveLength(0);
  });

  test('family: the report offers a progress link for a parent or teacher', async () => {
    await go('#/report');
    expect(page().getByRole('button', { name: 'Copy my progress link' })).toBeInTheDocument();
  });
});
