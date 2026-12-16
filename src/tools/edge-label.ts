/* A label under or over one point of a drawing (a tick on a ruler, a dot on a number line): centered on the point
   where it fits, else kept inside the picture at either end, so its first or last letters are never cut off. A
   drawing is built as a string, before anything can be measured, so the label's width is estimated from its letters,
   each about `px` wide (about 0.6 of the font size for the app's font, a little more for bold numbers). */

/** the x and text-anchor attributes of a label for the point at x, in a picture `width` wide */
export function edgeLabel(x: number, text: string, px: number, width: number, margin = 2): string {
  const half = (text.length * px) / 2;
  if (x + half > width - margin) return `x="${width - margin}" text-anchor="end"`;
  if (x - half < margin) return `x="${margin}" text-anchor="start"`;
  return `x="${x.toFixed(1)}" text-anchor="middle"`;
}
