// Units and scale, scientific notation, and two-step probability: exact conversions, a map's scale, numbers both ways
// in scientific notation, and dice and draws laid out as every outcome.
import { expect, test } from 'vitest';
import { go, page, text } from '../helpers.ts';
import { hook } from './labs-hooks.ts';

test('units: conversions with the exact fact, stated the exact way round', () => {
  const cv = MEASURE.convert('length', 'mi', 'km', 3)!,
    tf = MEASURE.convert('temp', 'F', 'C', 212)!;
  expect(Math.abs(cv.out - 4.828032)).toBeLessThan(1e-12);
  expect(cv.fact).toMatch(/1 mile = 1\.609344 kilometers/);
  expect(tf.out).toBe(100);
  expect(MEASURE.convert('length', 'm', 'ft', 1)!.fact).toBe('1 foot = 0.3048 meters');
});

test('scale: 1 cm : 50 m makes 6.5 cm on the map 325 m, a scale of 1 : 5,000', async () => {
  await go('#/measure/scale');
  const scale = hook<{ per: number; k: number; real: number }>('__measure');
  expect(scale.per).toBe(50);
  expect(scale.k).toBe(5000);
  expect(scale.real).toBe(325);
});

test('scientific notation: both ways, exactly, and multiplying', () => {
  const sp = (t: string) => {
    const x = NUMBERS.sciRead(t)!,
      q = NUMBERS.sciParts(x);
    return q.c + 'e' + q.p + '=' + NUMBERS.sciPlain(x);
  };
  expect(sp('0.000452')).toBe('4.52e-4=0.000452');
  expect(sp('93,000,000')).toBe('9.3e7=93,000,000');
  expect(sp('6.02 × 10^23')).toBe('6.02e23=602,000,000,000,000,000,000,000');
  expect(NUMBERS.sciPlain(NUMBERS.sciOp(NUMBERS.sciRead('3e5')!, NUMBERS.sciRead('2e-2')!, '×')!.r)).toBe('6,000');
});

test('scientific notation: a card on the number explorer', async () => {
  await go('#/numbers');
  const card = page().getByRole('heading', { name: 'Scientific notation' }).closest('.card')!;
  expect(card).toHaveAttribute('id', 'nm-sci');
  expect(card.querySelector('#sci-op-out')).toHaveTextContent(/6,000/);
});

test('probability: two draws without putting back, weighted by the ways each can happen', () => {
  expect(
    CHANCE.pairsOf([
      ['Red', 3],
      ['Blue', 2],
    ]),
  ).toEqual([
    ['Red then Red', 6],
    ['Red then Blue', 6],
    ['Blue then Red', 6],
    ['Blue then Blue', 2],
  ]);
});

test('probability: the 36 rolls of two cubes, and a 10,000-trial run', async () => {
  await go('#/chance/dice');
  expect(document.querySelectorAll('#main .ch-space td')).toHaveLength(36);
  expect(page().getByRole('button', { name: '10,000 times' })).toBeInTheDocument();
});

test('probability: a two-draw experiment explains dependent events', async () => {
  await go('#/chance/draw2');
  expect(text(document.getElementById('ch-space'))).toMatch(/dependent events/);
});
