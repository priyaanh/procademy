/* One smooth change of page with the browser's view transitions: the old page is held still while the new one draws,
   then everything crossfades, and whatever carries the same view-transition-name on both pages (Home's question box
   and the Tutor's, app.css) glides from its old place to its new one. While it runs, <html> has a class, so the CSS
   names only those parts and sets their timing. With less motion (the learner's setting or the device's), or in a
   browser without view transitions, the page simply changes. */

type ViewTransitionDoc = Document & {
  startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void> };
};

export interface FlightOptions {
  /** true once the new page is drawn far enough to show (watched as the page changes) */
  landed: () => boolean;
  /** the longest the old page is held while waiting for that, in ms */
  wait?: number;
  /** the class on <html> while the flight runs */
  className?: string;
  /** called when the new page wasn't ready in time, just before the flight goes on without it */
  onLate?: () => void;
}

const calm = () =>
  document.documentElement.dataset.motion === 'reduce' ||
  (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

/** run go() (the change of page) inside a view transition, holding the old page until landed() or the wait is up */
export function fly(go: () => void, { landed, wait = 800, className = 'flight', onLate }: FlightOptions): void {
  const doc = document as ViewTransitionDoc;
  if (typeof doc.startViewTransition !== 'function' || calm()) {
    go();
    return;
  }
  const html = document.documentElement;
  html.classList.add(className);
  const transition = doc.startViewTransition(
    () =>
      new Promise<void>((done) => {
        go();
        if (landed()) {
          done();
          return;
        }
        const finish = (late: boolean) => {
          watch.disconnect();
          clearTimeout(timer);
          if (late) onLate?.();
          done();
        };
        const watch = new MutationObserver(() => {
          if (landed()) finish(false);
        });
        const timer = setTimeout(() => finish(true), wait);
        watch.observe(document.body, { childList: true, subtree: true });
      }),
  );
  const end = () => html.classList.remove(className);
  transition.finished.then(end, end);
}
