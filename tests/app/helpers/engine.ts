/* Playing a whole session through the engine, one plan per question: right, wrong (then right, a retry), a hint
   first, or skipped (the answer revealed). */
import { expect } from 'vitest';

type Session = ReturnType<typeof ENGINE.start>;
type Item = Session['items'][number];
export type Plan = (item: Item, k: number) => 'right' | 'wrong' | 'hint' | 'skip';

export const rightFor = (q: Item['q']) => (q.type === 'choice' ? q.answerIndex! : q.answer);
export const wrongFor = (q: Item['q']) =>
  q.type === 'number'
    ? (q.answer as number) + 1
    : q.type === 'choice'
      ? (q.answerIndex! + 1) % q.choices!.length
      : 'zzz';

export function drive(s: Session, plan: Plan) {
  s.items.forEach((it, k) => {
    const r = plan(it, k);
    if (r === 'hint') {
      // biome-ignore lint/correctness/useHookAtTopLevel: the engine's hint, not a React hook
      ENGINE.useHint(s);
      ENGINE.answer(s, it.q.answer);
    } else if (r === 'wrong') {
      const w = ENGINE.answer(s, wrongFor(it.q));
      expect(Boolean(w.correct || w.unreadable), 'a wrong answer is marked wrong').toBe(false);
      ENGINE.answer(s, rightFor(it.q));
    } else if (r === 'skip') ENGINE.reveal(s);
    else ENGINE.answer(s, rightFor(it.q));
    ENGINE.next(s);
  });
  return ENGINE.finish(s);
}
