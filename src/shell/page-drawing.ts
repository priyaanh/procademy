/* Pages that draw with React of their own (the practice player, src/practice/player) and the frame around them.

   Whether the router is drawing a page right now: the router draws the old pages from inside its own React commit
   (a layout effect: router.tsx, page-flow.ts), where flushSync can't draw another React root at once: an update
   made there is drawn at the end of that commit instead, still before the browser paints. Such a part asks this to
   know which it gets.

   A page drawing itself again: the frame hears it as main's own children change (an old page's innerHTML), and
   puts back what goes with a page (its breadcrumbs, the skip link, work waiting for a set to end). A part that
   draws afresh inside an element of its own says so here instead. */
let depth = 0;

/** is a page being drawn (inside the router's commit)? */
export const drawingPage = (): boolean => depth > 0;

/** draw a page: fn runs with drawingPage() true */
export function whileDrawing<T>(fn: () => T): T {
  depth++;
  try {
    return fn();
  } finally {
    depth--;
  }
}

const redraws: (() => void)[] = [];
/** fn runs each time a page draws itself again inside an element of its own (main's children stay) */
export function onPageRedraw(fn: () => void): void {
  redraws.push(fn);
}
/** this page drew itself afresh, keeping main's children: the frame catches up as after an innerHTML */
export function pageRedrawn(): void {
  for (const fn of redraws) fn();
}
