// Worksheets: a QR code for a sheet's answers, its address opening the same sheet's answers with the steps, and a
// set code to check a printed sheet; and the order of the saved courses going to other devices with the account.
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { Question } from '../../../src/core/types.ts';
import { courseLearner } from '../helpers/courses.ts';
import { go, main, page, typeInto, user } from '../helpers/index.ts';

const A = ACADEMY,
  S = STORE;
const u1 = A.courseById('math-7')!.units[0]!.id;
const qrLib0 = MOVE.qrLib;

/** the sheet on screen (its test hook: the seed and the answers' address are in no words on the page) */
interface Sheet {
  items: { q: Question }[];
  seed: string | null;
  n?: number;
  check?: boolean;
  answers?: string;
}
const sheet = () => (main() as HTMLElement & { __worksheet: Sheet }).__worksheet;
const answersOf = (s: Sheet) => s.items.map((x) => A.answerText(x.q)).join();
let first: Sheet;

beforeAll(() => {
  courseLearner();
  // a stand-in for the QR library the page loads from a CDN
  MOVE.qrLib = () => ({
    addData() {},
    make() {},
    createSvgTag() {
      return '<svg viewBox="0 0 10 10"><rect width="10" height="10"/></svg>';
    },
  });
});
afterAll(() => {
  MOVE.qrLib = qrLib0;
});

describe('worksheets', () => {
  test('worksheet: a QR code for the sheet’s answers', async () => {
    await go('#/worksheet/skill/math7.add-negatives');
    first = sheet();
    expect(first.answers).toMatch(/#\/worksheet\/skill\/math7\.add-negatives\?set=[a-z0-9]+&n=12&check=1$/);
    await expect.poll(() => document.querySelector('#main .ws-qr svg')).toBeTruthy();
  });

  test('worksheet: the QR address opens the same sheet’s answers, with the steps', async () => {
    await go(first.answers!.slice(first.answers!.indexOf('#')));
    const ws = sheet();
    expect(ws.check).toBeTruthy();
    expect(ws.seed).toBe(first.seed);
    expect(answersOf(ws)).toBe(answersOf(first));
    expect(document.querySelector('#main .ws-sheet[hidden]')).toBeInTheDocument();
    expect(document.querySelector('#main .ws-key .ws-steps')).toBeInTheDocument();
  });

  test('worksheet: a set code shows a printed sheet’s answers', async () => {
    await go(`#/worksheet/unit/math-7/${u1}`);
    await typeInto(page().getByRole('textbox', { name: /Enter its set code/ }), 'abc12');
    await user.click(page().getByRole('button', { name: 'See the answers' }));
    expect(sheet().check).toBeTruthy();
    expect(sheet().seed).toBe('abc12');
  });
});

test('my courses: their order follows the account to other devices', () => {
  const today = S.today(),
    older = S.blank(),
    newer = S.blank();
  older.profile.enrolled = ['math-7', 'math-8'];
  older.saved = Date.now() - 6e4;
  older.days[today] = { q: 3, right: 2, pts: 10 };
  newer.profile.enrolled = ['math-8', 'math-7'];
  newer.saved = Date.now();
  newer.days[today] = { q: 3, right: 2, pts: 10 };
  expect(ACCOUNT.merge(older, newer).profile.enrolled).toEqual(['math-8', 'math-7']);
  expect(ACCOUNT.merge(newer, older).profile.enrolled).toEqual(['math-8', 'math-7']);
});
