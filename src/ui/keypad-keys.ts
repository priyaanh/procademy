/* The on-screen number keypad's keys, shared by the old player (views.js padHtml) and the kit's Keypad: each is
   [label (HTML), what it types, or del, frac, undo or clear (the label itself when left out), what a screen reader
   says (the label when left out)]. */
export type PadKey = readonly [label: string, insert?: string, aria?: string];

/** the fraction key's picture: a box over a bar over a box */
export const FRAC_KEY = '<span class="kf" aria-hidden="true"><i></i><b></b><i></i></span>';

/** the digits, with delete, a fraction, minus, a decimal point, a space (for a mixed number) and percent */
export const PADKEYS: readonly PadKey[] = [
  ['7'],
  ['8'],
  ['9'],
  ['⌫', 'del', 'Delete'],
  ['4'],
  ['5'],
  ['6'],
  [FRAC_KEY, 'frac', 'Fraction: the top, then the bottom'],
  ['1'],
  ['2'],
  ['3'],
  ['−', '-', 'Minus'],
  ['0'],
  ['.', '.', 'Decimal point'],
  ['space', ' ', 'Space, for a mixed number'],
  ['%', '%', 'Percent'],
];

/** powers, roots and parentheses, for a question that takes them */
export const MATHKEYS: readonly PadKey[] = [
  ['x<sup>y</sup>', '^', 'To the power of'],
  ['√', '√', 'Square root'],
  ['(', '(', 'Open parenthesis'],
  [')', ')', 'Close parenthesis'],
];

/** undo and clear, last */
export const ENDKEYS: readonly PadKey[] = [
  ['Undo', 'undo', 'Undo the last key'],
  ['Clear', 'clear', 'Clear the answer'],
];
