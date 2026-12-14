import type { ReactNode } from 'react';

/** how a question went: right the first time, right after a hint or another try, missed, or not done yet ('') */
export type DotMark = 'right' | 'hinted' | 'wrong' | '';

export interface QuestionDotsProps {
  /** one for each question of the set, in order */
  marks: readonly DotMark[];
  /** the question on screen (counting from 0) */
  current: number;
}

/** A dot for each question of a set, colored by how it went, and the same in words for a screen reader (.dots,
    views.js dotsHtml). */
export function QuestionDots({ marks, current }: QuestionDotsProps): ReactNode {
  const n = (m: DotMark) => marks.filter((x) => x === m).length;
  const sofar = marks.some(Boolean)
    ? `: ${(
        [
          [n('right'), 'right the first time'],
          [n('hinted'), 'right after a hint or another try'],
          [n('wrong'), 'missed'],
        ] as const
      )
        .filter(([k]) => k)
        .map(([k, w]) => `${k} ${w}`)
        .join(', ')}`
    : '';
  return (
    <div className="dots" role="img" aria-label={`Question ${current + 1} of ${marks.length}${sofar}`}>
      {marks.map((m, k) => (
        // the dots are the set's questions, in order, and never move: their place is their key
        <span key={k} className={m || (k === current ? 'current' : '')} />
      ))}
    </div>
  );
}
