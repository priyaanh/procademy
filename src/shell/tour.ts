/*
 * A 30-second tour: four stops, each pointing at the page it names (the phone's tab bar, or the menu). APP.tour starts
 * it; the first selector on screen is the stop's target, and a stop with none is skipped.
 */
type Stop = readonly [selectors: readonly string[], heading: string, text: string];

export const TOUR: readonly Stop[] = [
  [
    ['.today-card', '#welcome', 'main h1'],
    'Home',
    'Your plan for today: practice, a puzzle and one problem, with your streak and courses below.',
  ],
  [
    ['.nav a[data-nav="unlimited"]', '.tabbar a[data-nav="unlimited"]', '#tab-more'],
    'Practice',
    'Practice any skill or topic for as long as you like, or make questions from a picture of your homework.',
  ],
  [
    ['.nav a[data-nav="tutor"]', '.tabbar a[data-nav="tutor"]', '#tutor-fab'],
    'Tutor',
    'Ask about any question. The tutor explains step by step, and never gives away a practice answer.',
  ],
  [
    ['.top a[href="#/settings"]', '#tab-more', '#top-more'],
    'Settings',
    'Colors, text size, your grade and your goals. On a phone, Settings is under More.',
  ],
];

const visible = (el: Element | null): el is Element => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
};

function tour(): void {
  if (document.querySelector('.tour')) return;
  window.STORE.setProfile({ toured: true, tourNext: false });
  const box = document.createElement('div');
  box.className = 'tour';
  box.innerHTML = `<div class="tour-spot" aria-hidden="true"></div><div class="tour-card" role="dialog" aria-modal="false" aria-labelledby="tour-h"><div class="tiny muted" id="tour-n"></div><h2 id="tour-h"></h2><p id="tour-p"></p>
      <div class="btn-row"><button type="button" class="btn sm primary" id="tour-next">Next</button><button type="button" class="btn sm ghost" id="tour-skip">Skip the tour</button></div></div>`;
  document.body.appendChild(box);
  let k = 0,
    target: Element | null = null;
  const spot = box.querySelector<HTMLElement>('.tour-spot')!,
    card = box.querySelector<HTMLElement>('.tour-card')!,
    next = box.querySelector<HTMLButtonElement>('#tour-next')!;
  const place = () => {
    if (!target) return;
    const r = target.getBoundingClientRect(),
      pad = 6;
    Object.assign(spot.style, {
      left: r.left - pad + 'px',
      top: r.top - pad + 'px',
      width: r.width + pad * 2 + 'px',
      height: r.height + pad * 2 + 'px',
    });
    const cw = Math.min(340, window.innerWidth - 32),
      below = r.bottom + 14 + card.offsetHeight < window.innerHeight;
    card.style.width = cw + 'px';
    card.style.left = Math.max(16, Math.min(window.innerWidth - cw - 16, r.left + r.width / 2 - cw / 2)) + 'px';
    card.style.top = (below ? r.bottom + 14 : Math.max(16, r.top - card.offsetHeight - 14)) + 'px';
  };
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') end();
  };
  const end = () => {
    box.remove();
    window.removeEventListener('resize', place);
    window.removeEventListener('scroll', place, true);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('hashchange', end);
  };
  const show = (): void => {
    const stop = TOUR[k];
    if (!stop) {
      end();
      return;
    }
    const [sels, h, p] = stop;
    target = sels.map((x) => document.querySelector(x)).find(visible) || null;
    if (!target) {
      k++;
      show();
      return;
    }
    if (target.getBoundingClientRect().top > window.innerHeight - 120) target.scrollIntoView({ block: 'center' });
    box.querySelector('#tour-n')!.textContent = `${k + 1} of ${TOUR.length}`;
    box.querySelector('#tour-h')!.textContent = h;
    box.querySelector('#tour-p')!.textContent = p;
    next.textContent = k === TOUR.length - 1 ? 'Done' : 'Next';
    place();
    next.focus();
  };
  next.addEventListener('click', () => {
    k++;
    show();
  });
  box.querySelector('#tour-skip')!.addEventListener('click', end);
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', end);
  show();
}

export function installTour(): void {
  window.APP.tour = tour;
}
