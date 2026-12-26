// The tutor's math is easy to read (issue #15): an answer like the one in the issue lays out every fraction and
// root, roots with brackets inside included, and the learner's own question shows its LaTeX as math, not as \[...\],
// on the tutor's page and in its panel. (Each rule of the layout on its own: tests/unit/math-text.test.ts.)
import { afterAll, beforeAll, expect, test } from 'vitest';
import { go, main, tick } from '../helpers/index.ts';
import { answerWith, askAndWait, free, panel, settled } from '../helpers/stand-ins/tutor.ts';

const net = answerWith(['The bar covers all of it: ', 'sqrt(4^2 - 4(-3)(1)) = √(28).']);
beforeAll(() => {
  localStorage.removeItem('procademy.chats.v1');
  STORE.reset();
  STORE.setProfile({ welcomed: true, grade: 9, tutor: undefined });
  free();
});
afterAll(() => {
  net.restore();
  TUTORUI.close();
  localStorage.removeItem('procademy.chats.v1');
});

/** a reply or a question, drawn as the tutor draws it, in a box to read from */
const drawn = (html: string) => {
  const box = document.createElement('div');
  box.innerHTML = html;
  return box;
};
const rads = (box: HTMLElement) => [...box.querySelectorAll('.sqrt > .rad')].map((r) => r.textContent);
const fracs = (box: HTMLElement) =>
  [...box.querySelectorAll(':scope .frac')].map((f) => [
    f.querySelector(':scope > .num')!.textContent,
    f.querySelector(':scope > .den')!.textContent,
  ]);

const ANSWER = TUTOR.clean(
  [
    'The solutions are \\(x = (2 + \\sqrt{7})/3\\) and \\(x = (2 - \\sqrt{7})/3\\).',
    '1. **Use the quadratic formula.** The formula x = (-b ± √(b^2 - 4ac))/(2a) works for any quadratic equation.',
    '2. **Substitute and simplify.**',
    'x = (-4 ± sqrt(4^2 - 4(-3)(1)))/(-6)',
    '= (-4 ± √28)/(-6)',
  ].join('\n'),
);

test('tutor math: every fraction in the answer stacks, a root with brackets inside included', () => {
  const box = drawn(TUTOR.render(ANSWER));
  expect(fracs(box)).toEqual([
    ['2 + √7', '3'],
    ['2 - √7', '3'],
    ['-b ± √b2 - 4ac', '2a'],
    ['-4 ± √42 - 4(-3)(1)', '-6'],
    ['-4 ± √28', '-6'],
  ]);
  expect(rads(box)).toEqual(['7', '7', 'b2 - 4ac', '42 - 4(-3)(1)', '28']);
  expect(box.textContent).not.toMatch(/sqrt|\\\(|\\\)/);
});

test('tutor math: the learner’s own question shows its LaTeX as math', () => {
  const box = drawn(TUTOR.userHtml('Find the solutions of the quadratic equation \\[-3x^2+4x+1=0\\].'));
  expect(box.textContent).toBe('Find the solutions of the quadratic equation -3x2+4x+1=0.');
  expect(box.querySelector('sup')).toHaveTextContent('2');
});

test('tutor math: the learner’s question stays safe and keeps its lines', () => {
  const box = drawn(TUTOR.userHtml('<b>hi</b>\nand 1/2'));
  expect(box.querySelector('b')).toBeNull();
  expect(box.textContent).toContain('<b>hi</b>');
  expect(box.querySelector('br')).not.toBeNull();
  expect(fracs(box)).toEqual([['1', '2']]);
});

test('tutor page: a saved chat shows the question’s LaTeX and the answer’s roots and fractions as math', async () => {
  const now = Date.now();
  localStorage.setItem(
    'procademy.chats.v1',
    JSON.stringify({
      chats: [
        {
          id: 'q15',
          title: 'Find the solutions',
          created: now,
          updated: now,
          about: 'general',
          level: 'High school',
          style: 'short',
          lang: 'en',
          messages: [
            { role: 'user', content: 'Find the solutions of the quadratic equation \\[-3x^2+4x+1=0\\].' },
            { role: 'assistant', via: 'pollinations', content: ANSWER },
          ],
        },
      ],
    }),
  );
  await go('#/tutor/q15');
  const question = main().querySelector<HTMLElement>('.ai-msg.user .bubble')!;
  expect(question.textContent).toBe('Find the solutions of the quadratic equation -3x2+4x+1=0.');
  expect(question.querySelector('sup')).toHaveTextContent('2');
  const answer = main().querySelector<HTMLElement>('.ai-msg.bot .bubble')!;
  expect(rads(answer)).toContain('42 - 4(-3)(1)');
  expect(fracs(answer)).toContainEqual(['-4 ± √28', '-6']);
  expect(answer.textContent).not.toMatch(/sqrt|\\\(|\\\)/);
});

test('tutor panel: the learner’s question and the answer show their math as math', async () => {
  await go('#/settings');
  TUTORUI.open();
  TUTORUI.reset();
  await tick(20);
  // typed as a learner types it: \(\sqrt{28} = 2\sqrt{7}\) ("{{" is how user-event types one "{")
  await askAndWait('Why is \\(\\sqrt{{28} = 2\\sqrt{{7}\\)? And what is x^2 when x = 1/2?');
  const question = panel().querySelector<HTMLElement>('.tmsg.user')!;
  expect(question.textContent).not.toMatch(/\\|sqrt/);
  expect(rads(question)).toEqual(['28', '7']);
  expect(fracs(question)).toEqual([['1', '2']]);
  expect(question.querySelector('sup')).toHaveTextContent('2');
  // the answer's own words (Procademy's check of its calculation follows them)
  const answer = panel().querySelector<HTMLElement>('.tmsg.assistant:last-child > p')!;
  expect(rads(answer)).toEqual(['42 - 4(-3)(1)', '28']);
  expect(answer.textContent).not.toMatch(/sqrt/);
});

test('tutor page: an equation gets a topic title when the AI title is unavailable', async () => {
  await go('#/tutor/new');
  const box = main().querySelector<HTMLTextAreaElement>('#ai-text')!;
  box.value = 'Find the solutions of \\[-3x^2+4x+1=0\\]';
  box.dispatchEvent(new Event('input', { bubbles: true }));
  main().querySelector<HTMLFormElement>('#ai-form')!.requestSubmit();
  await settled();
  const row = main().querySelector<HTMLElement>('.ai-chat.on .t')!;
  expect(row.textContent).toMatch(/equation/i);
  expect(row.textContent).not.toContain('-3x');
});

test('tutor math: an answer copied as a picture writes its fractions and roots on one line without changing them', () => {
  const box = drawn(TUTOR.render(ANSWER));
  const top = [...box.querySelectorAll('.frac')].filter((f) => !f.parentElement!.closest('.frac'));
  expect(top.map((f) => TUTORUI.mathPlain(f))).toEqual([
    '(2 + √7)/3',
    '(2 - √7)/3',
    '(-b ± √(b² - 4ac))/(2a)',
    '(-4 ± √(4² - 4(-3)(1)))/(-6)',
    '(-4 ± √28)/(-6)',
  ]);
});

test('tutor math: a question written in LaTeX gets the same tools as the same question in plain text', () => {
  const tools = (q: string) => TUTORUI.toolsFor(q, { role: 'assistant', content: 'ok' }).map((t) => t.label);
  expect(tools('Solve 2x + 3 = 11')).toEqual(['Check my steps']);
  expect(tools('Solve $2x + 3 = 11$')).toEqual(['Check my steps']);
  expect(tools('What is \\frac{3}{4} + \\frac{1}{6}?')).toEqual(tools('What is 3/4 + 1/6?'));
  expect(tools('What is \\frac{3}{4} + \\frac{1}{6}?')).toContain('Fraction lab');
  expect(tools('Graph \\(y = 2x + 1\\)')).toContain('Graph this');
});

test('tutor math: paragraphs that start with a decimal (1.5 is …) are not steps, so none is hidden behind Next step', () => {
  const box = drawn(
    TUTOR.render(
      '1.5 is bigger than 1, by a half.\n\n2.5 is bigger than 2, for the same reason.\n\n3.5 is bigger than 3 as well.',
    ),
  );
  document.body.appendChild(box);
  TUTORUI.pace(box, { role: 'assistant', content: 'x' });
  expect(box.querySelector('.pace')).toBeNull();
  expect([...box.querySelectorAll('p')].filter((p) => p.hidden)).toHaveLength(0);
  box.remove();
});
