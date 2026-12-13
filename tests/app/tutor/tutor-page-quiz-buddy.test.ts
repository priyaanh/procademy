// The tutor's page: its starters, warming up the free services, Teach it back, a quiz buddy on the class lesson (a
// miss saved for Review, a score at the end), the checked steps on a whiteboard, a chat shared by link (read-only,
// a copy can be kept), and a practice question made and checked by Procademy.
import { fireEvent, screen, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, tick, typeInto, user } from '../helpers.ts';
import { blobStreams, free, standIn } from './answers-stand-in.ts';

const PG = TUTORPAGE,
  UI = TUTORUI,
  S = STORE;
const net = standIn(['A clear answer about ', 'slope and lines.']);

blobStreams();

/** the six starters at the top of a new chat (the questions to try by subject are below them) */
const starters = () => within(main().querySelector<HTMLElement>('.ai-starters')!).getAllByRole('button');
const starter = (name: RegExp) =>
  within(main().querySelector<HTMLElement>('.ai-starters')!).getByRole('button', { name });
/** the question of the quiz buddy's latest card, rebuilt from its skill and seed */
const lastQuiz = () => {
  const z = [...PG.load().chats[0]!.messages].reverse().find((x) => x.quiz)!.quiz!;
  return { z, q: ACADEMY.question(z.skill, z.seed) };
};
const quizCards = () => [...main().querySelectorAll<HTMLElement>('.ai-quiz')];
const todayCount = () => S.get().days[S.today()]?.q ?? 0;

/** answer the latest quiz card, right or wrong, as a learner does */
async function answerLast(right: boolean) {
  const { q } = lastQuiz();
  const card = within(quizCards().pop()!);
  if (q.type === 'choice') {
    const k = right ? q.answerIndex! : (q.answerIndex! + 1) % q.choices!.length;
    await user.click(within(card.getByRole('group', { name: 'Choose an answer' })).getAllByRole('button')[k]!);
  } else {
    await typeInto(
      card.getByLabelText('Your answer'),
      right ? String(q.answer) : q.type === 'number' ? '987654' : 'zzz',
    );
    await user.click(card.getByRole('button', { name: 'Check' }));
  }
  await tick(30);
}

beforeAll(async () => {
  localStorage.removeItem('procademy.chats.v1');
  S.reset();
  S.setProfile({ welcomed: true, grade: 7, tutor: undefined, cpm: { book: 'cc2', lesson: '3.1.2' } });
  free();
});
afterAll(() => {
  net.restore();
  localStorage.removeItem('procademy.chats.v1');
  S.reset();
});

describe('a new chat', () => {
  test('tutor page: six starters, with Quiz me, Check my homework and Teach it back', async () => {
    await go('#/tutor/new');
    expect(starters()).toHaveLength(6);
    for (const name of [/^Quiz me/, /^Check my homework/, /^Teach it back/]) expect(starter(name)).toBeInTheDocument();
  });

  test('tutor: opening it opens connections to the free services ahead of time (no question is sent)', () => {
    UI.warm(true);
    expect(document.querySelectorAll('link[rel="preconnect"][href="https://api.llm7.io"]')).toHaveLength(1);
    expect(document.querySelector('link[rel="preconnect"][href="https://text.pollinations.ai"]')).toBeInTheDocument();
  });

  test('tutor page: Teach it back starts the explanation for you to finish', async () => {
    await user.click(starter(/^Teach it back/));
    await tick(20);
    expect(page().getByRole('combobox', { name: 'How to explain' })).toHaveValue('teach');
    expect((page().getByRole('textbox', { name: 'Your question' }) as HTMLTextAreaElement).value).toMatch(
      /explain 3\.1\.2/,
    );
  });
});

describe('the quiz buddy', () => {
  let q0 = 0;
  let quiz1: NonNullable<ReturnType<typeof PG.load>['chats'][number]['messages'][number]>;

  beforeAll(async () => {
    await go('#/tutor/new');
    q0 = todayCount();
    await user.click(starter(/^Quiz me/));
    await tick(30);
    quiz1 = PG.load().chats[0]!.messages.find((x) => x.quiz)!;
  });

  test('quiz buddy: five questions on the class lesson, one at a time', () => {
    expect(quizCards()).toHaveLength(1);
    expect(main().querySelector('.ai-quiz-head')).toHaveTextContent(/Question 1 of 5/);
    expect(quiz1).toBeTruthy();
    expect(PG.buddyPlan()!.skills).toContain(quiz1.quiz!.skill);
  });

  test('quiz buddy: the tutor never sees the answer of a question not yet tried', () => {
    expect(PG.modelView([quiz1])[0]!.content).not.toMatch(/answer is|checked answer/i);
  });

  test('quiz buddy: a miss is saved for Review and counts toward today', async () => {
    await answerLast(false);
    expect(S.get().missed.some((x) => x.skill === quiz1.quiz!.skill && x.seed === quiz1.quiz!.seed)).toBe(true);
    expect(todayCount()).toBe(q0 + 1);
    expect(main().querySelector('.ai-quiz .ai-quiz-fb')).toHaveTextContent(/Not quite/);
  });

  test('quiz buddy: a score at the end, with Another 5 questions', async () => {
    for (let k = 0; k < 4; k++) await answerLast(true);
    expect(quizCards()).toHaveLength(5);
    expect(text(main().querySelector('.ai-local:last-child'))).toMatch(/4 of 5/);
    expect(page().getByRole('button', { name: 'Another 5 questions' })).toBeInTheDocument();
  });
});

describe('the whiteboard', () => {
  const board = () => document.querySelector<HTMLElement>('.wb-wrap');
  const shownSteps = () => [...board()!.querySelectorAll('.wb-steps li')].filter((li) => !li.hasAttribute('hidden'));

  test('whiteboard: the checked steps, written out one at a time', async () => {
    await user.click(page().getAllByRole('button', { name: 'See the steps on a whiteboard' })[0]!);
    await tick(20);
    expect(board()).toBeInTheDocument();
    expect(shownSteps()).toHaveLength(1);
    expect(within(board()!).getByText(/^Step 1 of/)).toBeInTheDocument();
  });

  test('whiteboard: Next step shows the next one', async () => {
    const all = board()!.querySelectorAll('.wb-steps li').length;
    if (all > 1) await user.click(within(board()!).getByRole('button', { name: 'Next step' }));
    await tick(10);
    expect(shownSteps()).toHaveLength(all > 1 ? 2 : 1);
  });

  test('whiteboard: Escape closes it', async () => {
    fireEvent.keyDown(document, { key: 'Escape' });
    await tick(10);
    expect(board()).not.toBeInTheDocument();
  });
});

describe('sharing the chat by link, read-only', () => {
  let shareUrl = '';

  test('share: the chat goes into a link (nothing stored online)', async () => {
    const m = main() as HTMLElement & { __share?: string };
    await user.click(page().getByRole('button', { name: 'Share, print or save this chat' }));
    await expect.poll(() => m.__share).toBeTruthy();
    shareUrl = m.__share!;
    expect(shareUrl).toMatch(/#\/tutor\/shared\/[zj][A-Za-z0-9_-]+$/);
    expect(page().getByRole('textbox', { name: 'Link to this chat' })).toBeInTheDocument();
  });

  test('share: the link opens the chat read-only', async () => {
    await go('#/tutor/shared/' + shareUrl.split('/shared/')[1]);
    await page().findByRole('button', { name: 'Save a copy to my chats' });
    const thread = main().querySelector<HTMLElement>('.ai-shared-thread')!;
    expect(thread.querySelectorAll('.ai-quiz')).toHaveLength(5);
    expect(within(thread).queryAllByRole('textbox')).toHaveLength(0);
    expect(thread.querySelector('input, [data-qchoice], [data-practice]')).not.toBeInTheDocument();
  });

  test('share: a copy can be saved to your own chats', async () => {
    const before = PG.load().chats.length;
    await user.click(page().getByRole('button', { name: 'Save a copy to my chats' }));
    await tick(40);
    expect(PG.load().chats).toHaveLength(before + 1);
    expect(PG.load().chats[0]!.title).toMatch(/^Shared: /);
  });

  test('share: a broken link says so', async () => {
    await go('#/tutor/shared/zNotARealLink');
    expect(await screen.findByRole('heading', { name: 'This chat link doesn’t work' })).toBeInTheDocument();
  });
});

test('practice question: made and checked by Procademy, on what the chat was about', async () => {
  const chat = {
    id: 'pq1',
    title: 'Slope',
    created: Date.now(),
    updated: Date.now(),
    about: 'general',
    level: 'auto',
    style: 'steps',
    lang: 'en',
    messages: [
      { role: 'user', content: 'What is slope, and how do I find it?' },
      { role: 'assistant', content: 'Slope is rise over run.', via: 'llm7' },
    ],
  };
  localStorage.setItem('procademy.chats.v1', JSON.stringify({ chats: [chat] }));
  await go('#/tutor/pq1');
  await user.click(page().getByRole('button', { name: 'Practice question' }));
  await tick(30);
  const pz = PG.load().chats[0]!.messages.find((x) => x.quiz);
  expect(pz).toBeTruthy();
  expect(ACADEMY.skills[pz!.quiz!.skill]!.title).toMatch(/slope/i);
  expect(document.querySelector('.ai-quiz [data-qchoice], .ai-quiz input')).toBeInTheDocument();
});
