/*
 * A drawing kept as its lines, not as a picture: so Undo takes back a line at a time, the eraser can be undone too,
 * the black ink turns white in the dark theme, and it stays sharp at any size. No page here: drawing-page.ts shows it.
 */

/** one line: its color (a key of INKS, or #rrggbb), whether it erases, and x, y, width for each point, one after
    the other (the width in tenths of a pixel) */
export interface Stroke {
  c: string;
  e?: 1;
  p: number[];
}

/** the colors to pick, each in light and in dark */
export const INKS = [
  { key: 'ink', name: 'Ink', light: '#171c2b', dark: '#f2f5fc' },
  { key: 'blue', name: 'Blue', light: '#1a5cf0', dark: '#6ea0ff' },
  { key: 'sky', name: 'Sky blue', light: '#0a9bd8', dark: '#45c8f5' },
  { key: 'green', name: 'Green', light: '#12924f', dark: '#3ccf7a' },
  { key: 'yellow', name: 'Yellow', light: '#e0a100', dark: '#ffd34d' },
  { key: 'orange', name: 'Orange', light: '#e8630a', dark: '#ff9a4d' },
  { key: 'red', name: 'Red', light: '#d92d3a', dark: '#ff7b72' },
  { key: 'pink', name: 'Pink', light: '#d6338f', dark: '#ff85c2' },
  { key: 'purple', name: 'Purple', light: '#7440e0', dark: '#b79bff' },
] as const;

/** the color to draw with in this theme; one picked by hand is used as it is */
export function inkColor(key: string, dark: boolean): string {
  const ink = INKS.find((i) => i.key === key);
  return ink ? ink[dark ? 'dark' : 'light'] : key;
}

/** how wide the line is here: bolder with a pen pressed harder; with a mouse or a finger, a little finer when quick */
export function lineWidth(base: number, speed: number, pressure: number | null): number {
  if (pressure !== null) return base * (0.45 + 1.1 * Math.min(1, Math.max(0, pressure)));
  return base * (1.15 - 0.5 * Math.min(1, speed / 3));
}

/** the right and bottom edges of what is drawn */
export function extent(strokes: readonly Stroke[]): { right: number; bottom: number } {
  let right = 0,
    bottom = 0;
  for (const { e, p } of strokes) {
    if (e) continue;
    for (let i = 0; i < p.length; i += 3) {
      const r = p[i + 2]! / 20;
      right = Math.max(right, p[i]! + r);
      bottom = Math.max(bottom, p[i + 1]! + r);
    }
  }
  return { right, bottom };
}

/** draws one line from its point number `from` on: the whole line, or just what was added to it */
export function paint(ctx: CanvasRenderingContext2D, stroke: Stroke, color: string, from = 0): void {
  const { p } = stroke,
    n = p.length / 3;
  const x = (i: number) => p[i * 3]!,
    y = (i: number) => p[i * 3 + 1]!,
    w = (i: number) => p[i * 3 + 2]! / 10;
  ctx.save();
  ctx.globalCompositeOperation = stroke.e ? 'destination-out' : 'source-over';
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineCap = ctx.lineJoin = 'round';
  for (let i = from; i < n; i++) {
    if (i === 0) {
      ctx.beginPath();
      ctx.arc(x(0), y(0), w(0) / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    // curves from the middle of one step to the middle of the next, so a quick line has no corners
    const sx = i === 1 ? x(0) : (x(i - 2) + x(i - 1)) / 2,
      sy = i === 1 ? y(0) : (y(i - 2) + y(i - 1)) / 2;
    ctx.beginPath();
    ctx.lineWidth = (w(i - 1) + w(i)) / 2;
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(x(i - 1), y(i - 1), (x(i - 1) + x(i)) / 2, (y(i - 1) + y(i)) / 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** the last half step, once the line is finished */
export function finish(ctx: CanvasRenderingContext2D, stroke: Stroke, color: string): void {
  const { p } = stroke,
    k = p.length - 3;
  if (k < 3) return;
  ctx.save();
  ctx.globalCompositeOperation = stroke.e ? 'destination-out' : 'source-over';
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineWidth = p[k + 2]! / 10;
  ctx.beginPath();
  ctx.moveTo((p[k - 3]! + p[k]!) / 2, (p[k - 2]! + p[k + 1]!) / 2);
  ctx.lineTo(p[k]!, p[k + 1]!);
  ctx.stroke();
  ctx.restore();
}
