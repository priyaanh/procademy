// Mistakes kept over time (items 154 to 167): when each was missed and in which set, fixed this week, notes and
// tags, sets to try again, the archive; then the Review page: every mistake, the calendar of what comes back, sorting
// and searching, a tag and a note, print and share, a quick round in relaxed mode, retry a set, spot the mistake,
// the weekly reminder, and bringing archived mistakes back.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Session } from '../../../src/core/engine.ts';
import { main, page, text, typeInto, user } from '../helpers/index.ts';
import { answerCurrent, byId, clearDevicePrefs, fresh, next, session } from '../helpers/player.ts';

const A = ACADEMY,
  E = ENGINE,
  S = STORE,
  V = VIEWS as typeof VIEWS & { _lastShare?: string };

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = main()) => root.querySelector<T>(sel);
const $$ = (sel: string) => [...main().querySelectorAll<HTMLElement>(sel)];
/** a set played through the engine: the questions bad() picks are revealed (missed), the rest answered right */
const drive2 = (s: Session, bad: (k: number) => boolean) => {
  s.items.forEach((it, k) => {
    if (bad(k)) E.reveal(s);
    else E.answer(s, it.q.type === 'choice' ? it.q.answerIndex : it.q.answer);
    E.next(s);
  });
  return E.finish(s);
};
const reviewOf = (x: { skill: string; seed: string | number }) =>
  E.start('review', { items: [{ skill: x.skill, seed: x.seed }] });

beforeAll(() => {
  clearDevicePrefs();
  S.reset();
  S.setProfile({ welcomed: true });
});
afterAll(() => {
  clearDevicePrefs();
  S.reset();
});

describe('mistakes kept over time', () => {
  beforeAll(() => {
    drive2(E.start('practice', { skillId: 'math7.add-negatives', seed: 'rs1' }), (k) => k < 2);
  });

  test('mistakes (155): each one knows its set, and a set with misses is kept to try again', () => {
    const ms = S.get().missed,
      set0 = (S.get().profile.missedSets || [])[0];
    expect(ms).toHaveLength(2);
    for (const x of ms) {
      expect(x.last).toBeTruthy();
      expect(x.set).toBe('rs1');
    }
    expect(set0).toBeTruthy();
    expect(set0!.seed).toBe('rs1');
    expect(set0!.miss).toBe(2);
    expect(set0!.n).toBe(7);
  });

  test('retry a set (155): the same seven questions, as a practice set that counts', () => {
    const again = E.retrySet('rs1');
    const seeds = (s: Session | null) => s!.items.map((it) => it.seed).join();
    expect(again!.kind).toBe('practice');
    expect(seeds(again)).toBe(seeds(E.start('practice', { skillId: 'math7.add-negatives', seed: 'rs1' })));
  });

  test('fixed this week (161): a mistake right twice is counted as fixed', () => {
    const first = S.get().missed[0]!;
    drive2(reviewOf(first), () => false);
    drive2(reviewOf(first), () => false);
    expect(S.get().missed).toHaveLength(1);
    expect(E.fixedSince()).toBe(1);
  });

  test('journal (156, 160): a note and a tag are kept with a mistake', () => {
    const seed = S.get().missed[0]!.seed;
    E.journal('math7.add-negatives', seed, { note: 'Look at the bigger size first.', why: 'unknown' });
    expect(E.journal('math7.add-negatives', seed)!.why).toBe('unknown');
    expect(E.journalAll()).toHaveLength(1);
  });

  test('archive (164): a mistake not missed again in 60 days moves to the archive', () => {
    S.addMissed('math7.circles', 'old1');
    S.get().missed.find((x) => x.seed === 'old1')!.t = Date.now() - 70 * 864e5;
    S.save();
    expect(E.archiveOld()).toBe(1);
    expect(S.get().missed.some((x) => x.seed === 'old1')).toBe(false);
    expect(S.get().profile.oldMistakes).toHaveLength(1);
  });
});

describe('the Review page', () => {
  let nMissed = 0;
  const findBox = () => page().getByRole('searchbox', { name: 'Search your mistakes' });
  const items = () => $$('.rv-item');

  beforeAll(async () => {
    const ids = [
      'math7.circles',
      'math7.percent-of',
      'math7.order-ops-negatives',
      'math7.unit-rate',
      'math7.circles',
      'math7.percent-of',
    ];
    ids.forEach((id, k) => {
      S.addMissed(id, `rp${k}`, k % 2 ? 'sign' : undefined);
      S.get().missed[0]!.t = Date.now() - (10 - k) * 3600e3;
    });
    S.save();
    S.setSkill('math7.circles', { level: 2, tries: 3, right: 2, due: S.dayShift(S.today(), 3) });
    await fresh('#/review');
    nMissed = S.get().missed.length;
  });

  test('review (161, 164): every mistake, fixed this week, and the archive folded away', () => {
    expect(items()).toHaveLength(nMissed);
    expect(byId('rv-archive')).toBeInTheDocument();
    expect(text($('.rv-stats'))).toMatch(/1 fixed this week|1\s*fixed this week/);
  });

  test('calendar (154): two weeks, with the day each skill comes back', () => {
    expect($$('.rv-cell')).toHaveLength(14);
    expect($(`[data-day="${S.dayShift(S.today(), 3)}"]`)).toHaveClass('has');
  });

  test('calendar (154, 163): a day lists its skills, and spaced review is explained in plain words', async () => {
    await user.click($(`[data-day="${S.dayShift(S.today(), 3)}"]`)!);
    expect(text(byId('rv-cal-list'))).toContain(COACH.text(A.skills['math7.circles']!.title));
    expect($('.rv-how-sr')!.textContent).toMatch(/3 days/);
  });

  test('sort (159): newest first, remembered', async () => {
    await user.click(
      within(page().getByRole('radiogroup', { name: 'Sort the mistakes' })).getByRole('radio', { name: 'Newest' }),
    );
    const firstFind = items()[0]!.dataset.find!,
      newest = S.get()
        .missed.slice()
        .sort((a, b) => (b.last || b.t) - (a.last || a.t))[0]!;
    expect($('.rv-flat')).toBeInTheDocument();
    expect(S.get().profile.reviewPrefs).toMatchObject({ sort: 'new' });
    expect(firstFind).toContain(COACH.text(A.question(newest.skill, newest.seed).prompt).toLowerCase().slice(0, 12));
  });

  test('search (165): the list narrows to matching mistakes', async () => {
    await typeInto(findBox(), 'circle');
    const vis = items().filter((li) => !li.hidden);
    expect(vis.length).toBeGreaterThanOrEqual(1);
    expect(vis.length).toBeLessThan(nMissed);
    for (const li of vis) expect(li.dataset.find).toContain('circle');
  });

  test('search (165): no match says so', async () => {
    await typeInto(findBox(), 'zzzz');
    expect(page().getByText('No mistakes match that.')).not.toHaveAttribute('hidden');
  });

  test('tag and note (156, 160): saved from the Review page', async () => {
    await user.click(
      within(page().getByRole('radiogroup', { name: 'Sort the mistakes' })).getByRole('radio', { name: 'By skill' }),
    );
    const it0 = items()[0]!;
    it0.querySelector('details')!.open = true;
    await user.click($('[data-why][data-v="careless"]', it0)!);
    const ta = $<HTMLTextAreaElement>('[data-note]', it0)!;
    await user.type(ta, 'Read the sign twice.');
    await user.tab(); // leaving the box saves the note (its change event)
    const jn = E.journalAll().find((e) => e.note === 'Read the sign twice.');
    expect(jn).toBeTruthy();
    expect(jn!.why).toBe('careless');
  });

  test('print (157): the mistakes as a worksheet, with an answer key', async () => {
    await user.click(page().getByRole('button', { name: 'Print as a worksheet' }));
    expect($$('.ws-q')).toHaveLength(nMissed);
  });

  describe('sharing', () => {
    // a browser with a clipboard and no share sheet: the text is copied
    const was = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const writeText = vi.fn(async (_: string) => {});
    beforeAll(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true }));
    afterAll(() => {
      if (was) Object.defineProperty(navigator, 'clipboard', was);
      else Reflect.deleteProperty(navigator, 'clipboard');
    });

    test('share (162): the mistakes as text for a parent or tutor, with notes', async () => {
      await fresh('#/review');
      await user.click(page().getByRole('button', { name: 'Share with a parent or tutor' }));
      await waitFor(() => expect(writeText).toHaveBeenCalled());
      const shared = V._lastShare ?? '';
      expect(shared).toMatch(/Right answer:/);
      expect(shared).toMatch(/Read the sign twice/);
      expect(shared).not.toMatch(/@/);
    });
  });

  test('quick round (166, 167): five mistakes, relaxed: the rule from the start, big hints, no timer', async () => {
    await user.click(page().getByRole('checkbox', { name: /Relaxed mode/ }));
    await user.click(page().getByRole('button', { name: 'Quick round: 5 mistakes' }));
    expect(session().kind).toBe('review');
    expect(session().items).toHaveLength(5);
    expect(session().title).toMatch(/Quick round/);
    expect($('.ex.relaxed .hints.big .rule-box')).toBeInTheDocument();
    expect(byId('opt-timer')).not.toBeInTheDocument();
    expect(typeof V.quickFive).toBe('function');
  });

  test('retry a set (155): Try it again starts the whole set', async () => {
    await fresh('#/review');
    await user.click(page().getAllByRole('button', { name: 'Try it again' })[0]!);
    expect(session().kind).toBe('practice');
    expect(session().items).toHaveLength(7);
  });

  describe('spot the mistake', () => {
    let missedBefore = 0;
    test('spot the mistake (145): a round from the Review page', async () => {
      await fresh('#/review');
      missedBefore = S.get().missed.length;
      await user.click(page().getByRole('button', { name: /^Spot the mistake/ }));
      expect(session().kind).toBe('spot');
      for (const it of session().items) expect(it.q.spot).toBeTruthy();
      expect($('.spot-steps li')).toBeInTheDocument();
    });

    test('spot the mistake (145): points, but a wrong pick isn’t added to Review', async () => {
      for (let k = 0; k < 12 && !$('.summary'); k++) {
        if (byId('next')) await next();
        else await answerCurrent(k % 2 === 0);
        if (byId('giveup') && $('.feedback.bad')) await user.click(byId('giveup')!);
      }
      expect($('.summary')).toBeInTheDocument();
      expect(S.get().missed).toHaveLength(missedBefore);
    });
  });

  describe('the reminder and the archive', () => {
    let rr: ReturnType<typeof V.reviewReminder>;
    test('reminder (158): once a week, on the day chosen, only with mistakes waiting', async () => {
      await fresh('#/review');
      await user.selectOptions(
        page().getByRole('combobox', { name: /A gentle reminder/ }),
        String(new Date().getDay()),
      );
      rr = V.reviewReminder();
      expect(rr).toBeTruthy();
      expect(rr!.text).toMatch(/waiting in Review/);
      expect(page().getByRole('button', { name: 'Add it to my calendar' })).toBeInTheDocument();
    });

    test('reminder (158): once seen, quiet for the rest of the day', () => {
      rr!.seen();
      expect(V.reviewReminder()).toBeFalsy();
    });

    test('archive (164): Bring them back returns them to Review', async () => {
      await user.click(page().getByRole('button', { name: 'Bring them back to Review', hidden: true }));
      expect(S.get().missed.some((x) => x.seed === 'old1')).toBe(true);
      expect(S.get().profile.oldMistakes || []).toHaveLength(0);
    });
  });
});
