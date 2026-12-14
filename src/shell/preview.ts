/* Parts still being finished are drawn the old way unless switched on here: the names listed in localStorage
   procademy.preview.v1 (a JSON list), to preview them or run the checks against them while they are finished
   (PREVIEW=practice,player before bun run test:app, test:parity or test:e2e). Read when asked: the router asks once,
   at start, and the old player each time it starts a set. */
export const PREVIEW_KEY = 'procademy.preview.v1';

/** is this part switched on? */
export function previewing(name: string): boolean {
  try {
    const on: unknown = JSON.parse(localStorage.getItem(PREVIEW_KEY) || '[]');
    return Array.isArray(on) && on.includes(name);
  } catch {
    return false;
  }
}
