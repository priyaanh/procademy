// The tutor's own page: starters with the class lesson, an answer streamed in with Copy, follow-ups and matching
// practice, where it came from, the chat saved and named in the address, the style and lesson sent with a question,
// New chat and saved chats, deleting, and the panel's ⤢ carrying its conversation to the page. (Its own place in the
// menu, with the floating button hidden, is CSS: tests/e2e/scenarios/tutor/tutor-panel-look.e2e.ts.)
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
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

describe('a starter asks its question', () => {
  test('tutor page: it opens with starters, including the class lesson', async () => {
    const m = await go('#/tutor');
    expect(m.querySelectorAll('.ai-starter').length).toBeGreaterThanOrEqual(6);
    expect(page().getByRole('button', { name: /Explain my class lesson/ })).toBeInTheDocument();
  });

  test('tutor page: a starter asks its question and the answer streams in', async () => {
    await user.click(page().getByRole('button', { name: 'Slope' }));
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

  test('tutor page: details open from the toolbar', () => {
    const toolbar = within(main().querySelector<HTMLElement>('.ai-bar')!);
    expect(toolbar.getByRole('button', { name: 'Tutor details' })).toHaveAttribute('popovertarget', 'ai-status');
    const details = main().querySelector('.ai-bar #ai-status');
    expect(details).toHaveAttribute('popover');
    expect(details).toHaveTextContent(/Tutor details/);
    expect(details).toHaveTextContent(/How it runs/);
  });
});

describe('style and subject reach the model', () => {
  beforeAll(async () => {
    await user.selectOptions(page().getByRole('combobox', { name: 'How to explain' }), 'short');
    await user.selectOptions(page().getByRole('combobox', { name: 'Ask about' }), 'lesson');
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

  test('tutor page: a chat can be deleted', async () => {
    await user.click(page().getByRole('button', { name: 'Delete this chat' }));
    await tick(40);
    expect(PG.load().chats).toHaveLength(0);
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
