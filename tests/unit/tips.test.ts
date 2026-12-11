import { describe, expect, it } from 'vitest';
import { TIPS, tipFor } from '../../src/shell/tips.ts';

describe('tool tips', () => {
  it('finds the tip for a tool page and its subpages', () => {
    expect(tipFor('/calc')).toBe('calc');
    expect(tipFor('/graph/abc')).toBe('graph');
    expect(tipFor('/words')).toBe('words');
  });
  it('has none for the flashcards, a tool without a tip, or another page', () => {
    expect(tipFor('/words/cards')).toBeNull();
    expect(tipFor('/money')).toBeNull();
    expect(tipFor('/calculator')).toBeNull();
    expect(tipFor('/')).toBeNull();
  });
  it('has a tip for every tool it names', () => {
    for (const k of Object.keys(TIPS)) expect(tipFor('/' + k)).toBe(k);
  });
});
