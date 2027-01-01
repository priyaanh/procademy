// The row that ends every tutor answer, on its page and in its panel: copy, read aloud, helpful or not, another
// answer, and how long ago it came. Asking again replaces the newest answer, keeps it when no new one comes, and
// asks an older question again at the end.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { go, main, page, tick, typeInto, user } from '../helpers/index.ts';
import { answerWith, askAndWait, free, panel, settled } from '../helpers/stand-ins/tutor.ts';

const UI = TUTORUI;
const net = answerWith(['The first answer.']);
const answers = () => [...main().querySelectorAll<HTMLElement>('.ai-msg.bot')];
const row = (el: HTMLElement) => within(el.querySelector<HTMLElement>('.ai-row')!);
async function ask(q: string) {
  await typeInto(page().getByRole('textbox', { name: 'Your question' }), q);
  await user.click(page().getByRole('button', { name: 'Send' }));
  await tick(30);
  await settled();
}
const again = async (el: HTMLElement) => {
  await user.click(row(el).getByRole('button', { name: 'Get another answer' }));
  await tick(30);
  await settled();
};

beforeAll(async () => {
  localStorage.removeItem('procademy.chats.v1');
  STORE.reset();
  STORE.setProfile({ welcomed: true, grade: 7, tutor: undefined });
  free();
  await go('#/tutor');
  await ask('What is slope?');
});
afterAll(() => {
  net.restore();
  UI.close();
  localStorage.removeItem('procademy.chats.v1');
});

test('how long ago an answer came, in words', () => {
  const t = 1_800_000_000_000;
  const ago = (min: number) => UI.agoWords(t - min * 60000, t);
  expect([0, 1, 2, 59, 60, 150, 24 * 60, 72 * 60].map(ago)).toEqual([
    'just now',
    '1 minute ago',
    '2 minutes ago',
    '59 minutes ago',
    '1 hour ago',
    '2 hours ago',
    'yesterday',
    '3 days ago',
  ]);
});

describe('on the tutor’s page', () => {
  test('an answer ends with Copy, the ratings, another answer and its time', () => {
    const names = row(answers()[0]!)
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label'));
    expect(names.filter((n) => n !== 'Read this answer aloud')).toEqual([
      'Copy',
      'Helpful',
      'Not helpful',
      'Get another answer',
    ]);
    expect(row(answers()[0]!).getByText('just now')).toBeInTheDocument();
  });

  test('Copy copies the answer and says so', async () => {
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    await user.click(row(answers()[0]!).getByRole('button', { name: 'Copy' }));
    expect(write).toHaveBeenCalledWith('The first answer.');
    expect(await row(answers()[0]!).findByRole('button', { name: 'Copied' })).toBeInTheDocument();
    write.mockRestore();
  });

  test('another answer takes the newest one’s place, and what is being typed stays', async () => {
    net.words = ['A second answer.'];
    await typeInto(page().getByRole('textbox', { name: 'Your question' }), 'half typed');
    await again(answers()[0]!);
    expect(answers()).toHaveLength(1);
    expect(answers()[0]).toHaveTextContent('A second answer.');
    expect(main().querySelectorAll('.ai-msg.user')).toHaveLength(1);
    expect(page().getByRole('textbox', { name: 'Your question' })).toHaveValue('half typed');
  });

  test('when no new answer comes, the one it had is kept', async () => {
    net.fail = { procademy: 500, llm7: 500, pollinations: 500 };
    await again(answers()[0]!);
    net.fail = null;
    free();
    expect(answers()).toHaveLength(1);
    expect(answers()[0]).toHaveTextContent('A second answer.');
  });

  test('an older question is asked again at the end, so nothing since is lost', async () => {
    await ask('And a y-intercept?');
    net.words = ['Slope once more.'];
    await again(answers()[0]!);
    expect(answers()).toHaveLength(3);
    expect(answers()[0]).toHaveTextContent('A second answer.');
    expect(answers()[2]).toHaveTextContent('Slope once more.');
  });
});

test('in the panel, every answer has the row, and another answer replaces the newest', async () => {
  await go('#/courses');
  UI.open();
  UI.reset();
  await tick(20);
  net.words = ['One.'];
  await askAndWait('What is a ratio?');
  await askAndWait('What is a rate?');
  const bots = () => [...panel().querySelectorAll<HTMLElement>('.tmsg.assistant')];
  expect(bots().map((b) => b.querySelectorAll('.ai-row').length)).toEqual([1, 1]);
  net.words = ['Two.'];
  await again(bots()[1]!);
  expect(bots()).toHaveLength(2);
  expect(bots()[1]).toHaveTextContent('Two.');
});
