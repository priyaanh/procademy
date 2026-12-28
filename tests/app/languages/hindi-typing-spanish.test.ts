// Languages: the Hindi course (386) and its flashcards, typing practice with math words, and math questions in
// Spanish (387). (Listen showing only with a Hindi voice is CSS: tests/e2e/scenarios/languages/hindi-listen.e2e.ts.)
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, tick, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;

beforeAll(() => {
  S.reset();
});
afterAll(() => {
  S.reset();
});

describe('the Hindi course', () => {
  const hc = A.courseById('hindi'),
    hids = hc ? A.courseSkills(hc) : [];

  test('hindi: a beginners’ course of 10 units, from the alphabet to sentences, with an honest grade label', () => {
    expect(hc).toBeTruthy();
    expect(hc!.units).toHaveLength(10);
    expect(hids.length).toBeGreaterThanOrEqual(30);
    expect(hids.every((id) => A.skills[id] && id.startsWith('hi.'))).toBe(true);
    expect(hc!.blurb).toMatch(/listed at grade 6/);
  });

  test('hindi (386): family, food, school, colors, days and months, greetings and question words', () => {
    for (const id of [
      'hi.family',
      'hi.food',
      'hi.school',
      'hi.colors',
      'hi.days',
      'hi.months',
      'hi.greetings',
      'hi.question-words',
    ])
      expect(hids).toContain(id);
  });

  test('hindi: spellings are checked against a transliteration of the Devanagari', () => {
    expect(HINDI.translit('किताब')).toBe('kitaaba');
    expect(HINDI.spells('कमल', 'kamal')).toBeTruthy();
    expect(HINDI.spells('कमल', 'kalam')).toBeFalsy();
    expect(HINDI.spells('सितंबर', 'sitambar')).toBeTruthy();
  });

  test('hindi: Devanagari in questions and choices is marked as Hindi', () => {
    const hq = A.question('hi.to-be', 'lang-1');
    expect(hq.choices).toHaveLength(4);
    for (const c of hq.choices!) expect(c).toMatch(/lang="hi"/);
    expect(hq.prompt).toMatch(/lang="hi"/);
  });

  test('hindi: practice shows Devanagari', async () => {
    const m = await go('#/practice/hi.consonants-1');
    expect(m.querySelector('.question .hi[lang="hi"], .choices .hi[lang="hi"]')).toBeInTheDocument();
  });
});

describe('Hindi flashcards', () => {
  const hd = VOCAB.deckOf('hindi');
  let hWord: (typeof hd)[number] | undefined;

  test('hindi cards: every course word is a card, with an id kept apart from the math words', () => {
    expect(hd).toHaveLength(HINDI.WORDS.length);
    expect(hd.length).toBeGreaterThanOrEqual(100);
    for (const c of hd) {
      expect(c.hindi).toBeTruthy();
      expect(c.id).toMatch(/^h-[a-z0-9-]{1,38}$/);
    }
    expect(new Set(hd.map((c) => c.id)).size).toBe(hd.length);
  });

  test('hindi cards: #/words/cards/hindi opens on the Hindi deck, with a way back to the course', async () => {
    await go('#/words/cards/hindi');
    expect(page().getByRole('radio', { name: /Hindi words/ })).toBeChecked();
    expect(page().getByRole('link', { name: /Hindi for beginners/ })).toHaveAttribute('href', '#/course/hindi');
  });

  test('hindi cards: Devanagari on the front', async () => {
    await user.click(page().getByRole('button', { name: 'Start a set of 12 cards' }));
    await tick(10);
    const front = main().querySelector('.fc-term');
    hWord = hd.find((c) => c.term === text(front));
    expect(front).toHaveAttribute('lang', 'hi');
    expect(hWord).toBeTruthy();
  });

  test('hindi cards: the meaning and how to say it on the back', async () => {
    await user.click(page().getByRole('button', { name: 'Flip the card (Space)' }));
    await tick(5);
    expect(text(main().querySelector('.fc-def'))).toBe(hWord!.def);
    expect(main().querySelector('.flashcard')).toHaveTextContent(/Say it: /);
  });

  test('hindi cards: spaced review, and Hindi words don’t count as math words', async () => {
    await user.click(page().getByRole('button', { name: /^I knew it/ }));
    await tick(5);
    expect(S.get().words[hWord!.id]!.ivl).toBe(3);
    expect(S.get().words[hWord!.id]!.due).toBe(S.dayShift(S.today(), 3));
    expect(VOCAB.known()).toBe(0);
    expect(VOCAB.hindiKnown()).toBe(1);
  });
});

describe('typing practice', () => {
  test('typing: words per minute from the words typed right (capitals don’t matter), accuracy from the letters', () => {
    const sc = TYPING.score(['least', 'common', 'multiple'], ['least', 'comon', 'Multiple'], 60000, 20, 19);
    expect(sc.wpm).toBe(3);
    expect(sc.accuracy).toBe(95);
    expect(sc.good).toBe(2);
    expect(sc.missed.join()).toBe('common');
  });

  test('typing: math words and meanings, only letters a keyboard has', () => {
    const tp = TYPING.passage('defs', 12, 'z');
    expect(TYPING.passage('words', 12, 'a').join(' ')).toBe(TYPING.passage('words', 12, 'a').join(' '));
    expect(TYPING.passage('words', 12, 'a').length).toBeGreaterThanOrEqual(12);
    expect(tp.length).toBeGreaterThanOrEqual(12);
    for (const w of tp) expect(w).toMatch(/^[A-Za-z0-9,.;:'()/-]+$/);
  });

  test('typing: a card on the Tools page', async () => {
    const m = await go('#/tools');
    expect(m.querySelector('a.tool[href="#/typing"]')).toBeInTheDocument();
  });

  test('typing: choose what to type and how long', async () => {
    const m = await go('#/typing');
    expect(page().getByRole('button', { name: 'Start typing' })).toBeInTheDocument();
    expect(within(m.querySelector<HTMLElement>('.crumbs')!).getByRole('link', { name: /Tools/ })).toHaveAttribute(
      'href',
      '#/tools',
    );
    expect(within(m.querySelector<HTMLElement>('#ty-kind')!).getAllByRole('radio')).toHaveLength(2);
  });

  test('typing: the box has the keyboard and the first word is marked', async () => {
    await user.click(page().getByRole('button', { name: 'Start typing' }));
    await tick(10);
    const m = main() as HTMLElement & { __run?: { words: string[] } };
    const box = page().getByRole('textbox', { name: 'Type the highlighted word, then press Space' });
    expect(box).toHaveFocus();
    expect(m.querySelector('.ty-w.now')).toBeInTheDocument();
    expect(text(m.querySelector('.ty-w.now'))).toBe(m.__run!.words[0]);
  });

  test('typing: Space moves on, the last word finishes the set, and the best speed is kept', async () => {
    const m = main() as HTMLElement & {
      __run?: { words: string[] };
      __typing?: { of: number; good: number; missed: string[] };
    };
    const words = m.__run!.words;
    const box = page().getByRole('textbox', { name: 'Type the highlighted word, then press Space' });
    // the second word with a slip
    await user.type(box, words.map((w, k) => (k === 1 ? w + 'x' : w)).join(' '));
    await tick(10);
    expect(m.__typing).toBeTruthy();
    expect(m.__typing!.of).toBe(words.length);
    expect(m.__typing!.good).toBe(words.length - 1);
    expect(m.__typing!.missed[0]).toBe(words[1]);
    expect(S.get().profile.typing!.best!.words).toBeGreaterThan(0);
    expect(m.querySelector('.ty-stats')).toBeInTheDocument();
  });
});

describe('math questions in Spanish', () => {
  test('spanish (387): at least 100 skills have Spanish', () => {
    expect(ESQ.SKILLS.length).toBeGreaterThanOrEqual(100);
    for (const id of ESQ.SKILLS) {
      expect(A.skills[id], id).toBeTruthy();
      expect(A.whereIs(id), id).toBeTruthy();
    }
  });

  test('spanish: every question of every covered skill has Spanish, with no English left', () => {
    const missing: string[] = [],
      english: string[] = [];
    for (const id of ESQ.SKILLS)
      for (let k = 0; k < 25; k++) {
        const es = ESQ.translate(A.question(id, 'es' + k));
        if (!es) {
          missing.push(id + ':es' + k);
          continue;
        }
        const words = es.replace(/<svg[\s\S]*?<\/svg>|<table[\s\S]*?<\/table>|<[^>]+>/g, ' ');
        if (/(^|[^\p{L}])(the|what|how many|which|find|write|give your)(?![\p{L}])/iu.test(words))
          english.push(id + ':es' + k);
      }
    expect(missing).toEqual([]);
    expect(english).toEqual([]);
  });

  test('spanish: only skills written in Spanish, and only when the learner chose it', () => {
    const eq = A.question('g4.divide-remainders', 'lang-2');
    expect(ESQ.translate(eq)).toMatch(/^Divide\.|tiene/);
    expect(ESQ.translate(A.question('g6.gcf-lcm', 'x'))).toBeNull();
    expect(ESQ.prompt(eq)).toBe(eq.prompt);
  });

  describe('in practice', () => {
    let esq: HTMLElement, sw: HTMLElement;

    test('spanish: Questions in Spanish is in the practice Settings menu, off at first', async () => {
      await go('#/practice/g4.divide-remainders');
      await user.click(page().getByRole('button', { name: 'Settings' }));
      const opt = page().getByRole('checkbox', { name: /Questions in Spanish/ });
      expect(opt).not.toBeChecked();
      expect(main().querySelector('.es-switch')).not.toBeInTheDocument();
    });

    test('spanish: the question shows in Spanish, kept per learner', async () => {
      await user.click(page().getByRole('checkbox', { name: /Questions in Spanish/ }));
      await tick(20);
      esq = main().querySelector<HTMLElement>('.question .es-q')!;
      sw = page().getByRole('button', { name: 'Show this question in English' });
      expect(S.get().profile.player!.es).toBe(true);
      expect(esq).toHaveAttribute('lang', 'es');
      expect(text(esq)).toMatch(/¿|Divide|Resta|Suma/);
      expect(sw).toBeInTheDocument();
    });

    test('spanish: the English is a tap away', async () => {
      await user.click(sw);
      await tick(5);
      const m = main() as HTMLElement & { __session?: ReturnType<typeof ENGINE.start> };
      const prompt = document.createElement('div');
      prompt.innerHTML = m.__session!.items[m.__session!.i]!.q.prompt;
      expect(esq).toHaveAttribute('lang', 'en');
      expect(text(esq).replace(/\s/g, '')).toBe(text(prompt).replace(/\s/g, ''));
      expect(sw).toHaveAttribute('aria-pressed', 'true');
      expect(sw).toHaveTextContent(/español/);
    });

    test('spanish: and back to Spanish', async () => {
      await user.click(sw);
      await tick(5);
      expect(esq).toHaveAttribute('lang', 'es');
      expect(sw).toHaveAttribute('aria-pressed', 'false');
    });
  });

  test('spanish: no option on a skill without Spanish', async () => {
    const m = await go('#/practice/g6.gcf-lcm');
    expect(m.querySelector('#opt-es')).not.toBeInTheDocument();
    expect(m.querySelector('.es-switch')).not.toBeInTheDocument();
  });
});
