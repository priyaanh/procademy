// Data and statistics at its edges: decimals that are all the same (0.1 + 0.1 + 0.1 isn't exactly 0.3, so the sums
// come out a hair above 0), and a weak correlation as Integrated 1's correlation questions call it.
import { beforeAll, describe, expect, test } from 'vitest';
import { go, hook, main, page, text, tick, typeInto, user } from '../helpers/index.ts';

type Fitted = { n: number; slope: number; intercept: number; r: number | null; r2: number | null } | null;
type Data = { sets: { n: number; mean: number }[]; fit?: Fitted };
const data = () => hook<Data>('data');
const box = (name: string) => page().getByRole('textbox', { name });
/** the page draws 200 ms after the last key */
const drawn = () => tick(260);
async function pairsOf(x: string, y: string) {
  // no x asked for yet, so Predict starts from the page's own choice
  const asked = page().queryByRole('spinbutton', { name: /^Predict/ });
  if (asked) await typeInto(asked, '');
  await typeInto(box('The x values'), x);
  await typeInto(box('The y values'), y);
  await drawn();
}

beforeAll(() => STORE.reset());

describe('pairs', () => {
  beforeAll(async () => {
    await go('#/data');
    if (page().getByRole('radio', { name: 'Pairs (x, y)' }).getAttribute('aria-checked') !== 'true')
      await user.click(page().getByRole('radio', { name: 'Pairs (x, y)' }));
    await typeInto(page().getByRole('textbox', { name: 'Name of x' }), 'x');
    await typeInto(page().getByRole('textbox', { name: 'Name of y' }), 'y');
  });

  test('data: pairs: every x the same, as decimals, gives no line and says why', async () => {
    await pairsOf('0.1 0.1 0.1', '61.5 47.8 81.8');
    expect(data().fit).toBeNull();
    expect(text(main())).toMatch(/Every x value is the same, so no line can go through the points/);
  });

  test('data: pairs: every y the same, as decimals, gives a flat line and no correlation', async () => {
    await pairsOf('1 2 4', '0.1 0.1 0.1');
    expect(data().fit!.r).toBeNull();
    expect(text(main())).toMatch(/Every y value is the same, so the line is flat and there is no correlation/);
    expect(text(main())).not.toMatch(/r = 0:/);
  });

  test('data: pairs: r = 0.17 is a weak association, as Integrated 1’s correlation questions call it', async () => {
    await pairsOf('1 2 3 4 5 6 7 8 9 10', '7 3 3 4 7 8 6 7 2 7');
    expect(text(main())).toMatch(/r = 0\.17: a weak positive association/);
  });
});
