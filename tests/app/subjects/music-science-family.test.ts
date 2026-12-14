// Music, science and family: the music theory and science courses, the science lab (384), the piano practice log,
// metronome and note flashcards, the merit badge tracker, and the family calendar, with the account copy merging them
// entry by entry.
import { fireEvent, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, tick, typeInto, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;
const out = () => text(main().querySelector('#lab-out'));

beforeAll(() => {
  S.reset();
});
afterAll(() => {
  S.reset();
});

describe('the music theory and science courses', () => {
  const mc = A.courseById('music-theory')!,
    sc = A.courseById('science')!;

  test('music: a music theory course for piano learners, under its own subject', () => {
    expect(mc).toBeTruthy();
    expect(mc.area).toBe('music');
    expect(A.courseSkills(mc).length).toBeGreaterThanOrEqual(18);
    expect(A.courseSkills(mc).every((id) => A.skills[id] && id.startsWith('mus.'))).toBe(true);
  });

  test('music: notes on both staffs, rhythm and time signatures, key signatures, scales, intervals and chords', () => {
    for (const id of [
      'mus.treble-notes',
      'mus.bass-notes',
      'mus.ledger-notes',
      'mus.note-values',
      'mus.time-signatures',
      'mus.key-signatures',
      'mus.major-scales',
      'mus.interval-quality',
      'mus.triads',
      'mus.chord-names',
    ])
      expect(A.courseSkills(mc)).toContain(id);
  });

  test('music: notes drawn on a staff and read by letter, checked against the lines and spaces', () => {
    const tq = A.question('mus.treble-notes', 'cm-1');
    const p = tq.params as { kind?: string; q: number };
    expect(tq.prompt).toMatch(/<svg[^>]*mus-staff/);
    for (const c of tq.choices!) expect(c).toMatch(/^[A-G]$|^[A-G]+$/);
    if (p.kind !== 'word') expect(MUSIC.TREBLE_READ[p.q + 6]).toBe(tq.answer);
  });

  test('science: units, density, speed, forces, energy, circuits, Punnett squares, the periodic table, formulas and states of matter', () => {
    expect(sc).toBeTruthy();
    expect(sc.area).toBe('science');
    for (const id of [
      'sci.metric-units',
      'sci.density',
      'sci.speed',
      'sci.net-force',
      'sci.kinetic-energy',
      'sci.ohms-law',
      'sci.punnett-squares',
      'sci.periodic-table',
      'sci.counting-atoms',
      'sci.states-of-matter',
    ])
      expect(A.courseSkills(sc)).toContain(id);
  });

  test('science: answers carry their unit; atoms are counted two ways, and every equation in the bank balances', () => {
    for (const id of ['sci.ohms-law', 'sci.density', 'sci.speed', 'sci.weight']) {
      const q = A.question(id, 'cm-2');
      if (q.type === 'number') expect(q.unit, id).toBeTruthy();
    }
    expect(SCIENCE.spellOut('Al2(SO4)3').O).toBe(12);
    expect(SCIENCE.atoms('Ca(OH)2').H).toBe(2);
    expect(SCIENCE.EQS.every(SCIENCE.balanced)).toBe(true);
  });

  test('courses: Music and Science subjects, each with its course', async () => {
    const m = await go('#/courses');
    expect(m.querySelector('[data-subject="music"]')).toBeInTheDocument();
    expect(m.querySelector('[data-subject="science"]')).toBeInTheDocument();
    expect(m.querySelector('.band-section[data-band="area-music"] .course-card')).toBeInTheDocument();
    expect(m.querySelector('.band-section[data-band="area-science"] .course-card')).toBeInTheDocument();
  });

  test('music lessons: staffs drawn in the lesson, with Play buttons for the chords', async () => {
    const m = await go('#/skill/mus.triads');
    expect(m.querySelector('.learn .mus-play[data-together]')).toBeInTheDocument();
    expect(m.querySelector('.learn svg.mus-staff')).toBeInTheDocument();
  });
});

describe('the science lab', () => {
  test('lab (384): seven experiments; sink or float starts with a block that floats', async () => {
    await go('#/lab/density');
    const pick = within(page().getByRole('navigation', { name: 'Experiments' }));
    expect(pick.getAllByRole('link')).toHaveLength(7);
    expect(pick.getAllByRole('link').find((a) => a.getAttribute('aria-current') === 'page')).toHaveAttribute(
      'href',
      '#/lab/density',
    );
    expect(out()).toMatch(/floats/);
  });

  test('lab: more mass in the same volume sinks, with the density worked out', async () => {
    fireEvent.input(page().getByRole('slider', { name: /^Mass/ }), { target: { value: '300' } });
    await tick(5);
    expect(out()).toMatch(/sinks/);
    expect(out()).toMatch(/3\.75 g\/cm³/);
  });

  test('lab: the circuit’s current from Ohm’s law (9 V across 10 Ω and 20 Ω in series)', async () => {
    await go('#/lab/circuit');
    expect(out()).toMatch(/0\.3 A/);
  });

  test('lab: in parallel the branch currents add (0.9 A + 0.45 A)', async () => {
    await user.click(
      within(page().getByRole('radiogroup', { name: 'Wiring' })).getByRole('radio', { name: 'Parallel' }),
    );
    await tick(5);
    expect(out()).toMatch(/1\.35 A/);
  });

  test('lab: in parallel, taking one bulb out leaves the other on', async () => {
    await user.click(page().getByRole('button', { name: 'Take out bulb 1' }));
    await tick(5);
    expect(out()).toMatch(/stays on/);
    await user.click(page().getByRole('button', { name: 'Put bulb 1 back' }));
    await user.click(within(page().getByRole('radiogroup', { name: 'Wiring' })).getByRole('radio', { name: 'Series' }));
  });

  test('lab: breeding 100 offspring beside the Punnett square', async () => {
    await go('#/lab/genetics');
    await user.click(page().getByRole('button', { name: 'Breed 100' }));
    await tick(5);
    const m = main() as HTMLElement & { __lab?: { state: { dom: number; rec: number } } };
    expect(m.__lab!.state.dom + m.__lab!.state.rec).toBe(100);
    expect(m.querySelector('.sci-punnett')).toBeInTheDocument();
    await user.click(page().getByRole('button', { name: 'Reset' }));
  });

  test('lab: the race’s catch-up time, and a push smaller than friction moves nothing', () => {
    const race = LAB.motion.result({ va: 5, vb: 3.5, head: 20, t: 0 } as Parameters<typeof LAB.motion.result>[0]),
      cart = LAB.forces.result({ push: 30, fric: 40, mass: 10, t: 2 } as Parameters<typeof LAB.forces.result>[0]);
    expect(Math.abs(race.catchT! - 20 / 1.5)).toBeLessThan(1e-9);
    expect(race.ta).toBe(20);
    expect(cart.net).toBe(0);
    expect(cart.a).toBe(0);
  });
});

describe('the piano helpers', () => {
  beforeAll(() => {
    S.reset();
  });

  test('piano log: minutes and pieces for a day, the week’s total, a streak, and the week as text for a teacher', () => {
    PIANO.save(S.today(), { min: 25, pieces: 'Minuet in G, scales in D major', note: 'Left hand slower' });
    PIANO.addMinutes(S.today(), 5);
    const wk = PIANO.week();
    expect(PIANO.log()[S.today()]!.min).toBe(30);
    expect(PIANO.log()[S.today()]!.pieces).toHaveLength(2);
    expect(wk.total).toBe(30);
    expect(wk.practiced).toBe(1);
    expect(PIANO.streak()).toBe(1);
    expect(PIANO.weekText()).toMatch(/30 minutes on 1 day/);
  });

  test('piano log: the form, the week’s bars, and tabs for the three piano tools', async () => {
    const m = await go('#/piano');
    const tabs = within(page().getByRole('navigation', { name: 'Piano tools' }));
    expect(page().getByRole('spinbutton', { name: 'Minutes' })).toBeInTheDocument();
    expect(m.querySelector('svg.pn-week')).toBeInTheDocument();
    expect(m.querySelector('.pn-stats')).toHaveTextContent(/30/);
    expect(tabs.getAllByRole('link').some((a) => a.getAttribute('href') === '#/metronome')).toBe(true);
    expect(tabs.getAllByRole('link').some((a) => a.getAttribute('href') === '#/piano/cards')).toBe(true);
  });

  test('piano log: saving a day again changes it, kept with the learner’s profile', async () => {
    await typeInto(page().getByRole('spinbutton', { name: 'Minutes' }), '40');
    await user.click(page().getByRole('button', { name: /^Save/ }));
    await tick(10);
    expect(PIANO.log()[S.today()]!.min).toBe(40);
    expect((S.get().profile.piano as { log: Record<string, { t: number }> }).log[S.today()]!.t).toBeGreaterThan(0);
  });

  test('metronome: clicks scheduled ahead on the audio clock, exactly 0.6 s apart at 100 beats per minute, counting 1, 2, 3', async () => {
    // a stand-in audio clock: every click must land exactly on the beat grid
    const fake = {
      currentTime: 0,
      destination: {},
      createOscillator: () => ({ type: '', frequency: { value: 0 }, connect() {}, start() {}, stop() {} }),
      createGain: () => ({
        gain: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
      }),
    };
    PIANO.useAudio(fake as unknown as Parameters<typeof PIANO.useAudio>[0]);
    const m = await go('#/metronome');
    const MT = PIANO.MET;
    MT.bpm = 100;
    MT.beats = 3;
    MT.sub = 1;
    PIANO.metStart();
    const first = MT.queue[0]!.time;
    for (let k = 0; k < 400; k++) {
      fake.currentTime += 0.0371;
      PIANO.schedule();
    }
    const beatsOf = (t: number) => (t - first) / 0.6;
    const onGrid = MT.queue.every((q) => Math.abs(beatsOf(q.time) - Math.round(beatsOf(q.time))) < 1e-6);
    const counted = MT.queue.every((q) => q.beat === Math.round(beatsOf(q.time)) % 3);
    const nextOnGrid = Math.abs(MT.nextTime - first - MT.step * 0.6) < 1e-6;
    PIANO.metStop();
    PIANO.useAudio(null);
    expect(onGrid).toBe(true);
    expect(nextOnGrid).toBe(true);
    expect(counted).toBe(true);
    expect(MT.step).toBeGreaterThan(20);
    expect(PIANO.tempoWord(100)[1]).toBe('Andante');
    expect(m.querySelectorAll('#mt-dots .mt-dot').length).toBeGreaterThanOrEqual(1);
  });

  describe('note flashcards', () => {
    type Cards = {
      note(): { L: number };
      current(): { id: string };
      state(): { right: number };
    };
    const cards = () => (main() as HTMLElement & { __cards?: Cards }).__cards!;
    const letter = (l: string) =>
      within(main().querySelector<HTMLElement>('#nc-ans')!).getByRole('button', { name: l });

    test('note cards: the right letter scores, and that note moves up a box', async () => {
      await go('#/piano/cards');
      await user.click(page().getByRole('button', { name: 'Start' }));
      await tick(10);
      const nc = cards();
      await user.click(letter('CDEFGAB'[nc.note().L]!));
      const piano = S.get().profile.piano as { cards: Record<string, { box: number; miss: number }> };
      expect(nc.state().right).toBe(1);
      expect(piano.cards[nc.current().id]!.box).toBe(1);
    });

    test('note cards: a wrong letter is marked, with a reminder of the lines and spaces', async () => {
      // the next note comes up by itself a moment after a right answer
      await expect.poll(() => text(main().querySelector('#nc-say')), { timeout: 3000 }).toBe('');
      const nc = cards();
      const id2 = nc.current().id;
      await user.click(letter('CDEFGAB'[(nc.note().L + 1) % 7]!));
      const piano = S.get().profile.piano as { cards: Record<string, { box: number; miss: number }> };
      expect(piano.cards[id2]!.miss).toBe(1);
      expect(piano.cards[id2]!.box).toBe(0);
      expect(main().querySelector('#nc-say')).toHaveTextContent(/Try again/);
    });

    test('note cards: both staffs with ledger lines, and middle C in both places', () => {
      expect(PIANO.deck({ clef: 'both', range: 'ledger' } as Parameters<typeof PIANO.deck>[0])).toHaveLength(38);
      expect(PIANO.midiOf(PIANO.noteOf('treble', -2))).toBe(60);
      expect(PIANO.midiOf(PIANO.noteOf('bass', 10))).toBe(60);
    });
  });
});

describe('the merit badge tracker', () => {
  beforeAll(() => {
    S.reset();
  });

  test('merit badges: pasted requirements keep their numbers, and wrapped lines join up', () => {
    const reqs = SCOUTS.parse(
      '1. Do the following:\n  a. Explain one thing.\n  b. Show another\n  thing over two lines.\n2) Swim 50 yards\n50 yards is a long way.\nRequirement 3: Talk to your counselor.',
    );
    expect(reqs.map((r) => r.label).join()).toBe('1,1a,1b,2,3');
    expect(reqs[2]!.text).toBe('Show another thing over two lines.');
    expect(reqs[3]!.text).toBe('Swim 50 yards 50 yards is a long way.');
  });

  test('merit badges: a badge is added with its requirements and counselor', async () => {
    await go('#/scouts');
    await typeInto(page().getByRole('textbox', { name: 'Badge name' }), 'Camping');
    await typeInto(page().getByRole('textbox', { name: /^Counselor/ }), 'Ms. Diaz');
    await typeInto(
      page().getByRole('textbox', { name: /^Requirements/ }),
      '1. Do the following:\n  a. Explain one thing.\n  b. Show another thing.\n2. Make a plan.',
    );
    await user.click(page().getByRole('button', { name: 'Add the badge' }));
    await tick(80);
    const bd = SCOUTS.badges()[0]!;
    expect(SCOUTS.badges()).toHaveLength(1);
    expect(bd.name).toBe('Camping');
    expect(bd.counselor).toBe('Ms. Diaz');
    expect(main().querySelectorAll('.sc-r')).toHaveLength(4);
    expect(location.hash).toBe('#/scouts/' + bd.id);
  });

  test('merit badges: a tick saves today’s date, and the badge copies as text for the counselor', async () => {
    const id = SCOUTS.badges()[0]!.id;
    await user.click(page().getByRole('checkbox', { name: /Explain one thing/ }));
    await tick(10);
    const bd2 = SCOUTS.badge(id)!;
    expect(SCOUTS.progress(bd2).n).toBe(1);
    expect(bd2.reqs![1]!.done).toBe(S.today());
    expect(SCOUTS.asText(bd2)).toMatch(/\[x\] 1a\. Explain one thing\./);
    expect(SCOUTS.asText(bd2)).toMatch(/Counselor: Ms\. Diaz/);
  });

  test('merit badges: editing the requirements keeps the ticks', () => {
    const bd2 = SCOUTS.badge(SCOUTS.badges()[0]!.id)!;
    expect(
      SCOUTS.reparse(
        bd2.reqs!,
        '1. Do the following:\n a. Explain one thing.\n b. Show another thing.\n c. A new part.\n2. Make a plan.',
      )[1]!.done,
    ).toBe(S.today());
  });
});

describe('the family calendar', () => {
  beforeAll(() => {
    S.reset();
    CALENDAR.save(null, {
      title: 'Piano lesson',
      kind: 'lesson',
      date: '2026-01-06',
      time: '16:30',
      dur: 45,
      repeat: 'weekly',
      days: [2],
      until: '2026-03-31',
      skip: ['2026-01-20'],
    });
  });

  test('calendar: a weekly lesson on its weekday, but not on a skipped week or after it ends', () => {
    const ce = CALENDAR.events()[0]!;
    expect(CALENDAR.occurs(ce, '2026-01-13')).toBe(true);
    expect(CALENDAR.occurs(ce, '2026-01-20')).toBe(false);
    expect(CALENDAR.occurs(ce, '2026-01-14')).toBe(false);
    expect(CALENDAR.occurs(ce, '2026-04-07')).toBe(false);
  });

  test('calendar: a phone calendar file with a weekly rule, a skipped week and short lines', () => {
    const ical = CALENDAR.ics([CALENDAR.events()[0]!]);
    expect(ical).toMatch(/RRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20260331T235959/);
    expect(ical).toMatch(/EXDATE:20260120T163000/);
    expect(ical).toMatch(/DTSTART:20260106T163000/);
    expect(ical).toMatch(/DTEND:20260106T171500/);
    for (const line of ical.split('\r\n')) expect(line.length).toBeLessThanOrEqual(75);
  });

  test('calendar: a month view from Sunday, with the lesson every Tuesday but the skipped one', async () => {
    const m = await go('#/calendar/2026-01');
    expect(m.querySelectorAll('.cal-day').length % 7).toBe(0);
    expect(m.querySelectorAll('.cal-day:not(.out) .k-lesson')).toHaveLength(3);
    expect(m.querySelector('.cal-wd span')).toHaveTextContent(/^Sun$/);
  });

  test('calendar: adding an event shows it on its day', async () => {
    await user.click(page().getByRole('button', { name: 'Add to the calendar' }));
    await tick(5);
    await typeInto(page().getByRole('textbox', { name: 'What' }), 'Troop meeting');
    fireEvent.input(page().getByLabelText('Day'), { target: { value: '2026-01-15' } });
    fireEvent.input(page().getByLabelText(/^Time/), { target: { value: '19:00' } });
    await user.click(page().getByRole('button', { name: 'Add it' }));
    await tick(10);
    expect(CALENDAR.events()).toHaveLength(2);
    expect(CALENDAR.on('2026-01-15')[0]!.title).toBe('Troop meeting');
    expect(main().querySelector('#cal-side')).toHaveTextContent(/Troop meeting/);
  });

  test('calendar: the day shows piano practice from the practice log', () => {
    PIANO.save(S.today(), { min: 20, pieces: ['Scales'] });
    expect(CALENDAR.known(S.today()).some((k) => k.k === 'piano' && /20 min/.test(k.text))).toBe(true);
  });
});

test('account: the piano log, badges and calendar merge entry by entry, the newer edit winning', () => {
  const a1 = S.blank(),
    b1 = S.blank();
  type Extra = { calendar?: unknown; piano?: unknown; scouts?: unknown };
  Object.assign(a1.profile as Extra, {
    calendar: {
      events: { x: { title: 'Old', date: '2026-01-01', t: 1 }, y: { title: 'Only here', date: '2026-01-02', t: 5 } },
    },
    piano: { log: { '2026-01-01': { min: 10, t: 3 } }, goal: 30 },
  });
  Object.assign(b1.profile as Extra, {
    calendar: { events: { x: { title: 'New', date: '2026-01-01', t: 9 }, z: { gone: true, t: 7 } } },
    piano: { log: { '2026-01-02': { min: 15, t: 4 } } },
    scouts: { badges: { q: { name: 'Cooking', reqs: [], t: 2 } } },
  });
  const mg = ACCOUNT.merge(a1, b1).profile as unknown as {
    calendar: { events: Record<string, { title?: string; gone?: boolean }> };
    piano: { log: Record<string, { min: number }> };
    scouts: { badges: Record<string, { name: string }> };
  };
  expect(mg.calendar.events.x!.title).toBe('New');
  expect(mg.calendar.events.y!.title).toBe('Only here');
  expect(mg.calendar.events.z!.gone).toBe(true);
  expect(mg.piano.log['2026-01-01']!.min).toBe(10);
  expect(mg.piano.log['2026-01-02']!.min).toBe(15);
  expect(mg.scouts.badges.q!.name).toBe('Cooking');
});

test('tools: the piano log, metronome, note flashcards, science lab, merit badge tracker and family calendar', async () => {
  const m = await go('#/tools');
  for (const h of ['#/piano', '#/metronome', '#/piano/cards', '#/lab', '#/scouts', '#/calendar'])
    expect(m.querySelector(`a.tool[href="${h}"]`), h).toBeInTheDocument();
});
