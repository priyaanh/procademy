import { STORE } from '../core/store.ts';

/** Read card positions and animate the move. React commits the new order before the positions are read again. */
export function bindCourseOrder(grid: HTMLElement, live: HTMLElement, move: (id: string, before?: string) => void) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const cards = () =>
    Array.from(grid.children).filter((el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset.id);
  const finishMove = (card: HTMLElement) => {
    const list = cards();
    STORE.reorderEnrolled(list.map((el) => el.dataset.id!));
    live.textContent = `${(card.querySelector('h3') || card).textContent.trim()}: position ${list.indexOf(card) + 1} of ${list.length}`;
  };

  function moveTo(card: HTMLElement, before: Element | null) {
    if (before === card) return;
    const positions = cards()
      .filter((el) => el !== card)
      .map((el) => ({ el, x: el.offsetLeft, y: el.offsetTop }));
    move(card.dataset.id!, before instanceof HTMLElement ? before.dataset.id : undefined);
    for (const { el, x, y } of positions) {
      const dx = x - el.offsetLeft;
      const dy = y - el.offsetTop;
      if (!dx && !dy) continue;
      el.style.transition = 'none';
      el.style.transform = `translate(${dx}px, ${dy}px)`;
      void el.offsetWidth;
      el.style.transition = '';
      el.style.transform = '';
    }
  }

  let press: { card: HTMLElement; x: number; y: number; type: string; timer: number } | undefined;
  let drag: { card: HTMLElement; x: number; y: number; moved: boolean } | undefined;
  const clearPress = () => {
    window.clearTimeout(press?.timer);
    press = undefined;
  };
  const follow = (x: number, y: number) => {
    if (!drag) return;
    const { card } = drag;
    const box = grid.getBoundingClientRect();
    card.style.transform = `translate(${x - drag.x - box.left - card.offsetLeft}px, ${y - drag.y - box.top - card.offsetTop}px) scale(1.03)`;
  };
  function start(card: HTMLElement, x: number, y: number) {
    clearPress();
    const box = grid.getBoundingClientRect();
    drag = { card, x: x - box.left - card.offsetLeft, y: y - box.top - card.offsetTop, moved: false };
    card.classList.add('lifted');
    grid.classList.add('sorting');
    document.body.classList.add('sorting-cards');
    try {
      navigator.vibrate?.(12);
    } catch {
      /* continue on browsers that don't allow vibration */
    }
    follow(x, y);
  }

  function over(ev: PointerEvent) {
    if (!drag) return;
    drag.moved = true;
    follow(ev.clientX, ev.clientY);
    const box = grid.getBoundingClientRect();
    const x = ev.clientX - box.left;
    const y = ev.clientY - box.top;
    const list = cards();
    const target = list.find(
      (el) =>
        el !== drag?.card &&
        x >= el.offsetLeft &&
        x <= el.offsetLeft + el.offsetWidth &&
        y >= el.offsetTop &&
        y <= el.offsetTop + el.offsetHeight,
    );
    if (!target) return;
    const before = list.indexOf(target) < list.indexOf(drag.card) ? target : target.nextElementSibling;
    moveTo(drag.card, before);
    follow(ev.clientX, ev.clientY);
  }

  function clearDrag() {
    if (!drag) return;
    drag.card.classList.remove('lifted');
    drag.card.style.transform = '';
    grid.classList.remove('sorting');
    document.body.classList.remove('sorting-cards');
    drag = undefined;
  }
  let clickTimer: number | undefined;
  const forgetClick = () => {
    window.removeEventListener('click', suppressClick, true);
    window.clearTimeout(clickTimer);
  };
  function suppressClick(ev: MouseEvent) {
    if (ev.target instanceof Node && grid.contains(ev.target)) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    forgetClick();
  }
  function end() {
    clearPress();
    if (!drag) return;
    const { card, moved } = drag;
    clearDrag();
    if (!moved) return;
    finishMove(card);
    forgetClick();
    window.addEventListener('click', suppressClick, true);
    clickTimer = window.setTimeout(forgetClick, 250);
  }

  grid.addEventListener(
    'pointerdown',
    (ev) => {
      if (!(ev.target instanceof Element) || ev.button > 0 || drag) return;
      const card = ev.target.closest<HTMLElement>('[data-id]');
      if (!card || ev.target.closest('.save-btn')) return;
      if (ev.target.closest('[data-drag]')) {
        ev.preventDefault();
        start(card, ev.clientX, ev.clientY);
        return;
      }
      clearPress();
      const { clientX: x, clientY: y, pointerType: type } = ev;
      const timer = type === 'mouse' ? 0 : window.setTimeout(() => start(card, x, y), 380);
      press = { card, x, y, type, timer };
    },
    { signal },
  );
  window.addEventListener(
    'pointermove',
    (ev) => {
      if (press && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) > 7) {
        if (press.type === 'mouse') start(press.card, press.x, press.y);
        else clearPress();
      }
      over(ev);
    },
    { signal },
  );
  window.addEventListener('pointerup', end, { signal });
  window.addEventListener('pointercancel', end, { signal });
  grid.addEventListener('dragstart', (ev) => ev.preventDefault(), { signal });
  grid.addEventListener(
    'touchmove',
    (ev) => {
      if (drag) ev.preventDefault();
    },
    { signal, passive: false },
  );
  grid.addEventListener(
    'contextmenu',
    (ev) => {
      if (drag || press) ev.preventDefault();
    },
    { signal },
  );

  grid.addEventListener(
    'keydown',
    (ev) => {
      if (!(ev.target instanceof Element)) return;
      const handle = ev.target.closest<HTMLElement>('[data-drag]');
      const card = handle?.closest<HTMLElement>('[data-id]');
      if (!handle || !card) return;
      const list = cards();
      const from = list.indexOf(card);
      let to: number;
      switch (ev.key) {
        case 'ArrowLeft':
        case 'ArrowUp':
          to = from - 1;
          break;
        case 'ArrowRight':
        case 'ArrowDown':
          to = from + 1;
          break;
        case 'Home':
          to = 0;
          break;
        case 'End':
          to = list.length - 1;
          break;
        default:
          return;
      }
      ev.preventDefault();
      to = Math.max(0, Math.min(list.length - 1, to));
      if (to === from) return;
      const target = list[to]!;
      moveTo(card, to > from ? target.nextElementSibling : target);
      handle.focus();
      finishMove(card);
    },
    { signal },
  );

  return () => {
    listeners.abort();
    clearPress();
    clearDrag();
    forgetClick();
  };
}
