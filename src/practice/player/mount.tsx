/*
 * Puts the practice player in a page: views.js exercise(root, s, opts) hands over here (while the player is
 * previewed: src/shell/preview.ts). The player draws into its own <div class="ex">, which takes root's place as the
 * old innerHTML did, with one React root for it. Another set in the same root replaces it; when the page moves on
 * (another page's innerHTML), the player notices its element is gone and lets it go.
 *
 * Pages add a line of their own under the player's head as a set starts (Unlimited practice: Picking up where you
 * stopped, From My sets…), and the old player kept it until its next redraw. So does this one: what the page put in
 * the element stays until the player draws afresh, then goes, as innerHTML took it.
 */
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import type { Session } from '../../core/engine.ts';
import type { LegacyExerciseOpts } from '../../legacy-globals.d.ts';
import { drawingPage, pageRedrawn } from '../../shell/page-drawing.ts';
import { PlayerModel, type PlayerRoot } from './model.ts';
import { PlayerView } from './view.tsx';

const players = new WeakMap<HTMLElement, { model: PlayerModel; react: Root }>();

/** let a player go: its timers and keys stop now, its React root a moment later (never in the middle of drawing) */
function release(root: HTMLElement): void {
  const was = players.get(root);
  if (!was) return;
  players.delete(root);
  was.model.dispose();
  queueMicrotask(() => was.react.unmount());
}

/** run the set s in root, as views.js exercise() does */
export function mountPlayer(root: PlayerRoot, s: Session, given: LegacyExerciseOpts = {}): void {
  release(root);
  // Settings open from the start only this once (the set restarted from it): a later restart starts it closed
  const { settingsOpen, ...opts } = given;
  const host = document.createElement('div');
  host.className = 'ex';
  const react = createRoot(host);
  /** the nodes React drew at the top of the element (anything else there, the page added) */
  let own = new Set<Node>();
  /** while the router draws the page: the stand-in head, and what the page adds around it before React's first frame */
  let standIn: Element | null = null,
    early: MutationObserver | null = null;
  let mine = true;
  const model = new PlayerModel(root, host, s, opts, {
    paint(fresh) {
      if (fresh) {
        model.renderN++;
        // the button just pressed loses focus first, as innerHTML took it: React removes the old elements one at a
        // time, and a focused one losing focus in between would run its listeners on a page missing its head (the
        // browser then pulls the scroll up to fit the shorter page)
        const was = document.activeElement;
        if (was instanceof HTMLElement && was !== host && host.contains(was)) was.blur();
        for (const n of [...host.childNodes]) if (!own.has(n)) n.remove(); // what the page added goes, as innerHTML took it
      }
      model.version++;
      host.className = model.hostClass();
      const view = <PlayerView model={model} n={model.renderN} v={model.version} />;
      if (!drawingPage()) {
        flushSync(() => react.render(view));
        return;
      }
      // The router is drawing this page, inside its own React commit: the player's first frame is drawn at the end
      // of that commit (before the browser paints). Until then the frame and the page see a stand-in head: the frame
      // shows no breadcrumbs and keeps no Recent entry while a set is on screen (crumbs.tsx noCrumbs), and the page
      // puts its own line under it. React's first frame takes the element over; drawn() puts that line back.
      if (!host.firstChild && model.mode !== 'summary') {
        host.innerHTML = '<div class="ex-head"></div>';
        standIn = host.firstElementChild;
        early = new MutationObserver(() => {});
        early.observe(host, { childList: true });
      }
      react.render(view);
    },
    drawn() {
      own = new Set(host.childNodes);
      // drawn afresh inside the element (the first frame came with the element itself): the frame catches up, as it
      // did when the old player's innerHTML replaced main's children (the summary's breadcrumbs, the skip link, work
      // waiting for the set to end)
      if (model.renderN > 1) pageRedrawn();
      if (!early) return;
      // the first frame took the place of everything in the element (React clears it): what the page put around the
      // stand-in head goes back around the real one, in the same order
      const cleared = early.takeRecords().find((r) => standIn && [...r.removedNodes].includes(standIn));
      early.disconnect();
      early = null;
      const head = host.querySelector(':scope > .ex-head');
      if (!cleared || !head) return;
      const all = [...cleared.removedNodes],
        at = all.indexOf(standIn!);
      head.before(...all.slice(0, at));
      head.after(...all.slice(at + 1));
    },
    gone() {
      if (mine && players.get(root)?.model === model) release(root);
      mine = false;
    },
  });
  model.optsOpen = !!settingsOpen;

  players.set(root, { model, react });
  root.replaceChildren(host);
  model.start();
}
