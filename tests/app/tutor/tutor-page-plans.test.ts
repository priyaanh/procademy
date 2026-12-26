// The tutor's page: questions to try in each subject, a homework plan made at once from a worksheet (ticked off,
// worked on a problem at a time), printing or saving a chat, and deleting one with Undo.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, text, tick, user } from '../helpers/index.ts';
import { free, settled, answerWith } from '../helpers/stand-ins/tutor.ts';

const UI = TUTORUI,
  S = STORE,
  PG = TUTORPAGE;
const net = answerWith();

const subjects = () => within(page().getByRole('group', { name: 'Questions to try, by subject' }));
const examples = () => [...main().querySelectorAll<HTMLElement>('#ai-examples .ai-ex')];

beforeAll(() => {
  localStorage.removeItem('procademy.chats.v1');
  S.reset();
  S.setProfile({ welcomed: true, grade: 7, tutor: undefined, cpm: { book: 'cc2', lesson: '3.1.2' } });
  free();
});
afterAll(() => {
  net.restore();
  free();
  localStorage.removeItem('procademy.chats.v1');
  S.reset();
});

describe('questions to try, by subject (195)', () => {
  test('tutor page (195): questions to try in each subject, under the six starters', async () => {
    await go('#/settings');
    await go('#/tutor/new');
    expect(subjects().getAllByRole('button')).toHaveLength(6);
    expect(subjects().getByRole('button', { pressed: true })).toHaveTextContent('Math');
    expect(examples().some((b) => b.textContent === 'Slope')).toBe(true);
    expect(within(main().querySelector<HTMLElement>('.ai-starters')!).getAllByRole('button')).toHaveLength(6);
  });

  test('tutor page (195): choosing Science shows science questions', async () => {
    await user.click(subjects().getByRole('button', { name: 'Science' }));
    await tick(10);
    expect(examples().some((b) => /photosynthesis/i.test(b.title))).toBe(true);
    await user.click(subjects().getByRole('button', { name: 'Math' }));
  });

  test('each subject leads with a distinct topic for every saved grade', () => {
    try {
      for (const [id] of UI.SUBJECTS) {
        const leads = new Set<string>();
        for (let grade = 0; grade <= 12; grade++) {
          S.setProfile({ grade });
          const topics = UI.starters(id);
          expect(new Set(topics.map(([label]) => label)).size).toBe(3);
          leads.add(topics[0]![0]);
        }
        expect(leads.size).toBe(13);
      }
    } finally {
      S.setProfile({ grade: 7 });
    }
  });

  test('tutor (195): younger learners get simpler starters', () => {
    S.setProfile({ grade: 2 });
    expect(UI.starters('math').some((x) => /multiplication mean/.test(x[1]))).toBe(true);
    S.setProfile({ grade: 7 });
  });
});

test('files (204): a worksheet splits into its numbered problems', () => {
  expect(
    FILES.problems('Name: ___\n1. Simplify 3x + 2x.\n2) Solve 2x + 3 = 11.\n   Show your work.\n#3 Find 3/4 of 20.')
      .map((p) => p.n)
      .join(),
  ).toBe('1,2,3');
});

describe('Plan my homework (204)', () => {
  test('tutor page (204): Plan my homework breaks the worksheet into steps, right away (no AI needed)', async () => {
    await go('#/settings');
    await go('#/tutor/new');
    const n = net.asked.length;
    const lines = ['Plan my homework:', '1. Simplify 3x + 2x.', '2. Solve 2x + 3 = 11.', '3. Find 3/4 of 20.'];
    await user.type(page().getByRole('textbox', { name: 'Your question' }), lines.join('{Shift>}{Enter}{/Shift}'));
    await user.click(page().getByRole('button', { name: 'Send' }));
    await tick(40);
    expect(net.asked).toHaveLength(n);
    expect(main().querySelectorAll('.ai-plan-list li')).toHaveLength(3);
    expect(text(main().querySelector('.ai-plan-head'))).toMatch(/about \d+ minutes/);
  });

  test('tutor page (204): ticking a problem off is saved', async () => {
    const plan = within(main().querySelector<HTMLElement>('.ai-plan-list')!);
    await user.click(plan.getByRole('checkbox', { name: /^1\. Simplify/ }));
    await tick(20);
    expect(PG.load().chats[0]!.messages[1]!.hwplan!.items[0]!.done).toBe(true);
    expect(text(document.querySelector('.ai-plan-head'))).toMatch(/1 done/);
  });

  test('tutor page (204): Work on it asks for hints only, on that problem', async () => {
    net.words = ['Start by subtracting 3.'];
    // the first problem is ticked off, so the first Work on it is the second problem's
    const plan = within(main().querySelector<HTMLElement>('.ai-plan-list')!);
    await user.click(plan.getAllByRole('button', { name: 'Work on it' })[0]!);
    await settled(100);
    await tick(20);
    const sent = net.asked[net.asked.length - 1]!.body.messages;
    expect(sent[0]!.content).toMatch(/Homework mode/);
    expect(sent[sent.length - 1]!.content).toMatch(/problem 2: Solve 2x \+ 3 = 11/);
  });
});

describe('print or save a chat (194)', () => {
  const printed = vi.fn();
  beforeAll(() => {
    vi.spyOn(window, 'print').mockImplementation(printed);
  });
  afterAll(() => {
    vi.restoreAllMocks();
  });

  test('tutor page (194): a chat prints (or saves as a PDF), or saves as a text file', async () => {
    const m = main() as HTMLElement & { __printed?: number };
    await user.click(page().getByRole('button', { name: 'Share, print or save this chat' }));
    await user.click(await page().findByRole('button', { name: 'Print or save as PDF' }));
    await tick(20);
    const chatText = PG.chatText(PG.load().chats[0]!);
    expect(printed).toHaveBeenCalledTimes(1);
    expect(m.__printed).toBeGreaterThan(50);
    expect(chatText).toMatch(/\[x\] 1\. Simplify/);
    expect(chatText).toMatch(/You: Help me with problem 2/);
    expect(chatText).toMatch(/Tutor: Start by subtracting 3\./);
  });

  test('tutor page (194): the print copy is cleared away afterwards', async () => {
    await expect.poll(() => document.getElementById('ai-print-view'), { timeout: 3000 }).toBeNull();
    expect(document.body).not.toHaveClass('print-chat');
  });
});

describe('deleting a chat (209)', () => {
  let id = '';

  test('tutor page (209): a confirmed deletion can be undone', async () => {
    id = PG.load().chats[0]!.id;
    const del = main().querySelector<HTMLElement>(`.ai-del[data-del="${id}"]`)!;
    expect(del).toHaveAccessibleName('Delete this chat');
    await user.click(del);
    await user.click(page().getByRole('button', { name: 'Delete chat' }));
    await tick(40);
    expect(PG.load().chats.some((c) => c.id === id)).toBe(false);
    expect(document.querySelector('.undo-toast')).toBeInTheDocument();
  });

  test('tutor page (209): Undo brings the chat back', async () => {
    await user.click(within(document.querySelector<HTMLElement>('.undo-toast')!).getByRole('button', { name: 'Undo' }));
    await tick(60);
    expect(PG.load().chats.some((c) => c.id === id)).toBe(true);
    expect(location.hash).toBe('#/tutor/' + id);
  });
});
