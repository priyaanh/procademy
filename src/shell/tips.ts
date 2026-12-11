/*
 * Home's helpers for a newcomer: a short tip the first time each tool opens (profile.tipsSeen), a warm word for the
 * very first badge, and Take the tour again.
 */
import { frame } from './frame.ts';

export const TIPS: Readonly<Record<string, string>> = {
  calc: 'Press the keys or type on your keyboard. Enter works it out, and Esc clears the line.',
  graph: 'Type an equation, then drag a slider to watch the graph change. Ctrl + Z undoes a change.',
  numbers: 'Try a number from your homework. Two or three numbers, like 12, 18, give their GCF and LCM.',
  data: 'Paste the numbers from your homework, separated by spaces or commas, to see every statistic at once.',
  shapes: 'Choose a shape, then type its measurements. It’s drawn to scale, with each step of the working.',
  geometry:
    'Three tools in one: a sketch pad, constructions with a compass and straightedge, and transformations on a grid.',
  measure: 'Every conversion shows its steps, so you can use the same method in your homework.',
  percent:
    'Each answer is drawn on a percent ruler, so you can see how the part, the whole and the percent fit together.',
  fractions: 'Choose what to do, type the fractions, and the drawing shows why each step works.',
  integers: 'A + tile and a − tile make a zero pair. Step through slowly and watch the pairs cancel.',
  chance:
    'Run an experiment a few times, then 1,000 times. The more trials, the closer it gets to the theoretical probability.',
  tiles: 'Like the mat in class: only legal moves are allowed, so whatever you do to one side, do to the other.',
  setup: 'Write the equation first, then solve it. Every step is checked as you go.',
  steps: 'Write one step per line. Each line is checked, and a slip is named so you can fix it.',
  sprint: 'One minute a round. The facts you miss come back more often, so they stick.',
  words: 'Select the star beside a word to add it to your flashcards.',
  leap: 'Plan before you move: every card is used exactly once, and the holes are off limits.',
  balance: 'Weight times distance must match on both sides. Placing the heaviest weight first often helps.',
  timer: 'Focus while the timer runs, then take the short break. The time left shows at the top of every page.',
};

const TOOL_PATH =
  /^\/(calc|graph|numbers|data|shapes|geometry|measure|ratios|money|typing|percent|leap|balance|fractions|integers|chance|tiles|setup|steps|sprint|words|timer)(\/|$)/;

const pathNow = () => location.hash.replace(/^#/, '') || '/';
const tipsSeen = () => (window.STORE.get().profile.tipsSeen || {}) as Record<string, number>;

/** the tool whose tip a page shows: only a tool's own key, never a name like constructor */
export function tipFor(path: string): string | null {
  const m = TOOL_PATH.exec(path),
    k = m && !/^\/words\/cards/.test(path) ? m[1]! : null;
  return k && Object.hasOwn(TIPS, k) ? k : null;
}

function toolTip(): void {
  const S = window.STORE,
    path = pathNow(),
    k = tipFor(path);
  if (!k || tipsSeen()[k]) return;
  let n = 0;
  const put = () => {
    const main = frame.main;
    if (pathNow() !== path || main.querySelector('.tool-tip')) return;
    if (main.querySelector('.boot-wait') || !main.firstElementChild) {
      // a tool still loading
      if (n++ < 60) setTimeout(put, 100);
      return;
    }
    const tip = document.createElement('aside');
    tip.className = 'tool-tip';
    tip.setAttribute('aria-label', 'Tip');
    tip.innerHTML = `<span class="tool-tip-ic">${ICONS.svg('info', 18)}</span><p><b>Tip:</b> ${TIPS[k]}</p><button type="button" class="btn sm ghost">Got it</button>`;
    const crumbs = main.querySelector(':scope > .crumbs');
    if (crumbs) crumbs.after(tip);
    else main.prepend(tip);
    tip.querySelector('button')!.addEventListener('click', () => tip.remove());
    // once, even if it isn't put away
    S.setProfile({ tipsSeen: Object.assign({}, S.get().profile.tipsSeen, { [k]: Date.now() }) });
  };
  setTimeout(put, 0);
}

function showFirstBadge(): void {
  const pop = document.createElement('div');
  pop.className = 'first-badge';
  pop.setAttribute('role', 'status');
  pop.innerHTML = `<span class="fb-medal">${ICONS.svg('medal', 22)}</span><p><b>Your first badge: First question.</b> <span>A good start. Every answer counts toward today’s goal.</span></p><a class="btn sm" href="#/progress">See badges</a><button type="button" class="iconbtn sm" aria-label="Close">${ICONS.svg('close', 18)}</button>`;
  document.body.appendChild(pop);
  const bye = () => pop.remove();
  pop.querySelector('button')!.addEventListener('click', bye);
  pop.querySelector('a')!.addEventListener('click', () => {
    bye();
    window.addEventListener(
      'hashchange',
      () =>
        setTimeout(() => {
          const b = document.getElementById('badges');
          if (b) b.scrollIntoView({ block: 'start' });
        }, 30),
      { once: true },
    );
  });
  setTimeout(bye, 9000);
}

/** the very first answer earns the first badge: said with a small card instead of a passing note */
function watchFirstBadge(): void {
  let checking = false;
  window.STORE.onChange((st) => {
    if (checking || !window.BADGES || (st.badges && st.badges.first)) return;
    const q = Object.values(st.days).reduce((a, d) => a + (d.q || 0), 0);
    if (q < 1 || q > 12) return; // answers are counted as a set ends: a first set is 7 to 10
    checking = true;
    let got: { id: string }[] = [];
    try {
      // earned now, quietly, so no passing note says it first
      got = BADGES.check(true);
    } finally {
      checking = false;
    }
    if (!got.some((b) => b.id === 'first')) return;
    setTimeout(showFirstBadge, 0);
  });
}

export function installTips(): void {
  window.addEventListener('hashchange', toolTip);
  toolTip();
  watchFirstBadge();
  // Take the tour again (Settings, All pages): back to Home, where it starts
  document.addEventListener('click', (ev) => {
    const t = ev.target as Element | null;
    if (!(t && t.closest && t.closest('[data-tour-again]'))) return;
    window.STORE.setProfile({ tourNext: true });
    if ((location.hash.replace(/^#\/?/, '') || '') === '') frame.render();
    else location.hash = '#/';
  });
}
