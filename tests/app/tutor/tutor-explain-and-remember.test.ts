// The tutor's ways to explain and its language, what it remembers from practice (worked out on this device, can be
// switched off or forgotten), and homework lines checked by Procademy's calculator before the AI sees them.
import { beforeAll, describe, expect, test } from 'vitest';

const PG = TUTORPAGE,
  TU = TUTOR,
  UI = TUTORUI,
  S = STORE;
type Chat = Parameters<typeof PG.contextFor>[0];

/** what a chat tells the tutor, for a chat with these choices */
const ctxOf = (o: Partial<Chat>) =>
  PG.contextFor({
    id: 'c',
    title: '',
    created: 0,
    updated: 0,
    about: 'general',
    level: 'auto',
    style: 'steps',
    lang: 'en',
    messages: [],
    ...o,
  } as Chat);

beforeAll(() => {
  localStorage.removeItem('procademy.chats.v1');
  S.reset();
  S.setProfile({ welcomed: true, grade: 7, tutor: undefined, cpm: { book: 'cc2', lesson: '3.1.2' } });
});

describe('ways to explain, and the language', () => {
  test('tutor: an "Ask me questions" mode and a "Teach it back" mode', () => {
    expect(ctxOf({ style: 'socratic' }).style).toMatch(/Socratic/);
    expect(ctxOf({ style: 'teach' }).style).toMatch(/Teach it back/);
  });

  test('tutor: explanations in Spanish or Hindi', () => {
    expect(TU.contextText(ctxOf({ lang: 'hi' }))).toMatch(/Reply in Hindi/);
    expect(TU.contextText(ctxOf({ lang: 'es' }))).toMatch(/Reply in Spanish/);
    expect(TU.contextText(ctxOf({ lang: 'en' }))).not.toMatch(/Language:/);
  });

  test('tutor: the language survives a long context being cut', () => {
    expect(TU.contextText({ ...ctxOf({ lang: 'es' }), notes: 'x'.repeat(5000) })).toMatch(/Language: Reply in Spanish/);
  });
});

describe('what it remembers', () => {
  beforeAll(() => {
    S.addMissed('math7.add-negatives', 'mm1');
    S.addMissed('math7.add-negatives', 'mm2');
  });

  test('tutor: it remembers what was missed in practice, and says so with a question', () => {
    expect(UI.memoryItems().some((x) => /Adding negative numbers \(2 missed questions\)/.test(x.text))).toBe(true);
    expect(UI.plan('help', [], ctxOf({}), []).ctx?.memory).toMatch(/missed in practice/);
  });

  test('tutor: remembering can be switched off', () => {
    UI.setPref({ memory: false });
    expect(UI.memoryItems()).toHaveLength(0);
    expect(UI.plan('help', [], ctxOf({}), []).ctx?.memory).toBeFalsy();
  });

  test('tutor: Forget clears what it remembers', () => {
    UI.setPref({ memory: true, memoryFrom: Date.now() + 1 });
    expect(UI.memoryItems()).toHaveLength(0);
    UI.setPref({ memoryFrom: 0 });
  });
});

test('tutor: finished homework lines are checked with the calculator first (and a line with a letter is left to the tutor)', () => {
  const cw = PG.checkWork('1. 3/4 + 1/6 = 11/12\n2. 2/3 x 3/4 = 1/3\n3) 12 × 3 = 36\nx + 2 = 5');
  expect(cw).toHaveLength(3);
  expect(cw[0]!.ok).toBe(true);
  expect(cw[1]!.ok).toBe(false);
  expect(cw[1]!.right).toBe('1/2');
  expect(cw[2]!.ok).toBe(true);
});
