// Practice on any topic: how hard the questions are; the reason after every answer; Your topics, with questions kept
// on this device for offline and printing; and the topics practiced, for Progress. The free AI service that writes
// the questions is a stand-in here (tests/app/helpers/practice-page.ts), answering at once.
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, text, user } from '../helpers/index.ts';
import { seventhGrader, standInWriter } from '../helpers/practice-page.ts';

const LEVEL = 'procademy.topiclevel.v1';
let writer: ReturnType<typeof standInWriter>;

/** pick a choice on screen, the right one ("Right 3") or the first wrong one ("Wrong 3a"); they are shuffled */
const pick = (right: boolean) =>
  user.click(page().getAllByRole('button', { name: right ? /^Right \d+$/ : /^Wrong \d+[abc]$/ })[0]!);
const feedback = () => document.getElementById('feedback')!;
/** the row of a topic in Your topics */
const topicRow = (name: string) =>
  within(page().getByRole('region', { name: 'Your topics' }))
    .getAllByRole('listitem')
    .find((li) => text(li).includes(name))!;

beforeAll(() => {
  seventhGrader();
  writer = standInWriter();
});
afterAll(() => writer.restore());

describe('how hard, and the reason after every answer', () => {
  test('topic level: Harder is asked for and shown, with no label about who wrote the questions', async () => {
    await go('#/unlimited/topics');
    await user.selectOptions(page().getByRole('combobox', { name: 'How hard' }), 'harder');
    await go('#/unlimited/topic/7/tides');
    await page().findAllByRole('button', { name: /^Right \d+$|^Wrong \d+[abc]$/ });
    expect(text(main().querySelector('.question .lead'))).toMatch(/· Harder$/i);
    expect(writer.systems[0]).toMatch(/harder than usual/);
    expect(text(main())).not.toMatch(/\bAI\b/);
  });

  test('topic explanations: the reason, on a line of its own', async () => {
    await pick(false);
    expect(feedback()).toHaveTextContent(/Not quite\. The answer is Right 1\. Because of 1\./);
    expect(within(feedback()).getByText('Because of 1.')).toHaveClass('tp-why');
  });

  test('topic explanations: a question without a reason offers Explain this answer', async () => {
    await user.click(page().getByRole('button', { name: 'Next question' }));
    await pick(true);
    expect(within(feedback()).getByRole('button', { name: 'Explain this answer' })).toBeInTheDocument();
  });

  test('topic explanations: the summary lists the ones to look at again; questions are kept at their level', async () => {
    await user.click(page().getByRole('button', { name: 'End session' }));
    const missed = main().querySelector('.tp-missed');
    expect(main()).toHaveTextContent(/To look at again/);
    expect(missed).toHaveTextContent(/Tide question 1\?/);
    expect(missed).toHaveTextContent(/You chose Wrong 1/);
    expect(TOPICS.savedFor('tides', 7, 'harder').length).toBeGreaterThanOrEqual(2);
    expect(TOPICS.savedFor('tides', 7, '')).toHaveLength(0);
  });

  test('topic level: Easier starts with the shorter built-in questions', async () => {
    localStorage.setItem(LEVEL, 'easier');
    await go('#/unlimited/topic/7/Photosynthesis');
    const sizeOf = (x: (typeof TOPIC_BANK)['photosynthesis'][number]) => x[0].length + x[1].join(' ').length / 2,
      sizes = TOPIC_BANK.photosynthesis!.map(sizeOf).sort((a, b) => a - b),
      first = TOPIC_BANK.photosynthesis!.find((x) => x[0] === text(main().querySelector('.question p')));
    expect(first).toBeDefined();
    expect(sizeOf(first!)).toBeLessThanOrEqual(sizes[0]! + 40);
    localStorage.removeItem(LEVEL);
  });
});

describe('your topics, offline and printed', () => {
  test('your topics: each topic practiced, with how it’s going (in place of the recent chips)', async () => {
    await go('#/unlimited/topics');
    const row = topicRow('Tides');
    expect(row).toHaveTextContent(/2 questions, 50% right/);
    expect(within(row).getByRole('link', { name: 'Practice' })).toHaveAttribute('href', '#/unlimited/topic/7/tides');
    expect(within(main().querySelector<HTMLElement>('#ul-topic')!).queryByText(/Recent/)).toBeNull();
  });

  test('offline: a topic’s Offline shows what is kept, Keep 30 and Print', async () => {
    const row = topicRow('Tides');
    await user.click(within(row).getByRole('button', { name: 'Offline' }));
    expect(within(row).getByRole('button', { name: 'Offline' })).toHaveAttribute('aria-expanded', 'true');
    expect(row).toHaveTextContent(/questions kept on this device/);
    expect(within(row).getByRole('button', { name: 'Keep 30 for offline' })).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Print or save as PDF' })).toBeInTheDocument();
  });

  test('offline: Keep 30 writes them now and keeps them on this device', async () => {
    const row = topicRow('Tides');
    await user.click(within(row).getByRole('button', { name: 'Keep 30 for offline' }));
    await waitFor(() => expect(row).toHaveTextContent(/All set/), { timeout: 6000 });
    expect(TOPICS.savedFor('tides', 7).length).toBeGreaterThanOrEqual(30);
    expect(row).toHaveTextContent(/30 questions kept/);
  });

  test('offline: a topic prints as a worksheet with its answers, to save as a PDF', async () => {
    await user.click(within(topicRow('Tides')).getByRole('button', { name: 'Print or save as PDF' }));
    await waitFor(() => expect(main().querySelectorAll('.ws-q')).toHaveLength(30));
    expect(within(main().querySelector<HTMLElement>('.ws-head')!).getByRole('heading', { level: 1 })).toHaveTextContent(
      /^Tides$/,
    );
    expect(main().querySelector('.ws-key')).not.toBeNull();
    expect(main().querySelector('a[href="#/unlimited/topics"]')).not.toBeNull();
  });

  describe('without the internet', () => {
    let asked = 0;
    beforeAll(() => {
      asked = writer.systems.length;
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    });
    afterAll(() => vi.restoreAllMocks());

    test('offline: without the internet a topic starts with its kept questions, asking no one', async () => {
      await go('#/unlimited/topic/7/tides');
      expect(page().getAllByRole('button', { name: /^Right \d+$|^Wrong \d+[abc]$/ })).toHaveLength(4);
      expect((main() as HTMLElement & { __tp?: { source?: string } }).__tp!.source).toBe('saved');
      expect(writer.systems).toHaveLength(asked);
    });

    test('offline: a new topic says so plainly, with no wait', async () => {
      await go(`#/unlimited/topic/7/${encodeURIComponent('sea glass')}`);
      expect(main()).toHaveTextContent(/written online\. Connect to the internet/);
      expect(writer.systems).toHaveLength(asked);
    });
  });
});

test('progress: the topics practiced, each with how it’s going, for Progress', () => {
  const card = TOPICS.progressCard();
  expect(card).toMatch(/<b>Tides<\/b>/);
  expect(card).toMatch(/50% right/);
  expect(card).not.toMatch(/Photosynthesis/);
});
