// Hints and explanations (items 136 to 153): reading an answer (x = 5, units, ½, a decimal comma), tips in the
// format to use, the coach naming a slip, building hints (the rule, the lesson paragraph a step uses, simpler words,
// pictures, spot the mistake); then the player: the rule first, the learner's own answer in the hints, simpler
// words, the lesson, a picture, a worked example beside the question, kinder words, word problems, units and
// fractions, why a choice is wrong, feedback in Spanish or Hindi, and why does that work.
import { within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import type { Question } from '../../../src/core/types.ts';
import { main, page, text, user } from '../helpers/index.ts';
import {
  byId,
  checkButton,
  clearDevicePrefs,
  current,
  devicePrefs,
  fresh,
  next,
  playerPrefs,
  session,
  typeAndCheck,
} from '../helpers/player.ts';

const A = ACADEMY,
  E = ENGINE,
  S = STORE;

/** a number question made by hand */
const numQ = (answer: number, prompt: string, hints?: string[], extra?: Partial<Question>): Question => ({
  type: 'number',
  answer,
  prompt,
  hints: hints ?? ['First step.', 'Second step.', 'The answer.'],
  ...extra,
});
/** a question with only what the readers look at */
const q = (o: Partial<Question>) => o as Question;
const $ = <T extends Element = HTMLElement>(sel: string) => main().querySelector<T>(sel);
const $$ = (sel: string) => [...main().querySelectorAll<HTMLElement>(sel)];
/** the player's verdict title (Correct, Not quite…) */
const verdict = () => text($('.vd-title'));

const ptq: Question = {
  type: 'choice',
  prompt: '<p>Which point is it?</p>',
  choices: ['(3, 5)', '(5, 3)', '(3, −5)', '(2, 5)'],
  answerIndex: 0,
  answer: '(3, 5)',
  hints: ['Look at the x-coordinate.', 'The point is (3, 5).'],
};
const exq: Question = {
  type: 'choice',
  prompt: '<p>Expand 3(x + 2).</p>',
  choices: ['3x + 6', '3x + 2', 'x + 6'],
  answerIndex: 0,
  answer: '3x + 6',
  hints: ['a'],
};

beforeAll(() => {
  clearDevicePrefs();
  S.reset();
  S.setProfile({ welcomed: true });
});

describe('reading an answer, and tips in the format to use', () => {
  test('answers (148): x = 5, a unit after the number and ½ are read; a decimal comma is pointed out', () => {
    expect(E.readAnswer(q({ type: 'number' }), 'x = 5').input).toBe('5');
    expect(E.readAnswer(q({ type: 'number', unit: 'cm' }), '12 cm').input).toBe('12');
    expect(E.readAnswer(q({ type: 'number' }), '1½').input).toBe('1 1/2');
    expect(E.readAnswer(q({ type: 'number' }), '2,5').stop).toMatch(/point/);
  });

  test('units (149): a wrong unit is called out plainly (cm for cm², minutes for hours); 3x4 is not a unit', () => {
    expect(E.readAnswer(q({ type: 'number', answer: 12, unit: 'cm²' }), '12 cm').stop).toMatch(/square units/);
    expect(E.readAnswer(q({ type: 'number', unit: 'hours' }), '3 minutes').stop).toMatch(/hours/);
    expect(E.readAnswer(q({ type: 'number' }), '3x4').input).toBe('3x4');
  });

  test('format tips (148): words, two numbers, an expression and letters each get the format to use', () => {
    expect(E.formatTip(q({}), 'seven')).toMatch(/digits/);
    expect(E.formatTip(q({}), '3 4')).toMatch(/space between two numbers/);
    expect(E.formatTip(q({}), '3*4')).toMatch(/one number/);
    expect(E.formatTip(q({ unit: 'cm' }), 'abc12')).toMatch(/beside the box/);
  });

  test('simplify (151): an unsimplified fraction gets a nudge; a simple one doesn’t', () => {
    expect(E.simplifyNote(q({ prompt: 'Add.' }), '6/8')).toMatch(/simplifies to <b>3\/4<\/b>/);
    expect(E.simplifyNote(q({ prompt: 'Give it in simplest form.' }), '1 4/8')).toMatch(/asks for simplest form/);
    expect(E.simplifyNote(q({}), '3/4')).toBe('');
  });
});

describe('the coach', () => {
  test('units (149): an answer left in meters when centimeters were asked is named', () => {
    const d = COACH.diagnose(
      numQ(250, 'A ribbon is 2.5 m long. How long is it in centimeters?', ['a', 'b'], { unit: 'cm' }),
      '2.5',
    );
    expect(d?.kind).toBe('unit');
  });

  test('rounding (150): close answers get exact rounding guidance, never the answer', () => {
    expect(COACH.diagnose(numQ(3.14, 'Round it to the nearest hundredth.'), '3.142')?.msg).toMatch(/nearest hundredth/);
    expect(COACH.diagnose(numQ(3.14, 'Find it.', ['a', 'b'], { tolerance: 0.005 }), '3.16')?.msg).toMatch(/very end/);
    expect(COACH.diagnose(numQ(3.14, 'Round it.'), '3.142')?.msg).not.toMatch(/3\.14/);
  });

  test('wrong choices (137): a point, an expression and an order each say why; with the question open nothing gives the answer away', () => {
    expect(COACH.whyChoice(ptq, 1)).toMatch(/swapped/);
    expect(COACH.whyChoice(ptq, 2)).toMatch(/wrong sign/);
    expect(COACH.whyChoice(exq, 1)).toMatch(/x = 2.*8.*12/);
    expect(COACH.whyChoice(exq, 1, true)).not.toMatch(/12/);
    const order = q({
      type: 'choice',
      prompt: 'Put them in order.',
      choices: ['2, 5, 7', '5, 2, 7'],
      answerIndex: 0,
      answer: '2, 5, 7',
      hints: ['a'],
    });
    expect(COACH.whyChoice(order, 1)).toMatch(/comes before/);
  });

  test('your answer (136): an answer that matches a step says so', () => {
    const ab = COACH.aboutAnswer(
      numQ(5, 'Solve 2x + 3 = 13.', ['Subtract 3 from both sides: 2x = 10.', 'Divide by 2: x = 5.']),
      '10',
    );
    expect(ab).toBeTruthy();
    expect(ab!.step).toBe(0);
    expect(ab!.line).toMatch(/step 1 ends/);
  });
});

describe('building hints', () => {
  test('rule (141) and lesson link (142): a skill’s rule comes from its lesson, and a step finds the paragraph it uses', () => {
    const lf = E.lessonFor('math7.add-negatives', A.question('math7.add-negatives', 'h1').hints[0]);
    expect(E.ruleOf('math7.add-negatives')).toMatch(/Same signs/);
    expect(lf).toBeTruthy();
    expect(lf!.html).toMatch(/sign/i);
    expect(E.lessonFor('math7.add-negatives', 'Zebra quantum.')).toBeFalsy();
  });

  test('simpler (139): hard words get a meaning, long sentences split, and the math markup is untouched', () => {
    const simp = E.simpler('Multiply the numerator by 3; therefore the fraction is <b>equivalent</b>.');
    const frac = '<span class="frac"><span class="num">3</span><span class="den">4</span></span>';
    expect(simp).toMatch(/numerator \(the top number\)/);
    expect(simp).toMatch(/<br>So/);
    expect(simp).toMatch(/<b>equivalent/);
    expect(E.simpler(frac)).toBe(frac);
  });

  test('pictures (140): a number line, an area model, fraction bars and a percent bar, only when they fit the answer', () => {
    const mk = (prompt: string, answer: number) => E.model(numQ(answer, prompt, ['a']));
    expect(mk('Add.<div class="big">−4 + (−3) = ?</div>', -7)?.kind).toBe('line');
    expect(mk('Multiply. 34 × 7', 238)?.kind).toBe('area');
    expect(mk(`Add. ${M.frac(1, 4)} + ${M.frac(1, 2)}`, 0.75)?.kind).toBe('bars');
    expect(mk('What is 20% of 160?', 32)?.kind).toBe('percent');
    expect(mk('Multiply. 34 × 7', 200)).toBeFalsy();
    expect(mk('Multiply. 34 × 7', 238)?.svg).toMatch(/<svg/);
  });

  test('spot the mistake (145): exactly one step is wrong, and the same seed makes the same question', () => {
    const sq1 =
      E.spotQuestion('math7.order-ops-negatives', 'sp1') || E.spotQuestion('math7.order-ops-negatives', 'sp2');
    expect(sq1).toBeTruthy();
    const steps = [...new DOMParser().parseFromString(sq1!.prompt, 'text/html').querySelectorAll('.spot-steps li')];
    const n = (t: string) => Number(t.replace(/[()]/g, '').replace('−', '-'));
    const ops: Record<string, (a: number, b: number) => number> = {
      '+': (a, b) => a + b,
      '−': (a, b) => a - b,
      '×': (a, b) => a * b,
      '÷': (a, b) => a / b,
    };
    const wrongSteps = steps.filter((li) => {
      const mm = /(\(?[−-]?\d+\)?) ([+−×÷]) (\(?[−-]?\d+\)?) = ([−-]?\d+)/.exec(
        (li.textContent ?? '').replace(/<[^>]*>/g, ''),
      );
      return mm ? ops[mm[2]!]!(n(mm[1]!), n(mm[3]!)) !== n(mm[4]!) : false;
    });
    expect(sq1!.type).toBe('choice');
    sq1!.choices!.forEach((c, k) => expect(c).toBe(`Step ${k + 1}`));
    expect(wrongSteps).toHaveLength(1);
    expect(JSON.stringify(E.spotQuestion('math7.order-ops-negatives', sq1!.seed!))).toBe(JSON.stringify(sq1));
  });
});

describe('the player: the rule first, your answer in the hints, each step in turn, the lesson, a picture', () => {
  let q0: Question;
  /** the lesson paragraph the first step uses, when it isn't the rule already shown in the nudge */
  const lessonBeyondRule = () =>
    E.lessonFor('math7.add-negatives', current().q.hints[0], E.ruleOf('math7.add-negatives'));
  beforeAll(async () => {
    S.reset();
    S.setProfile({ welcomed: true, player: playerPrefs({ pad: false }) });
    await fresh('#/practice/math7.add-negatives');
    for (let k = 0; !q0?.answer; k++) q0 = A.question('math7.add-negatives', `bh-${k}`);
    session().items[0]!.q = q0;
  });

  test('sign (152): a sign slip marks the signs in the question and in the answer', async () => {
    await typeAndCheck(String(-q0.answer));
    expect($('.coach-note .sign-show mark')).toBeInTheDocument();
    expect($('.question mark.sign-hl')).toBeInTheDocument();
    expect($('#ans')).toHaveClass('sign-off');
    expect(verdict()).toMatch(/Not quite/);
  });

  test('rule (141): the free first rung is the skill’s rule, in a colored box', async () => {
    await user.click(byId('hint')!);
    const box = $('.hint.nudge.rule-box');
    expect(box).toBeInTheDocument();
    expect(text(box!.querySelector('.hn'))).toMatch(/the rule/i);
    expect(box).toHaveTextContent(/Same signs/);
    expect(box).toHaveClass('hint-in');
  });

  test('your answer (136): the hints show the learner’s own answer', async () => {
    await user.click(byId('hint')!);
    expect($('.your-ans')).toBeInTheDocument();
    expect(text($('.your-ans b'))).toBe(String(-q0.answer));
  });

  test('your answer (136) and animation (138): it says what the answer shows, and the new step animates in', () => {
    expect($('.your-ans')).toHaveTextContent(/sign/);
    expect($('.hints .hint:not(.nudge).hint-in')).toBeInTheDocument();
  });

  // whether this step has words to simplify depends on the question: one test for each case, as the suite had
  test('simpler (139): Say it more simply rewrites the step on the device, and nothing animates again', async () => {
    const plainB = $('[data-plain]');
    const step = () => text($('.hint:not(.nudge) .hint-body'));
    if (!plainB) {
      expect(E.simpler(current().q.hints[0])).toBe(current().q.hints[0]);
      return;
    }
    const before = step();
    await user.click(plainB);
    expect(step()).not.toBe(before);
    expect($('[data-plain]')).toHaveTextContent(/Show the original/);
    expect($('.hint-in')).not.toBeInTheDocument();
  });

  test('simpler (139): (this step had nothing to simplify)', () => {
    // either the step was offered in simpler words (above), or simpler words would change nothing in it
    const step = current().q.hints[0]!;
    if ($('[data-plain]')) expect(E.simpler(step)).not.toBe(step);
    else expect(E.simpler(step)).toBe(step);
  });

  test('lesson link (142): From the lesson shows the paragraph the step uses', async () => {
    const lsB = $('[data-lesson]');
    if (!lsB) {
      // no button: the rule box already shows the paragraph this step uses
      expect(lessonBeyondRule()).toBeFalsy();
      return;
    }
    await user.click(lsB);
    expect($('.lesson-bit .learn')).toBeInTheDocument();
    expect($('.lesson-bit a[target="_blank"]')).toBeInTheDocument();
  });

  test('lesson link (142): (the rule already shows this step’s paragraph)', () => {
    // From the lesson is offered exactly when the step uses a paragraph other than the rule's, shown above it
    if ($('[data-lesson]')) expect(lessonBeyondRule()).toBeTruthy();
    else expect(lessonBeyondRule()).toBeFalsy();
  });

  test('pictures (140): a number line in the hints', async () => {
    await user.click(byId('hint-pic')!);
    expect($('.hint-pic.open svg.mdl-svg')).toBeInTheDocument();
    expect(text($('.hint-pic p'))).toMatch(/Start at/);
  });

  test('worked example (147): beside the question, kept open on this device', async () => {
    await user.click(page().getByRole('button', { name: 'Worked example' }));
    expect($('.ex.wide .ex-split .ex-side .we-steps li')).toBeInTheDocument();
    expect($('.ex-main .question')).toBeInTheDocument();
    expect($('.ex-side')).toHaveTextContent(/Answer:/);
    expect(devicePrefs().side).toBe(true);
  });

  test('worked example (147): Close puts it away', async () => {
    await user.click(byId('side-close')!);
    expect($('.ex-side')).not.toBeInTheDocument();
    expect($('.ex.wide')).not.toBeInTheDocument();
  });
});

describe('kinder words, a word problem’s numbers, units and fractions, why a choice is wrong', () => {
  beforeAll(async () => {
    await fresh('#/practice/math7.add-negatives');
    const s = session();
    s.items[s.i]!.q = numQ(
      12,
      '<p>Nora buys 3 packs of pens. Each pack has 4 pens in it. How many pens does Nora have in all now?</p>',
      ['Multiply the packs by the pens in each: 3 × 4.', '3 × 4 = <b>12</b>.'],
      { unit: 'pens' },
    );
  });

  test('kinder words (144): a second and third try are met more gently', async () => {
    await typeAndCheck('7');
    const t1 = verdict();
    await typeAndCheck('8');
    const t2 = verdict();
    await typeAndCheck('9');
    const t3 = verdict();
    expect(t1).toBe('Not quite');
    expect(t2).toBe('Not yet');
    expect(t3).toBe('Let’s slow down');
    expect($('.verdict.gentle')).toBeInTheDocument();
  });

  test('word problems (153): with hints out, the numbers and action words are highlighted', async () => {
    await user.click(byId('hint')!);
    expect($$('.question mark.num-hl').map((x) => x.textContent)).toEqual(['3', '4']);
    expect($('.question mark.key-hl')).toBeInTheDocument();
  });

  test('units (149): a unit typed after the number is fine', async () => {
    await typeAndCheck('12 pens');
    expect($('.feedback.good')).toBeInTheDocument();
    expect(session().results[session().i]?.correct).toBe(true);
  });

  test('units (149): the wrong unit is said first, and isn’t counted as a try', async () => {
    await next();
    const s = session();
    s.items[s.i]!.q = numQ(0.75, '<p>Add the fractions.</p>', ['a', 'b'], { unit: 'cm' });
    await typeAndCheck('5 m');
    expect($('.feedback.note')).toBeInTheDocument();
    expect(byId('feedback')).toHaveTextContent(/centimeters/);
    expect(session().results[session().i]?.tries).toBeFalsy();
  });

  test('fractions (151): 6/8 is right, with a nudge to simplify', async () => {
    await typeAndCheck('6/8');
    expect($('.feedback.good')).toBeInTheDocument();
    expect(byId('feedback')).toHaveTextContent(/simplifies to 3\/4/);
  });

  test('wrong choices (137): a wrong pick says why, while the question is open', async () => {
    await next();
    // the question is swapped after drawing, so it is drawn again through the free nudge
    const s = session();
    s.items[s.i]!.q = { ...ptq };
    await user.click(byId('hint')!);
    await user.click($('#choices button[data-k="1"]')!);
    await user.click(checkButton());
    expect($('.coach-note')).toHaveTextContent(/swapped/);
  });

  test('wrong choices (137): once it’s over, every wrong choice says why', async () => {
    await user.click(page().getByRole('button', { name: 'I don’t know' }));
    expect($$('#choices .why-not')).toHaveLength(3);
    expect(byId('choices')).toHaveTextContent(/wrong sign/);
  });
});

describe('feedback in Spanish or Hindi; why does that work?', () => {
  beforeAll(async () => {
    S.setProfile({ player: { ...S.get().profile.player, fbLang: 'es', why: true } });
    await fresh('#/practice/math7.mul-div-negatives');
  });

  test('feedback language (143): a choice in Options', () => {
    const fb = within(byId('opts-panel')!).getByRole('combobox', { name: /Feedback language/, hidden: true });
    expect(fb).toHaveValue('es');
    expect(within(byId('opts-panel')!).getByRole('checkbox', { name: /Ask why it works/, hidden: true })).toBe(
      byId('opt-why'),
    );
  });

  test('feedback language (143): right-or-wrong messages in Spanish, marked for screen readers', async () => {
    await typeAndCheck(String((session().items[0]!.q.answer as number) + 1));
    expect(verdict()).toBe('Todavía no');
    expect($('.verdict')).toHaveAttribute('lang', 'es');
    expect($('.verdict')).toHaveAttribute('data-raw');
  });

  test('why does that work (146): after a right answer, with the option on', async () => {
    await typeAndCheck(String(session().items[0]!.q.answer));
    expect(verdict()).toBe('Correcto');
    expect(byId('why-works')).toBeInTheDocument();
  });

  test('why does that work (146): compare with the rule, and keep your words in your notes', async () => {
    byId<HTMLDetailsElement>('why-works')!.open = true;
    await user.type(byId('why-words')!, 'Two negatives make a positive.');
    await user.click(byId('why-compare')!);
    await user.click(byId('why-save')!);
    expect(byId('why-rule')).not.toHaveAttribute('hidden');
    expect(S.note('math7.mul-div-negatives')).toMatch(/Why it works: Two negatives/);
  });

  test('feedback language (143): tips in Hindi too', async () => {
    S.setProfile({ player: playerPrefs({ pad: false, fbLang: 'hi' }) });
    await fresh('#/practice/math7.mul-div-negatives');
    await typeAndCheck('seven');
    expect(byId('feedback')).toHaveTextContent(/अंकों/);
    expect(session().results[0]?.tries).toBeFalsy();
    S.setProfile({ player: playerPrefs({ pad: false }) });
  });
});
