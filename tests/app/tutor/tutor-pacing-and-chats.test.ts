// The tutor, easier to use: a long answer a step at a time, a picture of the subject and a clear thinking line, Help
// with this page without the learner's name, answers read aloud; then the tutor page's chats: search, pin, rename.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { TutorMsg } from '../../../src/tutor/tutor-ui.ts';
import { go, main, page, returningLearner, typeInto, user } from '../helpers/index.ts';

const S = STORE,
  TU = TUTOR,
  UI = TUTORUI;

beforeAll(() => {
  S.reset();
  returningLearner();
});

describe('a long answer comes a step at a time', () => {
  const paced = document.createElement('div');
  const msg: TutorMsg = { role: 'assistant', content: 'x' };
  const shownSteps = () => [...paced.querySelectorAll('li')].filter((li) => !li.hidden).length;
  /** the closing line after the steps ("So x = 7.") */
  const closing = () => paced.querySelector<HTMLElement>('p:last-of-type')!;

  beforeAll(() => {
    paced.innerHTML = TU.render(
      'Here is how.\n1. Add 7 to both sides: 3x = 21.\n2. Divide by 3: x = 7.\n3. Check it: 3(7) − 7 = 14.\nSo x = 7.',
    );
    document.body.appendChild(paced);
    UI.pace(paced, msg);
  });
  afterAll(() => paced.remove());

  test('tutor: a numbered answer shows one step at a time', () => {
    expect(shownSteps()).toBe(1);
    expect(paced.querySelector('.pace')).toHaveTextContent(/Next step \(2 of 3\)/);
    expect(closing().hidden).toBe(true);
  });

  test('tutor: Next step shows the next one', async () => {
    await user.click(within(paced).getByRole('button', { name: /^Next step/ }));
    expect(shownSteps()).toBe(2);
    expect(msg.paceStep).toBe(2);
  });

  test('tutor: Show all steps shows the rest', async () => {
    await user.click(within(paced).getByRole('button', { name: 'Show all steps' }));
    expect(shownSteps()).toBe(3);
    expect(paced.querySelector('.pace')).not.toBeInTheDocument();
    expect(closing().hidden).toBe(false);
  });
});

test('tutor: Show me a picture asks for one of the subject; a clear thinking line', () => {
  expect(UI.pictureAsk([{ role: 'user', content: 'What is a volcano?' }])).toBe('Show me a picture of a volcano');
  expect(UI.thinkingHtml()).toMatch(/Thinking/);
});

describe('Help with this page', () => {
  // jsdom has no innerText (the words a page shows, which pageText reads): the words, as a browser would give them
  const had = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'innerText');
  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'innerText', {
      configurable: true,
      get(this: HTMLElement) {
        return this.textContent;
      },
    });
  });
  afterAll(() => {
    if (had) Object.defineProperty(HTMLElement.prototype, 'innerText', had);
    else Reflect.deleteProperty(HTMLElement.prototype, 'innerText');
  });

  test('tutor: Help with this page describes the page without the learner’s name', async () => {
    S.setProfile({ name: 'Priyaan' });
    await go('#/');
    expect(page().getAllByText(/Priyaan/).length).toBeGreaterThan(0); // the page itself greets them by name
    expect(UI.pageText()).toMatch(/the student/);
    expect(UI.pageText()).not.toMatch(/Priyaan/);
  });
});

describe('read answers aloud', () => {
  afterAll(() => {
    UI.setPref({ voice: false });
    vi.restoreAllMocks();
  });

  test('tutor: with Read aloud on, an answer is read out', () => {
    // a browser that can speak (jsdom has no speech), and what it is asked to say
    vi.spyOn(COACH, 'canSpeak').mockReturnValue(true);
    const say = vi.spyOn(COACH, 'say').mockReturnValue(true);
    UI.setPref({ voice: true });
    UI.speak({ role: 'assistant', content: 'Seven.' });
    expect(say).toHaveBeenCalledWith(expect.stringMatching(/Seven/));
  });
});

describe('the tutor page: pin, rename, search, homework help', () => {
  const chats = () => [...document.querySelectorAll<HTMLElement>('#main .ai-chat')];
  /** a chat's own menu (⋮ beside it in History), opened, and one of its items */
  const fromMenu = async (row: HTMLElement, item: string) => {
    await user.click(within(row).getByRole('button', { name: /^More options for / }));
    await user.click(within(row).getByRole('menuitem', { name: item, hidden: true }));
  };

  beforeAll(() => {
    localStorage.setItem(
      'procademy.chats.v1',
      JSON.stringify({
        chats: ['Slope', 'Circles', 'Fractions', 'Percents'].map((t, k) => ({
          id: 'z' + k,
          title: t,
          created: k,
          updated: Date.now() - k * 1000,
          about: 'general',
          level: 'auto',
          style: 'steps',
          messages: [
            { role: 'user', content: t + ' question' },
            { role: 'assistant', content: 'About ' + t },
          ],
        })),
      }),
    );
  });
  afterAll(() => localStorage.removeItem('procademy.chats.v1'));

  test('tutor page: History starts closed and shows a search button when opened', async () => {
    await go('#/tutor');
    const history = page().getByRole('button', { name: 'History' });
    expect(history).toHaveAttribute('aria-expanded', 'false');
    expect(page().queryByRole('navigation', { name: 'Your chats' })).not.toBeInTheDocument();
    expect(main().querySelectorAll('.ai-msg')).toHaveLength(0);
    await user.click(history);
    expect(history).toHaveAttribute('aria-expanded', 'true');
    expect(page().getByRole('button', { name: 'Search chats' })).toBeInTheDocument();
    expect(page().queryByRole('searchbox', { name: 'Search your chats' })).not.toBeInTheDocument();
    await user.click(page().getByRole('button', { name: 'Tutor settings' }));
    const style = page().getByRole('combobox', { name: 'How to explain', hidden: true });
    expect(within(style).getByRole('option', { name: 'Homework help: hints only', hidden: true })).toHaveValue(
      'homework',
    );
    await user.click(page().getByRole('button', { name: 'Close tutor settings', hidden: true }));
  });

  test('tutor page: a pinned chat goes to the top', async () => {
    const fractions = chats().find((c) => c.dataset.chat === 'z2')!;
    await fromMenu(fractions, 'Pin');
    expect(TUTORPAGE.load().chats.find((c) => c.id === 'z2')!.pinned).toBe(true);
    expect(chats()[0]!.dataset.chat).toBe('z2');
  });

  test('tutor page: a chat can be renamed', async () => {
    const circles = chats().find((c) => c.dataset.chat === 'z1')!;
    await fromMenu(circles, 'Rename');
    await typeInto(page().getByRole('textbox', { name: 'Chat name' }), 'Circle areas');
    await user.click(page().getByRole('button', { name: 'Save' }));
    expect(TUTORPAGE.load().chats.find((c) => c.id === 'z1')!.title).toBe('Circle areas');
  });

  test('tutor page: search shows recent chats and finds titles and messages', async () => {
    const search = page().getByRole('button', { name: 'Search chats' });
    await user.click(search);
    const dialog = page().getByRole('dialog', { name: 'Search chats' });
    const find = within(dialog).getByRole('searchbox', { name: 'Search your chats' });
    expect(find).toHaveFocus();
    expect(within(dialog).getByRole('heading', { name: 'Recent chats' })).toBeInTheDocument();
    expect(within(dialog).getAllByRole('link')[0]).toHaveTextContent('Slope');
    await typeInto(find, 'circle areas');
    expect(within(dialog).getByRole('link', { name: /Circle areas/ })).toHaveAttribute('href', '#/tutor/z1');
    await typeInto(find, 'about percents');
    expect(within(dialog).getAllByRole('link')).toHaveLength(1);
    expect(within(dialog).getByRole('link', { name: /Percents/ })).toHaveAttribute('href', '#/tutor/z3');
    expect(chats()).toHaveLength(4);
    await typeInto(find, 'no such chat');
    expect(within(dialog).queryByRole('link')).not.toBeInTheDocument();
    expect(within(dialog).getByText('No matching chats.')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Close chat search' }));
    expect(dialog).not.toHaveAttribute('open');
    expect(search).toHaveFocus();
  });
});
