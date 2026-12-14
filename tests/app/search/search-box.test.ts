// The search box in the header: it grows when selected, shows results as you type, and the arrow keys and Enter pick
// one; then the Practice page's topic box, which sends a math topic to Procademy's own questions and anything else
// to questions the AI writes (a stand-in here).
import { waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, typeInto, user } from '../helpers/index.ts';

const S = STORE;
const topBar = () => document.querySelector<HTMLElement>('header.top')!;
/** the header's search box (a combobox over its results) */
const box = () => within(topBar()).getByRole('combobox', { name: 'Search skills, courses and tools' });
/** its results, a listbox shown while the box is open */
const panel = () => within(topBar()).getByRole('listbox', { name: 'Search results' });
const options = () => within(panel()).getAllByRole('option');

beforeAll(async () => {
  S.reset();
  S.setProfile({ grade: 7, welcomed: true, seenNews: 'n12' });
  localStorage.removeItem('procademy.searches.v1');
  await go('#/courses');
});

describe('the search box', () => {
  test('search box: selecting it opens it bigger, with topics for the learner’s grade before anything is typed', async () => {
    await user.click(box());
    expect(topBar()).toHaveClass('qs-open');
    expect(panel()).toBeVisible();
    expect(box()).toHaveAttribute('aria-expanded', 'true');
    expect(box()).toHaveAttribute('role', 'combobox');
    expect(panel()).toHaveTextContent(/Popular for 7th grade/i);
  });

  test('search box: results appear as you type: practice first, the Fraction lab, and skills near the learner’s grade', async () => {
    await user.type(box(), 'fractions');
    const opts = options();
    expect(opts[0]).toHaveTextContent(/Practice “fractions” now/);
    const firstSkill = opts.find((o) => /^#\/skill\//.test(o.getAttribute('href') ?? ''));
    expect(firstSkill).toBeDefined();
    const where = ACADEMY.whereIs(decodeURIComponent(firstSkill!.getAttribute('href')!.slice(8)));
    expect(Math.abs(where!.course.grade! - 7)).toBeLessThanOrEqual(1);
    expect(opts.some((o) => o.getAttribute('href') === '#/fractions')).toBe(true);
  });

  test('search: a word matches its singular too (fractions, inequalities)', () => {
    expect(VIEWS.findSkills('fraction')).toHaveLength(VIEWS.findSkills('fractions').length);
    expect(VIEWS.findSkills('inequalities').length).toBeGreaterThan(0);
    expect(VIEWS.findSkills('photosynthesis')).toHaveLength(0);
  });

  test('search box: the arrow keys move through the results', async () => {
    await user.keyboard('{ArrowDown}');
    const first = options()[0]!;
    expect(box()).toHaveAttribute('aria-activedescendant', first.id);
    expect(first).toHaveClass('on');
  });

  test('search box: Enter opens the picked result and remembers the search; a math topic is practiced at once with Procademy’s own questions', async () => {
    const changed = new Promise<void>((r) => addEventListener('hashchange', () => r(), { once: true }));
    await user.keyboard('{Enter}');
    await changed;
    await go('#/unlimited/find/fractions');
    expect(location.hash).toBe('#/unlimited/find/fractions');
    expect(topBar()).not.toHaveClass('qs-open');
    expect(main().querySelector('.ex')).toBeInTheDocument();
    expect(main()).toHaveTextContent(/Procademy’s own questions on “fractions”/);
    expect(main().querySelector('.find-note a[href="#/unlimited/topic/7/fractions"]')).toBeInTheDocument();
    expect(QUICKSEARCH!.recent()[0]).toBe('fractions');
  });

  test('search box: recent searches are offered next time', async () => {
    await user.click(box());
    expect(panel()).toHaveTextContent(/Recent searches/i);
    expect(panel()).toHaveTextContent(/fractions/);
  });

  test('search box: Escape puts it away', async () => {
    const results = panel();
    await user.keyboard('{Escape}');
    expect(topBar()).not.toHaveClass('qs-open');
    expect(results).not.toBeVisible();
  });
});

describe('the topic box', () => {
  beforeAll(() => {
    vi.spyOn(TUTOR, 'fetch').mockImplementation(
      async () => new Response('data: [DONE]\n\n', { headers: { 'Content-Type': 'text/event-stream' } }),
    );
  });
  afterAll(async () => {
    await go('#/unlimited'); // leave the AI topic's page before the stand-in goes
    vi.mocked(TUTOR.fetch).mockRestore();
    for (const k of Object.keys(TUTOR._nextFree)) delete TUTOR._nextFree[k];
    localStorage.removeItem('procademy.searches.v1');
    localStorage.removeItem('procademy.topicq.v1');
    S.reset();
  });

  /** type a topic in Practice any topic and press Start; the address it goes to */
  async function submitTopic(topic: string): Promise<string> {
    await go('#/unlimited/topics');
    await typeInto(page().getByRole('textbox', { name: 'Topic' }), topic);
    await user.click(page().getByRole('button', { name: 'Start' }));
    await waitFor(() => expect(location.hash).not.toBe('#/unlimited/topics'));
    return location.hash;
  }

  test('topics: a math topic typed in Practice any topic (a glossary name counts) starts Procademy’s own questions at once, at the grade chosen', async () => {
    expect(await submitTopic('slope')).toBe('#/unlimited/find/slope/7');
    expect(await submitTopic('GCF')).toBe('#/unlimited/find/GCF/7');
  });

  test('topics: a word inside a math word isn’t math (cats, art), a topic with reviewed questions stays one (money), and filler words are ignored', async () => {
    expect(await submitTopic('cats')).toBe('#/unlimited/topic/7/cats');
    expect(await submitTopic('reading')).toBe('#/unlimited/topic/7/reading');
    expect(VIEWS.mathTopic('money')).toHaveLength(0);
    expect(VIEWS.mathTopic('art')).toHaveLength(0);
    expect(VIEWS.mathTopic('fractions for kids').length).toBeGreaterThan(3);
  });

  test('topics: any other topic goes to questions written by the AI', async () => {
    expect(await submitTopic('lighthouses')).toBe('#/unlimited/topic/7/lighthouses');
  });
});
