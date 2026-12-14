// What search understands: a grade in the words, Spanish math words, CPM lesson numbers, misspelled course names,
// tools by what they do, math words, formulas, help, lesson text and tutor chats; suggestions while typing and
// popular topics for the grade, every one of which finds something.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { seventhGrader } from '../helpers/navigation.ts';

const A = ACADEMY,
  S = STORE;
/** the parts of search the old pages share through VIEWS (more than its typings say) */
const V = VIEWS as unknown as {
  gradeOf(q: string): { grade: number | null; rest: string };
  fixQuery(q: string): { q: string; es?: boolean };
  find(q: string): ReturnType<typeof VIEWS.find> & { text: { snip: string }[] };
  suggest(q: string): string[];
  popular(): { list: string[]; grade: string | null };
};

beforeAll(seventhGrader);

describe('search', () => {
  test('search: a grade in the words is understood', () => {
    expect(V.gradeOf('7th grade fractions').grade).toBe(7);
    expect(V.gradeOf('grade 5 volume').rest).toBe('volume');
    expect(V.gradeOf('seventh grade').grade).toBe(7);
    expect(V.gradeOf('fractions').grade).toBeNull();
  });

  test('search by grade: “7th grade fractions” finds 7th grade skills', () => {
    const f7 = V.find('7th grade fractions');
    expect(f7.skills.length).toBeGreaterThan(0);
    for (const id of f7.skills) expect(A.whereIs(id)!.course.grade, id).toBe(7);
    expect(f7.courses[0]?.id).toBe('math-7');
  });

  test('search: Spanish math words find the English ones', () => {
    expect(V.fixQuery('fracción').q).toBe('fraction');
    expect(V.fixQuery('fracción').es).toBeTruthy();
    expect(V.find('área de un círculo').skills).toContain('math7.circles');
  });

  test('search: a CPM lesson number finds that lesson, your own book first', () => {
    const f = V.find('3.1.2');
    expect(f.cpm[0]?.href).toBe('#/cpm/cc2/3.1.2');
    expect(f.numbered).toBeTruthy();
    expect(f.skills).toHaveLength(0);
  });

  test('search: Did you mean for a misspelled course name', () => {
    expect(V.find('algebar 2').guess?.id).toBe('algebra-2');
    expect(V.find('precalclus').guess?.id).toBe('precalculus');
    expect(V.find('algebra 2').guess).toBeFalsy();
    expect(V.find('fractions').guess).toBeFalsy();
  });

  test('search: tools found by what they do', () => {
    expect(V.find('convert inches to centimeters').tools.some((t) => t[0] === 'measure')).toBe(true);
    expect(V.find('roll dice').tools.some((t) => t[0] === 'chance')).toBe(true);
    expect(V.find('tell time').tools.some((t) => t[0] === 'clock')).toBe(true);
  });

  test('search: math words, formulas and help', () => {
    expect(V.find('hypotenuse').words.some((w) => w.id === 'hypotenuse')).toBe(true);
    expect(V.find('slope formula').formulas.some((f) => f[1] === 'Slope')).toBe(true);
    expect(V.find('streak').help.some((h) => h.href === '#/help/progress')).toBe(true);
  });

  test('search: inside lesson text, with the words marked', () => {
    const found = V.find('hypotenuse').text;
    expect(found.length).toBeGreaterThan(0);
    expect(found[0]!.snip).toMatch(/<mark>/);
  });

  describe('your tutor chats', () => {
    const KEY = 'procademy.chats.v1';
    let was: string | null = null;
    beforeAll(() => {
      was = localStorage.getItem(KEY);
      const chat = {
        id: 'tst1',
        title: 'Homework help',
        messages: [{ role: 'user', content: 'How do I find the hypotenuse of a right triangle?' }],
      };
      localStorage.setItem(KEY, JSON.stringify({ chats: [chat] }));
    });
    afterAll(() => {
      if (was == null) localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, was);
    });

    test('search: your tutor chats', () => {
      expect(V.find('hypotenuse').chats.some((c) => c.id === 'tst1')).toBe(true);
    });
  });

  test('search: suggestions while typing, and popular topics for the grade', () => {
    expect(V.suggest('fra')).toContain('fractions');
    expect(V.popular().grade).toBe('7th grade');
    expect(V.popular().list).toContain('Negative numbers');
  });

  test('search: every popular topic, for every grade, finds something', () => {
    const quiet: string[] = [];
    for (const g of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 'adult'] as const) {
      S.setProfile(g === 'adult' ? { adult: true, grade: null } : { adult: false, grade: g });
      for (const t of V.popular().list) {
        const f = V.find(t);
        if (!(f.skills.length + f.units.length + f.courses.length + f.tools.length + f.text.length))
          quiet.push(`${g}:${t}`);
      }
    }
    S.setProfile({ adult: false, grade: 7 });
    expect(quiet, 'popular topics that find nothing').toEqual([]);
  }, 120_000); // a few seconds of searches, longer on a busy computer
});
