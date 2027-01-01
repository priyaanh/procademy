// The tutor panel, easier to use: answers laid out the same way every time (stacked fractions, powers, roots), bar
// models and shapes drawn by Procademy, follow-ups that fit the answer, its calculations redone, tools opened ready,
// math words linked, Too long and ratings that tune the style, what it knows and the level, Clear with Undo, a failed
// or resting service, offline help, Explain this page, and the T key. (Copying an answer as a picture and larger text
// need a real browser: tests/e2e/scenarios/tutor/tutor-panel-look.e2e.ts.)
import { within } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, text, tick, typeInto, user } from '../helpers/index.ts';
import { answerWith, free, freeServicesOnly, settled } from '../helpers/stand-ins/tutor.ts';

const TU = TUTOR,
  UI = TUTORUI,
  S = STORE;
const net = answerWith();

const panel = () => document.getElementById('tutor')!;
const inPanel = () => within(panel());
/** the tutor's latest answer in the panel */
const lastAnswer = () => panel().querySelector<HTMLElement>('.tmsg.assistant:last-child')!;
const html = (h: string) => {
  const d = document.createElement('div');
  d.innerHTML = h;
  return d;
};

/** ask the panel a question as a learner does, wait for the answer, and give back what was sent */
async function ask(q: string) {
  const n = net.asked.length;
  await typeInto(inPanel().getByRole('textbox', { name: 'Your question' }), q);
  await user.click(inPanel().getByRole('button', { name: 'Send' }));
  await tick(30);
  await settled();
  return net.asked.slice(n);
}
/** open the panel afresh on a page */
async function openOn(hash: string) {
  await go('#/settings');
  await go(hash);
  UI.open();
  UI.reset();
  await tick(20);
}

beforeAll(() => {
  localStorage.removeItem('procademy.chats.v1');
  S.reset();
  S.setProfile({ welcomed: true, grade: 7, tutor: undefined, cpm: { book: 'cc2', lesson: '3.1.2' } });
  free();
});
afterAll(() => {
  net.restore();
  free();
  UI.close();
  UI.reset();
  localStorage.removeItem('procademy.chats.v1');
  S.reset();
});

describe('answers laid out the same way every time', () => {
  const lay = html(
    TU.render(
      'To add them, find the LCD.\n### Why it works\n1. Find the LCD. It is 12.\n2. **Rewrite** both.\nStep 3: add 3/4 + 1/6 = 11/12, not 11/12/2026, and x^2 and sqrt(2).\n**Try this:** what is 2/3 + 1/4?',
    ),
  );

  test('tutor (186): answers get headings, key steps in bold and a “Try this”, the same way every time', () => {
    expect(lay.querySelector('h4.md-h')).not.toBeNull();
    expect(lay.querySelector('li b')).toHaveTextContent(/^Find the LCD\.$/);
    expect(lay.querySelector('p b')).toHaveTextContent(/^Step 3:$/);
    expect(lay.querySelector('.md-try b')).not.toBeNull();
    expect(TU.SYSTEM).toMatch(/\*\*Try this:\*\*/);
    expect(TU.SYSTEM).toMatch(/in bold/);
  });

  test('tutor (187): fractions stack, powers rise and roots get their bar; dates stay as written, and reading aloud still says 3/4', () => {
    expect(lay.querySelectorAll('.frac')).toHaveLength(5);
    expect(lay.textContent).toMatch(/11\/12\/2026/);
    expect(lay.querySelector('sup')).toHaveTextContent(/^2$/);
    expect(lay.querySelector('.sqrt .rad')).toHaveTextContent(/^2$/);
    expect(COACH.text(TU.render('3/4'))).toBe('3/4');
  });
});

describe('bar models and shapes, drawn exactly', () => {
  test('tutor (188): a bar model and a labeled shape, drawn by Procademy', () => {
    const bm = PICTURES.diagramFromRequest('draw a bar model for 3/5 of 40'),
      sh = PICTURES.diagramFromRequest('draw a right triangle with legs 6 and 8 cm');
    const drawn = html(TU.render('', { viz: bm } as Parameters<typeof TU.render>[1]));
    expect(drawn.querySelectorAll('.dg-bars .dg-box')).toHaveLength(5);
    expect(drawn.querySelectorAll('.dg-box.on')).toHaveLength(3);
    expect(drawn.textContent).toMatch(/40/);
    expect(sh).toMatch(/right triangle 6 8 cm/);
    expect(PICTURES.wants('draw a rectangle 8 by 5')).toBeNull();
  });

  test('tutor (188): asked for a bar model, it draws one at once and tells the AI what it shows', async () => {
    await openOn('#/courses');
    const got = await ask('Draw a bar model: the ratio of boys to girls is 3:5 and there are 40 students in all');
    expect(lastAnswer().querySelector('.dg-bars svg')).toBeInTheDocument();
    expect(got[0]!.body.messages[0]!.content).toMatch(/bar model: Boys 3 equal parts; Girls 5 equal parts; total 40/);
  });
});

describe('under an answer', () => {
  beforeAll(async () => {
    net.words = [
      'To add 3/4 + 1/6, find a common denominator.\n',
      '1. Find the LCD. The least common multiple of 4 and 6 is 12.\n',
      '2. Rewrite each fraction. 3/4 = 9/12 and 1/6 = 2/12.\n',
      '3. Add the numerators. 9/12 + 2/12 = 11/12, and 2/3 × 3/4 = 1/3.\n',
      '**Try this:** what is 2/3 + 1/4?',
    ];
    await ask('How do I add 3/4 + 1/6?');
  });

  test('tutor (189): follow-ups fit the answer (its “Try this”, its hardest step; a quiz away from math)', () => {
    const followUps = [...lastAnswer().querySelectorAll('.ai-actions [data-ask]')].map((b) => b.textContent ?? '');
    expect(followUps).toHaveLength(2);
    expect(followUps.some((t) => /Try this/.test(t))).toBe(true);
    expect(followUps.some((t) => /Why step/.test(t))).toBe(true);
    expect(
      UI.followUps(
        { role: 'assistant', content: 'Photosynthesis is how plants make food from light.' },
        'What is photosynthesis?',
      ).some((f) => /Quiz me/.test(f.label)),
    ).toBe(true);
  });

  test('tutor (197): Procademy redoes the answer’s calculations and flags the slip (2/3 × 3/4 isn’t 1/3)', () => {
    const checked = lastAnswer().querySelector<HTMLElement>('.ai-verify')!;
    expect(checked).toBeInTheDocument();
    expect(checked).toHaveClass('bad');
    expect(text(checked)).toMatch(/one doesn’t match/);
    expect(checked.querySelector('li.no')).toBeInTheDocument();
    expect(checked.querySelector('li.no')!.textContent).toMatch(/Procademy gets 1\/2/);
    expect(
      UI.history()
        .slice(-1)[0]!
        .checks!.lines.filter((x) => x.ok).length,
    ).toBeGreaterThanOrEqual(3);
  });

  test('tutor (197): rounded decimals pass, letters and dates are left alone, and an answer built on Procademy’s steps says so', () => {
    const ck = UI.checkCalcs('1/3 = 0.33. On 3/4/2026, 2x + 3 = 11 and 2(3) + 1 = 7.');
    expect(ck).toHaveLength(2);
    expect(ck.every((x) => x.ok)).toBe(true);
    expect(
      UI.verify(
        { role: 'assistant', content: 'Start by turning 75% into 0.75.' },
        { question: 'What is 75% of 300?', steps: ['0.75'] },
      ).checks!.grounded,
    ).toBe('step');
  });

  test('tutor: a square root written as a word is checked as a root, so a right answer isn’t flagged', () => {
    const ck = UI.checkCalcs('sqrt(4^2 - 4(-3)(1)) = √(28) and SQRT(9) + 1 = 4');
    expect(ck.map((x) => [x.text, x.ok])).toEqual([
      ['√(4^2 - 4(-3)(1)) = √(28)', true],
      ['√(9) + 1 = 4', true],
    ]);
    expect(UI.checkCalcs('sqrt(16) = 5')).toEqual([{ text: '√(16) = 5', ok: false, right: '4' }]);
  });

  test('tutor (203): a tool opens already set up: Fraction lab, Graph this, the step checker, the calculator', () => {
    expect(within(lastAnswer()).getByRole('link', { name: 'Fraction lab' }).getAttribute('href')).toMatch(
      /^#\/fractions\/add\/3-4_1-6/,
    );
    expect(UI.toolsFor('Graph y = 2x + 1', undefined)[0]!.href.startsWith('#/graph/')).toBe(true);
    expect(UI.toolsFor('Solve 2x + 3 = 11', undefined)[0]!.href.startsWith('#/steps/')).toBe(true);
    expect(UI.toolsFor('What is 12 × 7 + 5?', undefined)[0]!.href.startsWith('#/calc/')).toBe(true);
  });

  test('tutor (205): a few math words in the answer link to their meaning', () => {
    const terms = [...lastAnswer().querySelectorAll<HTMLElement>('.term[data-word]')].map((b) => b.dataset.word);
    expect(terms.length).toBeGreaterThanOrEqual(1);
    expect(terms.length).toBeLessThanOrEqual(4);
    expect(terms).toContain('least-common-multiple');
  });
});

test('tutor: an endless loop runs beside Thinking…, and the words change only for a slow answer', async () => {
  // the one timer that changes the words may still be ticking on the real clock from the questions above: with nothing
  // thinking it stops at its next tick, a second away at most, and this line then starts it on the pretend clock
  await new Promise((done) => setTimeout(done, 1200));
  vi.useFakeTimers();
  const box = document.createElement('div');
  try {
    box.innerHTML = UI.thinkingHtml(Date.now());
    document.body.append(box);
    const line = within(box).getByRole('status');
    expect(line.querySelectorAll('svg[aria-hidden="true"] .thinking-loop-run')).toHaveLength(1);
    expect(line).toHaveTextContent(/^Thinking…$/);
    vi.advanceTimersByTime(7000);
    expect(line).toHaveTextContent(/^Thinking…$/);
    vi.advanceTimersByTime(13000);
    expect(line).toHaveTextContent('Almost there…');
    vi.advanceTimersByTime(10000);
    expect(line).toHaveTextContent('Still writing.');
  } finally {
    box.remove();
    vi.advanceTimersByTime(1000);
    vi.useRealTimers();
  }
});

test('tutor (198): a redraw keeps the thinking line’s start; a dot reveals even a whole answer in formatted pieces', async () => {
  const started = Date.now() - 5000;
  expect(UI.thinkingHtml(started)).toContain(`data-t0="${started}"`);

  const draw = vi.fn();
  const reply = { role: 'assistant', content: '' };
  const writer = UI.writeReply(reply, () => (preview) => draw(preview, preview.outerHTML));
  const answer = '**Add** the fractions after rewriting both with the same denominator.';
  await writer.finish(answer);
  const [preview, firstHtml] = draw.mock.calls[0]!;
  const first = html(firstHtml);
  expect(first.querySelector('b')).toHaveTextContent('Add');
  expect(first.querySelector('p .ai-caret')).not.toBeNull();
  expect(first).not.toHaveTextContent(answer.slice(-20));
  expect(draw.mock.calls.every(([node]) => node === preview)).toBe(true);
  expect(draw.mock.calls.at(-1)![1]).toContain('denominator.');
  expect(UI.writingPreview(reply)).toBeUndefined();
});

describe('Too long, and ratings that tune the style on this device', () => {
  test('tutor (190): Too long asks for a shorter answer, and later answers are kept short', async () => {
    net.words = ['A long answer. '.repeat(60)];
    await ask('Tell me everything about fractions');
    const n = net.asked.length;
    await user.click(within(lastAnswer()).getByRole('button', { name: 'Too long' }));
    await settled(100);
    expect(net.asked).toHaveLength(n + 1);
    expect(UI.history().slice(-2)[0]!.content).toBe(UI.SHORTER);
    expect(UI.tuningText()).toMatch(/keep answers short/);
  });

  test('tutor (201): Not helpful asks what was wrong', async () => {
    await user.click(within(lastAnswer()).getByRole('button', { name: 'Not helpful' }));
    await tick(10);
    expect(lastAnswer().querySelector('.ai-why [data-why="hard"]')).toBeInTheDocument();
  });

  test('tutor (201): a rating tunes how the tutor explains, on this device', async () => {
    await user.click(within(lastAnswer()).getByRole('button', { name: 'Too hard' }));
    await tick(10);
    expect(UI.plan('help', [], null, []).ctx!.tuning).toMatch(/simpler words/);
    expect(TU.contextText(UI.plan('help', [], null, []).ctx!)).toMatch(/ratings of earlier answers/);
    expect(text(lastAnswer())).toMatch(/adjust/);
    UI.setPref({ ratings: [] });
  });
});

describe('the class lesson, what it knows, simpler words by grade, answer length', () => {
  test('tutor (192, 196): every question knows the class lesson, and the level with words to match', () => {
    const pc = UI.plan('help', [], null, []).ctx!;
    expect(pc.classLesson).toMatch(/3\.1\.2/);
    expect(TU.contextText(pc)).toMatch(/Their class is working on/);
    expect(pc.level).toMatch(/7th grade\. Use clear, plain words/);
  });

  test('tutor (196): younger learners get simpler words', () => {
    expect(UI.levelLine('2nd grade')).toMatch(/very short sentences/);
    expect(UI.levelLine('Grades 3–5')).toMatch(/simple, everyday words/);
    expect(
      TUTORPAGE.contextFor({
        about: 'general',
        level: 'Grades K–2',
        style: 'steps',
        lang: 'en',
        messages: [],
      } as unknown as Parameters<typeof TUTORPAGE.contextFor>[0]).level,
    ).toMatch(/very short/);
  });

  test('tutor (206): an answer length setting', () => {
    UI.setPref({ length: 'short' });
    const pc = UI.plan('help', [], null, []).ctx!;
    expect(pc.length).toMatch(/^short/);
    expect(TU.contextText(pc)).toMatch(/Answer length: short/);
    UI.setPref({ length: null });
  });

  test('tutor (193): it says plainly what it knows, where that comes from, and what is sent', () => {
    const mc = html(UI.memoryCard());
    expect(mc.textContent).toMatch(/What the tutor knows about you/);
    expect(mc.textContent).toMatch(/Your class lesson/);
    expect(mc.textContent).toMatch(/Your name never does/);
  });
});

describe('Clear, with Undo', () => {
  let before = 0;

  test('tutor (209): Clear empties the chat, with Undo', async () => {
    before = UI.history().length;
    await user.click(inPanel().getByRole('button', { name: 'Clear this chat' }));
    await tick(10);
    expect(UI.history()).toHaveLength(0);
    expect(document.querySelector('.undo-toast')).toBeInTheDocument();
  });

  test('tutor (209): Undo brings the chat back', async () => {
    await user.click(within(document.querySelector<HTMLElement>('.undo-toast')!).getByRole('button', { name: 'Undo' }));
    await tick(10);
    expect(UI.history()).toHaveLength(before);
    expect(document.querySelector('.undo-toast')).not.toBeInTheDocument();
  });
});

describe('a failed service', () => {
  beforeAll(async () => {
    UI.setPref({ unlimited: false });
    freeServicesOnly();
    TU.local = { state: 'off', progress: { text: '', fraction: 0 }, modelId: null, error: '' }; // nothing on this device to fall back on
    await openOn('#/practice/math7.percent-of');
    free();
    net.fail = { llm7: 500 };
    net.words = ['From the other service.'];
  });

  test('tutor (199): when one free service fails, the other answers straight away', async () => {
    const got = await ask('Give me a hint');
    expect(got).toHaveLength(2);
    expect(got[1]!.svc).toBe('pollinations');
    expect(UI.history().slice(-1)[0]!.content).toMatch(/other service/);
  });

  test('tutor (199): if the other service is resting, it says so at once, with Procademy’s first step and Try again', async () => {
    TU._nextFree.pollinations = Date.now() + 30000;
    const t0 = performance.now();
    await ask('Another hint');
    const fr = UI.history().slice(-1)[0]!;
    expect(performance.now() - t0).toBeLessThan(1500);
    expect(fr.failed?.retry).toBe('pollinations');
    expect(within(lastAnswer()).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(lastAnswer().querySelector('.tutor-help')).toBeInTheDocument();
    if ((UI.getContext()?.steps ?? []).length) expect(text(lastAnswer())).toMatch(/checked first step/);
  });

  test('tutor (199): Try again asks the other free service first', async () => {
    net.fail = null;
    free();
    const n = net.asked.length;
    await user.click(within(lastAnswer()).getByRole('button', { name: 'Try again' }));
    await settled(100);
    expect(net.asked).toHaveLength(n + 1);
    expect(net.asked[n]!.svc).toBe('pollinations');
    expect(UI.history().some((x) => x.failed)).toBe(false);
    expect(UI.history().filter((x) => x.content === 'Another hint')).toHaveLength(1);
  });
});

describe('offline', () => {
  beforeAll(async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    UI.reset();
    await tick(10);
  });
  afterAll(() => {
    vi.restoreAllMocks();
  });

  test('tutor (200): offline, it says the tutor needs the internet and offers Procademy’s own help', () => {
    expect(text(panel().querySelector('#tutor-body'))).toMatch(/You’re offline/);
    expect(panel().querySelector('.tutor-help a[href="#/words"]')).toBeInTheDocument();
  });

  test('tutor (200): a question asked offline gets that help at once, without trying the network', async () => {
    const n = net.asked.length;
    await ask('Help me');
    expect(net.asked).toHaveLength(n);
    expect(UI.history().slice(-1)[0]!.failed?.offline).toBeTruthy();
    expect(text(lastAnswer())).toMatch(/needs the internet/);
  });
});

describe('Explain this page, everywhere', () => {
  beforeAll(async () => {
    await openOn('#/settings');
  });

  test('tutor (202): “Explain this page” on a page with nothing else to ask about', () => {
    const quick = within(panel().querySelector<HTMLElement>('#tutor-quick')!).getAllByRole('button')[0];
    expect(quick).toHaveTextContent(/^Explain this page$/);
  });

  test('tutor (202): it sends what is on the page (its title, sections and buttons), and asks for how to use it', async () => {
    net.words = ['This page holds your settings.'];
    const n = net.asked.length;
    await user.click(within(panel().querySelector<HTMLElement>('#tutor-quick')!).getAllByRole('button')[0]!);
    await settled(100);
    expect(net.asked).toHaveLength(n + 1);
    expect(net.asked[n]!.body.messages[0]!.content).toMatch(/what this page is for/);
    expect(net.asked[n]!.body.messages[0]!.content).toMatch(/"Settings"/);
  });
});

describe('the T key', () => {
  afterEach(() => {
    (document.activeElement as HTMLElement | null)?.blur();
  });

  test('tutor (208): T opens and closes the tutor, but not while typing', async () => {
    UI.close();
    (document.activeElement as HTMLElement | null)?.blur();
    await user.keyboard('t');
    await tick(10);
    const openedByT = !panel().hidden;
    (document.activeElement as HTMLElement | null)?.blur();
    await user.keyboard('t');
    await tick(10);
    const closedByT = panel().hidden;
    const box = document.createElement('input');
    document.body.appendChild(box);
    box.focus();
    await user.keyboard('t');
    await tick(10);
    box.remove();
    expect(openedByT).toBe(true);
    expect(closedByT).toBe(true);
    expect(panel().hidden).toBe(true);
    expect(document.getElementById('tutor-fab')).toHaveAttribute('aria-keyshortcuts', 't');
  });

  test('tutor (208): the list of shortcuts includes T', async () => {
    await user.keyboard('?');
    await tick(20);
    const keys = document.getElementById('keys-dialog') as HTMLDialogElement | null;
    expect(keys).toBeInTheDocument();
    expect(within(keys!).getByText(/Open or close the tutor/)).toBeInTheDocument();
    if (keys?.open) keys.close();
  });
});
