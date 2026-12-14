// More courses: SAT and ACT style, competition math, personal finance, and coding and logic: in their bands with
// 20 to 30 skills, code shown as escaped text in a code block, money answers in whole cents, and their places on
// the Courses page.
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, text } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;

beforeAll(() => S.reset());

describe('the four courses', () => {
  test('more courses: all four load in their bands, with 20 to 30 skills each', () => {
    const want: Record<string, string> = {
      'sat-act': 'High school',
      'competition-math': 'Middle school',
      'personal-finance': 'High school',
      'coding-logic': 'Middle school',
    };
    for (const [id, band] of Object.entries(want)) {
      const c = A.courseById(id);
      expect(c, id).toBeTruthy();
      expect(c!.subject, id).toBe(band);
      expect(A.courseSkills(c!).length, id).toBeGreaterThanOrEqual(20);
      expect(A.courseSkills(c!).length, id).toBeLessThanOrEqual(30);
      for (const u of c!.units) expect(u.skills.length, `${id}/${u.id}`).toBeGreaterThanOrEqual(2);
    }
  });

  test('more courses: SAT/ACT has mixed test-style units, and both test-style courses name their grade', () => {
    expect(A.courseById('sat-act')!.units.filter((u) => /mixed/i.test(u.title)).length).toBeGreaterThanOrEqual(2);
    expect(A.courseById('sat-act')!.blurb).toMatch(/grade 11/);
    expect(A.courseById('competition-math')!.blurb).toMatch(/grade 7/);
  });

  test('more courses: code questions show the code as escaped text in a code block', () => {
    const cq = A.question('logic.trace-if', 'suite-1');
    const box = document.createElement('div');
    box.innerHTML = cq.prompt;
    const pre = box.querySelector('pre.code');
    expect(pre).not.toBeNull();
    expect(pre!.children).toHaveLength(0);
    expect(pre!.textContent).toMatch(/if /);
    expect(pre!.textContent).toMatch(/print\(/);
    expect(cq.prompt).toMatch(/&gt;|&lt;/);
  });

  test('more courses: personal finance money answers are whole cents', () => {
    const notCents: string[] = [];
    for (let k = 0; k < 40; k++)
      for (const sid of ['fin.sales-tax', 'fin.payroll', 'fin.credit-cards', 'fin.discounts']) {
        const q = A.question(sid, 'c' + k);
        const a = q.answer as number;
        if (q.type === 'number' && q.unit === '$' && Math.abs(a * 100 - Math.round(a * 100)) > 1e-6)
          notCents.push(`${sid} c${k}: ${a}`);
      }
    expect(notCents).toEqual([]);
  });
});

describe('on the Courses page and in the player', () => {
  test('more courses: the Courses page groups them by subject, and the Middle school and High school tabs still find them', async () => {
    const m = await go('#/courses');
    const band = (b: string) => m.querySelector<HTMLElement>(`.band-section[data-band="${b}"]`)!;
    const cardOf = (id: string) => m.querySelector(`a[href="#/course/${id}"]`)!.closest<HTMLElement>('.course-card')!;
    expect(band('area-prep').querySelector('a[href="#/course/competition-math"]')).not.toBeNull();
    expect(band('area-prep').querySelector('a[href="#/course/sat-act"]')).not.toBeNull();
    expect(band('area-money').querySelector('a[href="#/course/personal-finance"]')).not.toBeNull();
    expect(band('area-coding').querySelector('a[href="#/course/coding-logic"]')).not.toBeNull();
    expect(cardOf('competition-math').dataset.band).toBe('Middle school');
    expect(cardOf('coding-logic').dataset.band).toBe('Middle school');
    expect(cardOf('sat-act').dataset.band).toBe('High school');
    expect(cardOf('personal-finance').dataset.band).toBe('High school');
  });

  test('more courses: a code-reading question renders its code block in the player', async () => {
    await go('#/practice/logic.lists');
    const code = main().querySelector('.question pre.code');
    expect(code).not.toBeNull();
    expect(text(code)).toMatch(/nums = \[/);
  });
});
