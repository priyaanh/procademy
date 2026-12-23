/* a small line drawing for each course (and CPM book), beside its badge: what the course is about at a glance */
const AXES = '<path d="M8 34H58M12 38V4" opacity=".45"/>';
/** a contest's answer sheet: rows of five bubbles (A to E), one filled in each row, in the column picks names */
const bubbles = (picks: number[]) =>
  picks
    .map((k, r) =>
      [0, 1, 2, 3, 4]
        .map((c) => `<circle cx="${12 + c * 10}" cy="${10 + r * 10}" r="3.4"${c === k ? ' fill="currentColor"' : ''}/>`)
        .join(''),
    )
    .join('');
const ART: Record<string, string> = {
  'math-k':
    '<g fill="currentColor" stroke="none"><circle cx="12" cy="14" r="4"/><circle cx="24" cy="14" r="4"/><circle cx="36" cy="14" r="4"/><circle cx="18" cy="27" r="4"/><circle cx="30" cy="27" r="4"/></g><path d="M46 12v18M41 21h10"/>',
  'math-1':
    '<path d="M4 32H60"/><path d="M10 29v6M22 29v6M34 29v6M46 29v6M58 29v6" opacity=".6"/><path d="M10 30Q16 14 22 30M22 30Q28 14 34 30M34 30Q40 14 46 30"/>',
  'math-2':
    '<rect x="8" y="4" width="8" height="32" rx="1.5"/><path d="M8 12h8M8 20h8M8 28h8" opacity=".6"/><rect x="22" y="4" width="8" height="32" rx="1.5"/><path d="M22 12h8M22 20h8M22 28h8" opacity=".6"/><rect x="38" y="28" width="8" height="8" rx="1.5"/><rect x="50" y="28" width="8" height="8" rx="1.5"/>',
  'math-3':
    '<g fill="currentColor" stroke="none">' +
    [0, 1, 2]
      .map((r) => [0, 1, 2, 3].map((c) => `<circle cx="${14 + c * 12}" cy="${9 + r * 11}" r="3.6"/>`).join(''))
      .join('') +
    '</g>',
  'math-4':
    '<rect x="6" y="12" width="52" height="16" rx="3"/><path d="M23.3 12v16M40.6 12v16"/><rect x="6" y="12" width="17.3" height="16" rx="3" fill="currentColor" opacity=".25" stroke="none"/>',
  'math-5': '<path d="M14 16l18-8 18 8-18 8z"/><path d="M14 16v14l18 8V24M50 16v14l-18 8"/>',
  'math-6':
    '<rect x="6" y="8" width="52" height="10" rx="2"/><path d="M19 8v10M32 8v10M45 8v10" opacity=".6"/><rect x="6" y="24" width="26" height="10" rx="2"/><path d="M19 24v10" opacity=".6"/>',
  'math-7':
    '<path d="M4 26H60"/><path d="M32 21v10" /><path d="M14 23v6M50 23v6" opacity=".6"/><path d="M32 14Q22 4 14 14M14 14l1-4.5M14 14l4.5 1"/>',
  'math-8': AXES + '<path d="M14 32L54 8"/><path d="M26 25H40V17" opacity=".7"/>',
  'algebra-1': AXES + '<path d="M16 6Q34 62 52 6"/>',
  geometry: '<path d="M10 34L52 34L22 8Z"/><path d="M44 34A8 8 0 0 0 46.3 28.6" />',
  'algebra-2': AXES + '<path d="M14 32Q36 30 44 20T56 4"/>',
  precalculus: '<path d="M4 20H60" opacity=".45"/><path d="M4 20Q11 4 18 20T32 20T46 20T60 20"/>',
  calculus:
    AXES +
    '<path d="M14 30Q30 4 56 12"/><path d="M24 34V19Q30 12 38 10V34Z" fill="currentColor" opacity=".22" stroke="none"/>',
  trigonometry:
    '<circle cx="24" cy="20" r="15"/><path d="M24 20L35 10" /><path d="M24 20H39" opacity=".6"/><path d="M31 20A7 7 0 0 0 29.6 15.6"/><path d="M46 20h12" opacity=".45"/>',
  statistics:
    '<path d="M4 34H60" opacity=".45"/><path d="M6 33Q20 33 26 16Q32 0 38 16Q44 33 58 33"/><path d="M32 6v28" opacity=".45"/>',
  'calculus-bc':
    '<g transform="translate(32 20)"><ellipse rx="15" ry="5.5"/><ellipse rx="15" ry="5.5" transform="rotate(60)"/><ellipse rx="15" ry="5.5" transform="rotate(120)"/></g>',
  'int-1':
    AXES +
    '<path d="M14 30L54 10"/><g fill="currentColor" stroke="none"><circle cx="22" cy="26" r="3"/><circle cx="38" cy="18" r="3"/></g>',
  'int-2': '<path d="M8 34L40 34L40 10Z"/><path d="M34 34V28H40" opacity=".7"/><circle cx="52" cy="22" r="7"/>',
  'int-3': '<path d="M4 20H60" opacity=".45"/><path d="M4 26Q12 6 20 20T36 22T52 8"/>',
  // an answer sheet's bubbles, one filled in on each row
  'sat-act':
    '<g opacity=".7">' +
    [0, 1, 2]
      .map((r) => [0, 1, 2, 3].map((c) => `<circle cx="${14 + c * 12}" cy="${9 + r * 11}" r="3.6"/>`).join(''))
      .join('') +
    '</g><g fill="currentColor" stroke="none"><circle cx="26" cy="9" r="3.6"/><circle cx="50" cy="20" r="3.6"/><circle cx="38" cy="31" r="3.6"/></g>',
  // a trophy
  'competition-math':
    '<path d="M23 5h18v9a9 9 0 0 1-18 0z"/><path d="M23 8h-5a5 5 0 0 0 5.5 7M41 8h5a5 5 0 0 1-5.5 7"/><path d="M32 23v6M26 34h12M28 29h8"/>',
  // the AMC contests: an answer sheet of five-choice questions
  'amc-8': bubbles([1, 3, 0]),
  'amc-10': bubbles([2, 0, 4]),
  'amc-12': bubbles([4, 1, 3]),
  // a stack of coins, and savings that grow
  'personal-finance':
    '<ellipse cx="17" cy="32" rx="10" ry="3.5"/><path d="M7 32v-5M27 32v-5"/><ellipse cx="17" cy="27" rx="10" ry="3.5"/><path d="M7 27v-5M27 27v-5"/><ellipse cx="17" cy="22" rx="10" ry="3.5"/><path d="M34 31l8-8 6 4 11-14"/><path d="M53 13h6v6"/>',
  // code brackets
  'coding-logic': '<path d="M21 9L9 20l12 11M43 9l12 11-12 11"/><path d="M36 5L28 35" opacity=".7"/>',
  // a staff with three notes
  'music-theory':
    '<path d="M4 10H60M4 17H60M4 24H60M4 31H60" opacity=".45"/><g fill="currentColor" stroke="none"><ellipse cx="18" cy="27.5" rx="4.6" ry="3.3"/><ellipse cx="38" cy="20.5" rx="4.6" ry="3.3"/><ellipse cx="51" cy="17" rx="4.6" ry="3.3"/></g><path d="M22.4 27V8M42.4 20V6M55.4 16.5V3.5M42.4 6l13-2.5"/>',
  // a flask with bubbles
  science:
    '<path d="M26 4h12M28.5 4v11L17 33a2.6 2.6 0 0 0 2.3 4h25.4a2.6 2.6 0 0 0 2.3-4L35.5 15V4"/><path d="M21.5 26h21" opacity=".6"/><g fill="currentColor" stroke="none"><circle cx="29" cy="31" r="1.7"/><circle cx="35" cy="29" r="1.3"/></g><circle cx="50" cy="13" r="2.6" opacity=".6"/><circle cx="55" cy="6" r="1.7" opacity=".6"/>',
};
const ART_FOR: Record<string, string> = {
  cc1: 'math-6',
  cc2: 'math-7',
  cc3: 'math-8',
  int1: 'int-1',
  int2: 'int-2',
  int3: 'int-3',
};

export function courseArtPaths(id: string): string | undefined {
  const key = Object.hasOwn(ART, id) ? id : ART_FOR[id];
  return key ? ART[key] : undefined;
}
