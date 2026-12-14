// Math words: the glossary (by grade, search, stars, a page per word), the words underlined in a lesson that show
// what they mean when tapped, and flashcards with spaced review.
import { screen, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, text, typeInto, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;
const WL = WORDS.LIST;

/** a word's card in the glossary, found by its heading */
const wordCard = (term: string) => page().getAllByRole('heading', { level: 3, name: term })[0]!.closest('article')!;
/** the glossary's word cards */
const wordCards = () => within(main().querySelector<HTMLElement>('#wd-list')!).queryAllByRole('article');
/** the grade buttons over the glossary */
const band = (name: string) => within(page().getByRole('group', { name: 'Grade' })).getByRole('button', { name });

beforeAll(() => {
  S.reset();
  S.setProfile({ grade: 7 });
});

describe('the glossary', () => {
  test('words: 150 or more words, each with its own id and a definition', () => {
    expect(WL.length).toBeGreaterThanOrEqual(150);
    expect(new Set(WL.map((w) => w.id)).size).toBe(WL.length);
    for (const w of WL) expect(w.def.length, w.id).toBeGreaterThan(15);
  });

  test('words: the glossary opens on the learner’s grade', async () => {
    await go('#/words');
    expect(band('7th')).toHaveAttribute('aria-pressed', 'true');
    expect(band('7th')).toHaveClass('on');
    expect(wordCards()).toHaveLength(WL.filter((w) => w.grade === 7).length);
  });

  test('words: search finds a word, with practice that uses it', async () => {
    await typeInto(page().getByRole('searchbox', { name: 'Find a word' }), 'slope');
    await user.click(band('All'));
    expect(page().getAllByRole('heading', { level: 3, name: 'slope' }).length).toBeGreaterThan(0);
    const practice = wordCards().flatMap((c) => within(c).queryAllByRole('link', { name: /^Practice:/ }));
    expect(practice.length).toBeGreaterThan(0);
    expect(practice[0]).toHaveAttribute('href', expect.stringMatching(/^#\/practice\//));
  });

  test('words: a star adds a word to your flashcards', async () => {
    await user.click(within(wordCard('slope')).getByRole('button', { name: 'Add to my flashcards' }));
    expect(S.get().profile.starredWords ?? []).toContain('slope');
  });

  test('words: a word has its own address', async () => {
    await go('#/words/absolute-value');
    const card = main().querySelector('#w-absolute-value');
    expect(card).toBeInTheDocument();
    expect(card).toHaveClass('focus');
  });
});

describe('tap-to-define in a lesson', () => {
  const plain = (h: string) => String(h).replace(/<[^>]+>/g, ' ');
  const sid = Object.keys(A.skills).find(
    (id) => /absolute value/i.test(plain(A.skills[id]!.learn || '')) && A.whereIs(id),
  )!;
  const lesson = () => main().querySelector<HTMLElement>('.learn')!;

  test('words: a lesson underlines each word once, never everyday words or math layout', async () => {
    await go('#/skill/' + encodeURIComponent(sid));
    expect(lesson().querySelectorAll('.term[data-word="absolute-value"]')).toHaveLength(1);
    expect(lesson().querySelector('.term[data-word="mean"]')).toBeNull();
    expect(lesson().querySelector('svg .term, .frac .term')).toBeNull();
  });

  test('words: tapping it shows what it means', async () => {
    await user.click(lesson().querySelector<HTMLElement>('.term[data-word="absolute-value"]')!);
    expect(screen.getByRole('dialog', { name: /absolute value/i })).toHaveTextContent(/distance from zero/);
  });

  test('words: Escape closes it', async () => {
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: /absolute value/i })).not.toBeInTheDocument();
    expect(document.querySelector('.term-pop')).toBeNull();
  });

  test('words: underlining changes nothing in the lesson’s text', () => {
    const dl = document.createElement('div');
    dl.innerHTML = A.skills[sid]!.learn!;
    const before = dl.textContent;
    const nLinked = VOCAB.linkify(dl);
    expect(nLinked).toBeGreaterThanOrEqual(1);
    expect(dl.textContent).toBe(before);
    expect(dl.querySelectorAll('.term')).toHaveLength(nLinked);
  });
});

describe('flashcards', () => {
  const term = () => text(main().querySelector('.fc-term'));
  const flip = () => user.click(page().getByRole('button', { name: /^Flip the card \(Space\)/ }));
  const knew = () => user.click(page().getByRole('button', { name: /^I knew it/ }));
  const notYet = () => user.click(page().getByRole('button', { name: /^Not yet/ }));
  let secondTerm = '';

  test('cards: your starred words are a deck', async () => {
    await go('#/words/cards');
    expect(page().getByRole('radio', { name: /Your starred words/ })).toBeEnabled();
  });

  test('cards: flipping shows the definition and two honest buttons', async () => {
    await user.click(page().getByRole('radio', { name: /Words for your grade/ }));
    await user.click(page().getByRole('button', { name: 'Start a set of 12 cards' }));
    await flip();
    expect(main().querySelector('.fc-def')).toBeInTheDocument();
    expect(page().getByRole('button', { name: /^I knew it/ })).toBeInTheDocument();
    expect(page().getByRole('button', { name: /^Not yet/ })).toBeInTheDocument();
  });

  test('cards: a word you knew comes back in 3 days', async () => {
    const firstTerm = term();
    await knew();
    const w1 = WL.find((w) => w.term === firstTerm)!;
    expect(S.get().words[w1.id]!.ivl).toBe(3);
    expect(S.get().words[w1.id]!.due).toBe(S.dayShift(S.today(), 3));
  });

  test('cards: a word you didn’t know comes back tomorrow', async () => {
    secondTerm = term();
    await flip();
    await notYet();
    const w2 = WL.find((w) => w.term === secondTerm)!;
    expect(S.get().words[w2.id]!.ivl).toBe(1);
    expect(S.get().words[w2.id]!.due).toBe(S.dayShift(S.today(), 1));
  });

  test('cards: a missed word comes back later in the same set, then a summary', async () => {
    let seenAgain = false;
    for (let k = 0; k < 30 && main().querySelector('.flashcard'); k++) {
      if (term() === secondTerm) seenAgain = true;
      await flip();
      await knew();
    }
    expect(seenAgain).toBe(true);
    expect(main().querySelector('.summary')).toBeInTheDocument();
    expect(main()).toHaveTextContent(/words known/);
  });

  test('cards: knowing 25 words earns Word wise', () => {
    for (const w of WL.slice(0, 25)) S.setWord(w.id, { ivl: 3, due: S.today() });
    BADGES.check(true);
    expect(S.get().badges.words25).toBeTruthy();
  });
});
