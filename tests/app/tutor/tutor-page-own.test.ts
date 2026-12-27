// The tutor's own page: a new chat on one question above the box, an answer streamed in with Copy, follow-ups and matching
// practice, where it came from, the chat saved and named in the address, the style and lesson sent with a question,
// New chat and saved chats, deleting, and the panel's ⤢ carrying its conversation to the page. (Its own place in the
// menu, with the floating button hidden, is CSS: tests/e2e/scenarios/tutor/tutor-panel-look.e2e.ts.)
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, text, tick, typeInto, user } from '../helpers/index.ts';
import { free, settled, answerWith } from '../helpers/stand-ins/tutor.ts';

const UI = TUTORUI,
  S = STORE,
  PG = TUTORPAGE;
const net = answerWith(['A clear answer about ', 'slope and lines.']);
const sent = () => net.asked[net.asked.length - 1]!.body.messages;

beforeAll(() => {
  localStorage.removeItem('procademy.chats.v1');
  S.reset();
  S.setProfile({ tutor: undefined, cpm: { book: 'cc2', lesson: '7.1.5' } });
  free();
});
afterAll(() => {
  net.restore();
  UI.close();
  localStorage.removeItem('procademy.chats.v1');
  S.setProfile({ tutor: undefined, cpm: null });
});

test('tutor plus button offers uploads, canvas, and guided learning', async () => {
  const m = await go('#/tutor');
  const plus = m.querySelector('#ai-attach');
  const menu = m.querySelector('#ai-add-menu');
  expect(plus).toHaveAttribute('popovertarget', 'ai-add-menu');
  expect(menu).toHaveAttribute('popover');
  expect([...menu!.querySelectorAll('.ai-add-main > .ai-add-option')].map((item) => item.textContent?.trim())).toEqual([
    'Upload files',
    'Take a photo',
    'Canvas',
    'Guided learning',
  ]);
  expect(menu?.querySelectorAll('.ai-add-option:disabled')).toHaveLength(0);
  expect(menu?.querySelector('#ai-google-option')).toBeNull();
  expect(m.querySelector('#ai-canvas-dialog')).toBeInTheDocument();
});

describe('a question is asked and answered', () => {
  test('tutor page: a new chat opens on one question above the box, with no starter cards', async () => {
    const m = await go('#/tutor');
    expect(m.querySelector('.ai-empty')).toContainElement(page().getByRole('heading', { level: 2 }));
    expect(m.querySelectorAll('.ai-starter')).toHaveLength(0);
    expect(page().getByRole('textbox', { name: 'Your question' })).toBeInTheDocument();
  });

  test('tutor page: a question is sent and the answer streams in', async () => {
    await typeInto(page().getByRole('textbox', { name: 'Your question' }), 'What is slope?');
    await user.click(page().getByRole('button', { name: 'Send' }));
    await page().findByRole('button', { name: 'Practice question' }, { timeout: 3000 });
    expect(main().querySelectorAll('.ai-msg.user')).toHaveLength(1);
    expect(text(main().querySelector('.ai-msg.bot'))).toMatch(/slope and lines/);
  });

  test('tutor page: each answer has Copy and follow-ups', () => {
    expect(page().getByRole('button', { name: 'Copy', hidden: true })).toBeInTheDocument();
    expect(page().getByRole('button', { name: 'Simpler', hidden: true })).toHaveAttribute(
      'data-follow',
      expect.stringMatching(/simply/),
    );
    expect(page().getByRole('button', { name: 'Practice question' })).toBeInTheDocument();
  });

  test('tutor page: it links to Procademy practice that matches', () => {
    const rel = [...main().querySelectorAll('.ai-related a')].map((a) => decodeURIComponent(a.getAttribute('href')!));
    expect(rel.length).toBeGreaterThanOrEqual(1);
    expect(rel.some((h) => /slope/.test(h))).toBe(true);
  });

  test('tutor page: each answer says where it came from and how long it took', () => {
    const meta = text(main().querySelector('.ai-meta'));
    expect(meta).toMatch(/Cloud/);
    expect(meta).toMatch(/\d\.\d s/);
  });

  test('tutor page: the chat is saved with a title, and the address names it', () => {
    const saved = PG.load().chats;
    expect(saved).toHaveLength(1);
    expect(saved[0]!.title).toMatch(/slope/i);
    expect(saved[0]!.messages).toHaveLength(2);
    expect(location.hash).toBe('#/tutor/' + saved[0]!.id);
  });

  test('tutor page: settings open from the toolbar', async () => {
    if (!main().querySelector('.ai-bar')) await go('#/tutor');
    const toolbar = within(main().querySelector<HTMLElement>('.ai-bar')!);
    expect(toolbar.getByRole('button', { name: 'Tutor settings' })).toHaveAttribute('popovertarget', 'ai-status');
    expect(toolbar.getByRole('group', { name: 'Tutor controls' })).toContainElement(
      toolbar.getByRole('button', { name: 'Tutor settings' }),
    );
    const details = main().querySelector('.ai-bar #ai-status');
    expect(details).toHaveAttribute('popover');
    expect(details).toHaveTextContent(/Tutor settings/);
    for (const id of ['ai-about', 'ai-level', 'ai-style', 'ai-lang']) {
      expect(details?.querySelector(`#${id}`)).toBeInTheDocument();
    }
    expect(details?.querySelector('#ai-size')).toBeInTheDocument();
    expect(details).toHaveTextContent(/How it runs/);
  });
});

describe('style and subject reach the model', () => {
  beforeAll(async () => {
    const style = main().querySelector<HTMLSelectElement>('#ai-style')!;
    style.value = 'short';
    style.dispatchEvent(new Event('change', { bubbles: true }));
    const about = main().querySelector<HTMLSelectElement>('#ai-about')!;
    about.value = 'lesson';
    about.dispatchEvent(new Event('change', { bubbles: true }));
    await user.click(page().getByRole('button', { name: 'More' }));
    await user.click(page().getByRole('button', { name: 'Simpler' }));
    await settled(80);
    await tick(40);
  });

  test('tutor page: the style, the class lesson and the level go with the question', () => {
    const sys = sent()[0]!.content;
    expect(sys).toMatch(/How to explain: Short/);
    expect(sys).toMatch(/CPM lesson: 7\.1\.5/);
    expect(sys).toMatch(/Explain at a level for: 7th grade/);
  });

  test('tutor page: a follow-up continues the same chat', () => {
    expect(sent().filter((x) => x.role === 'user')).toHaveLength(2);
    expect(PG.load().chats[0]!.messages).toHaveLength(4);
  });
});

describe('a second chat, then back to the first', () => {
  test('tutor page: New chat starts empty, and the old chat stays in the list', async () => {
    await user.click(page().getByRole('button', { name: 'New chat' }));
    await tick(40);
    expect(main().querySelectorAll('.ai-msg')).toHaveLength(0);
    expect(main().querySelectorAll('.ai-chat')).toHaveLength(1);
  });

  test('tutor page: opening a saved chat brings it back', async () => {
    await user.click(page().getByRole('button', { name: 'History' }));
    await user.click(within(page().getByRole('navigation', { name: 'Your chats' })).getAllByRole('link')[0]!);
    await tick(40);
    expect(main().querySelectorAll('.ai-msg')).toHaveLength(4);
  });

  test('tutor page: a chat can be deleted after an in-app confirmation', async () => {
    /** Delete, from the chat's own menu (⋮ beside it in History) */
    const del = async () => {
      const row = main().querySelector<HTMLElement>('.ai-chat')!;
      await user.click(within(row).getByRole('button', { name: /^More options for / }));
      await user.click(within(row).getByRole('menuitem', { name: 'Delete', hidden: true }));
    };
    await del();
    expect(PG.load().chats).toHaveLength(1);
    const dialog = page().getByRole('dialog', { name: 'Delete this chat?' });
    expect(dialog).toBeVisible();
    expect(dialog).toHaveTextContent(/permanently deleted from this device/i);
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(PG.load().chats).toHaveLength(1);
    await del();
    await user.click(page().getByRole('button', { name: 'Delete chat' }));
    await tick(40);
    expect(PG.load().chats).toHaveLength(0);
    expect(page().getByRole('button', { name: 'History' })).toHaveAttribute('aria-expanded', 'true');
  });
});

test('tutor page: ⤢ in the panel opens the conversation, and what it was about, as a full page', async () => {
  await go('#/skill/math7.circles');
  UI.open();
  UI.reset();
  await tick(20);
  const panel = within(document.getElementById('tutor')!);
  await typeInto(panel.getByRole('textbox', { name: 'Your question' }), 'What is a radius?');
  await user.click(panel.getByRole('button', { name: 'Send' }));
  await tick(30);
  await settled();
  await user.click(panel.getByRole('button', { name: 'Open the tutor as a full page' }));
  await tick(60);
  const carried = PG.load().chats[0];
  expect(location.hash).toMatch(/^#\/tutor\//);
  expect(carried).toBeTruthy();
  expect(carried!.messages).toHaveLength(2);
  expect(carried!.messages[0]!.content).toBe('What is a radius?');
  expect(carried!.about).toBe('carried');
  expect(JSON.stringify(carried!.carried)).toMatch(/circumference/i);
});

test('a pasted equation gets a topic title and its first reply appears while the request is open', async () => {
  await go('#/tutor/new');
  let finish!: (answer: string) => void;
  const request = new Promise<string>((resolve) => {
    finish = resolve;
  });
  const ask = vi.spyOn(TUTOR, 'ask').mockImplementationOnce(async (_messages, _context, onDelta) => {
    onDelta?.('Subtract five from both sides.');
    return request;
  });
  const name = vi.spyOn(TUTOR, 'complete').mockResolvedValueOnce('{"title":"Solving linear equations"}');
  try {
    await typeInto(page().getByRole('textbox', { name: 'Your question' }), '3x + 5 = 20');
    await user.click(page().getByRole('button', { name: 'Send' }));
    await page().findByText('Subtract five from both sides.');
    expect(page().getByRole('button', { name: 'Stop' })).toBeVisible();
    expect(PG.load().chats[0]!.title).not.toContain('3x');
    finish('Subtract five from both sides. Then divide by three.');
    await expect.poll(() => PG.load().chats[0]!.title).toBe('Solving linear equations');
  } finally {
    finish('Done.');
    ask.mockRestore();
    name.mockRestore();
  }
});

test('a message with no topic is named by its own words, and the first real question names the chat', async () => {
  await go('#/tutor/new');
  const name = vi.spyOn(TUTOR, 'complete').mockResolvedValue('{"title":"The Rise of the Mongol Empire"}');
  try {
    await typeInto(page().getByRole('textbox', { name: 'Your question' }), 'asdf');
    await user.click(page().getByRole('button', { name: 'Send' }));
    await settled();
    expect(PG.load().chats[0]!.title).toBe('asdf');
    expect(name).not.toHaveBeenCalled();

    name.mockResolvedValue('{"title":"Adding unlike fractions"}');
    await typeInto(
      page().getByRole('textbox', { name: 'Your question' }),
      'How do I add fractions with different bottoms?',
    );
    await user.click(page().getByRole('button', { name: 'Send' }));
    await expect.poll(() => PG.load().chats[0]!.title).toBe('Adding unlike fractions');
    expect(name).toHaveBeenCalledTimes(1);
  } finally {
    name.mockRestore();
  }
});

test('a greeting is named Saying hello, and a tutor that finds no topic keeps the name made here', async () => {
  await go('#/tutor/new');
  const name = vi.spyOn(TUTOR, 'complete').mockResolvedValue('{"title":""}');
  try {
    await typeInto(page().getByRole('textbox', { name: 'Your question' }), 'hi there');
    await user.click(page().getByRole('button', { name: 'Send' }));
    await settled();
    expect(PG.load().chats[0]!.title).toBe('Saying hello');
    expect(name).not.toHaveBeenCalled();

    await go('#/tutor/new');
    await typeInto(page().getByRole('textbox', { name: 'Your question' }), 'Tell me about the Mongol empire');
    await user.click(page().getByRole('button', { name: 'Send' }));
    await expect.poll(() => name.mock.calls.length).toBe(1);
    await settled();
    expect(PG.load().chats[0]!.title).toBe('Tutor discussion');
  } finally {
    name.mockRestore();
  }
});

test('history folds a crowded desktop sidebar and restores it when more space becomes available', async () => {
  await go('#/tutor');
  const original = window.matchMedia;
  let width = 1440;
  const media = vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
    const result = original(query);
    const min = /min-width: (\d+)px/.exec(query);
    const max = /max-width: (\d+)px/.exec(query);
    return min || max
      ? { ...result, matches: (!min || width >= Number(min[1])) && (!max || width <= Number(max[1])) }
      : result;
  });
  try {
    APP.railSide!(false);
    await user.click(page().getByRole('button', { name: 'History' }));
    expect(document.documentElement.classList.contains('side-rail')).toBe(false);
    width = 1050;
    APP.foldForHistory!(true);
    expect(document.documentElement.classList.contains('side-rail')).toBe(true);
    width = 1440;
    APP.foldForHistory!(true);
    expect(document.documentElement.classList.contains('side-rail')).toBe(false);
  } finally {
    media.mockRestore();
  }
});
