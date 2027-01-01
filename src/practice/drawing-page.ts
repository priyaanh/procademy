/*
 * The scratch pad: a drawing page that opens over a practice question (the pencil above it), with the question at the
 * top, colors to pick, a pen and an eraser in three sizes, Undo, Redo and Clear. The drawing stays with its question
 * (item.drawing), and a small picture of it waits under the question once the page is closed.
 */
import type { Item } from '../core/engine.ts';
import { floating } from '../ui/floating.ts';
import { extent, finish, INKS, inkColor, lineWidth, paint, type Stroke } from './drawing-strokes.ts';

type Kept = Pick<Item, 'drawing' | 'scratchImage'>;
type State = { strokes: Stroke[]; image: string | undefined };

const PEN = [3, 6, 12],
  ERASER = [22, 48, 90],
  SIZE_NAMES = ['Small', 'Medium', 'Large'];

/** what was last picked, for the next question's page */
const picked = { erase: false, color: 'ink', any: '#14b8a6', pen: 0, eraser: 1 };

const ICON = (name: string, size = 20) => ICONS.svg(name, size);
const isDark = () => getComputedStyle(document.documentElement).colorScheme.includes('dark');

/** a drawing from before the page kept lines is a picture: it goes under the new lines */
const pictures = new Map<string, Promise<HTMLImageElement | null>>();
function picture(src: string): Promise<HTMLImageElement | null> {
  let p = pictures.get(src);
  if (!p) {
    p = new Promise((done) => {
      const im = new Image();
      im.onload = () => done(im);
      im.onerror = () => done(null);
      im.src = src;
    });
    pictures.clear();
    pictures.set(src, p);
  }
  return p;
}

/** draws it all on a canvas, smaller if it would not fit; returns how much smaller */
function drawAll(cv: HTMLCanvasElement, state: State, im: HTMLImageElement | null, fill = false): number {
  const ctx = cv.getContext('2d'),
    W = cv.clientWidth,
    H = cv.clientHeight,
    dpr = window.devicePixelRatio || 1;
  if (!ctx || !W || !H) return 1;
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  const box = extent(state.strokes),
    iw = im ? im.naturalWidth / dpr : 0,
    ih = im ? im.naturalHeight / dpr : 0;
  const right = Math.max(box.right, iw) + 14,
    bottom = Math.max(box.bottom, ih) + 14;
  const scale = Math.min(fill ? 0.6 : 1, W / right, H / bottom);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
  if (im) ctx.drawImage(im, 0, 0, iw, ih);
  const dark = isDark();
  for (const s of state.strokes) {
    const color = inkColor(s.c, dark);
    paint(ctx, s, color);
    finish(ctx, s, color);
  }
  return scale;
}

export const hasDrawing = (item: Kept | undefined): boolean => !!item && !!(item.drawing?.length || item.scratchImage);

/** the small picture of the drawing under the question; pressing it opens the page again. Nothing when there is none. */
export function drawingCard(item: Kept, open: () => void): HTMLElement | null {
  if (!hasDrawing(item)) return null;
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'draw-card';
  card.innerHTML = `<canvas aria-hidden="true"></canvas><span class="draw-card-go">${ICON('pencil', 16)}<span>Open your drawing</span></span>`;
  card.addEventListener('click', open);
  const cv = card.querySelector('canvas')!;
  const draw = async () => {
    const im = item.scratchImage ? await picture(item.scratchImage) : null;
    drawAll(cv, { strokes: item.drawing ?? [], image: item.scratchImage }, im, true);
  };
  requestAnimationFrame(() => void draw());
  return card;
}

/** the question as it is on the page, to look at while drawing: nothing in it can be pressed */
function copyOf(question: Element | null): HTMLElement | null {
  if (!question) return null;
  const copy = question.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('button, input, select, textarea, .lead').forEach((el) => el.remove());
  copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  copy.removeAttribute('id');
  copy.className = 'draw-q';
  return copy;
}

/** opens the page over everything; from: what was pressed (it grows out of it), closed: once it is put away */
export function openDrawing(
  item: Kept,
  { question, from, closed }: { question: Element | null; from?: Element | null; closed: () => void },
): HTMLDialogElement {
  document.querySelectorAll('.draw-page').forEach((old) => old.remove()); // one still fading away
  const page = document.createElement('dialog');
  page.className = 'draw-page';
  page.setAttribute('aria-labelledby', 'draw-h');
  const tool = (id: string, icon: string, name: string, title: string) =>
    `<button type="button" class="draw-tool" data-do="${id}" aria-label="${name}" title="${title}">${ICON(icon, 22)}</button>`;
  page.innerHTML = `
    <div class="draw-sky" aria-hidden="true"></div>
    <div class="draw-head">
      <button type="button" class="draw-badge" aria-label="Move with the arrow keys" title="Drag the top bar to move it; double-click puts it back in the middle">${ICON('pencil', 20)}</button>
      <h2 id="draw-h">Scratch pad</h2>
      <button type="button" class="btn primary" data-do="done">Done</button>
    </div>
    <div class="draw-paper">
      <p class="draw-empty" aria-hidden="true">Draw or write your working here</p>
      <canvas aria-label="Scratch pad for working"></canvas>
      <span class="draw-tip" aria-hidden="true" hidden></span>
    </div>
    <div class="draw-tray" role="toolbar" aria-label="Drawing tools">
      <div class="draw-set" role="group" aria-label="Tool">
        ${tool('pen', 'pencil', 'Pen', 'Pen (P)')}${tool('eraser', 'eraser', 'Eraser', 'Eraser (E)')}
      </div>
      <div class="draw-set draw-sizes" role="group" aria-label="Size">
        ${SIZE_NAMES.map((n, k) => `<button type="button" class="draw-tool draw-size" data-size="${k}" aria-label="${n}" title="${n}"><i></i></button>`).join('')}
      </div>
      <div class="draw-set" role="group" aria-label="Changes">
        ${tool('undo', 'undo', 'Undo', 'Undo')}${tool('redo', 'redo', 'Redo', 'Redo')}${tool('clear', 'trash', 'Clear', 'Clear the page (Undo brings it back)')}
      </div>
      <div class="draw-set draw-inks" role="group" aria-label="Color">
        ${INKS.map((i, k) => `<button type="button" class="draw-ink" data-ink="${i.key}" style="--k:${k}" aria-label="${i.name}" title="${i.name}"></button>`).join('')}
        <label class="draw-ink draw-any" style="--k:${INKS.length}" title="Any color"><input type="color" aria-label="Any color" value="${picked.any}"></label>
      </div>
    </div>`;
  const $ = <E extends HTMLElement>(sel: string) => page.querySelector<E>(sel)!;
  const q = copyOf(question);
  if (q) $('.draw-head').after(q);

  const paper = $('.draw-paper'),
    cv = $<HTMLCanvasElement>('canvas'),
    tip = $('.draw-tip'),
    any = $<HTMLInputElement>('.draw-any input');
  let state: State = { strokes: item.drawing ?? [], image: item.scratchImage };
  let past: State[] = [],
    next: State[] = [];
  let im: HTMLImageElement | null = null,
    scale = 1;
  let live: { s: Stroke; id: number; at: number; w: number } | null = null,
    penAt = 0;

  const size = () => (picked.erase ? ERASER[picked.eraser]! : PEN[picked.pen]!);
  const color = () => inkColor(picked.color, isDark());
  const redraw = () => {
    scale = drawAll(cv, state, state.image ? im : null);
  };
  /** the buttons and the paper, as things now are */
  const show = () => {
    const empty = !state.strokes.length && !state.image && !live;
    paper.classList.toggle('is-empty', empty);
    page.style.setProperty('--ink-now', color());
    page.classList.toggle('erasing', picked.erase);
    const press = (sel: string, on: boolean) => $(sel).setAttribute('aria-pressed', String(on));
    press('[data-do="pen"]', !picked.erase);
    press('[data-do="eraser"]', picked.erase);
    for (let k = 0; k < 3; k++) press(`[data-size="${k}"]`, k === (picked.erase ? picked.eraser : picked.pen));
    const dark = isDark();
    for (const i of INKS) {
      const b = $(`[data-ink="${i.key}"]`);
      b.style.setProperty('--c', inkColor(i.key, dark));
      b.setAttribute('aria-pressed', String(!picked.erase && picked.color === i.key));
    }
    $('.draw-any').classList.toggle('on', !picked.erase && picked.color.startsWith('#'));
    $<HTMLButtonElement>('[data-do="undo"]').disabled = !past.length;
    $<HTMLButtonElement>('[data-do="redo"]').disabled = !next.length;
    $<HTMLButtonElement>('[data-do="clear"]').disabled = empty;
  };
  const keep = () => {
    if (state.strokes.length) item.drawing = state.strokes;
    else delete item.drawing;
    if (state.image) item.scratchImage = state.image;
    else delete item.scratchImage;
  };
  /** a change that Undo can take back */
  const change = (to: State) => {
    past.push(state);
    next = [];
    state = to;
    keep();
  };
  const step = (back: boolean) => {
    const to = (back ? past : next).pop();
    if (!to || live) return;
    (back ? next : past).push(state);
    state = to;
    keep();
    redraw();
    show();
  };
  const act: Record<string, () => void> = {
    done: () => page.close(),
    pen: () => (picked.erase = false),
    eraser: () => (picked.erase = true),
    undo: () => step(true),
    redo: () => step(false),
    clear: () => {
      change({ strokes: [], image: undefined });
      redraw();
      $('[data-do="undo"]').removeAttribute('disabled');
      $('[data-do="undo"]').focus();
    },
  };
  page.addEventListener('click', (ev) => {
    if (ev.target === page) {
      page.close(); // the dimmed page around it
      return;
    }
    const b = (ev.target as Element).closest<HTMLElement>('button');
    if (!b) return;
    if (b.dataset.do) act[b.dataset.do]!();
    if (b.dataset.size) picked[picked.erase ? 'eraser' : 'pen'] = Number(b.dataset.size);
    if (b.dataset.ink) {
      picked.color = b.dataset.ink;
      picked.erase = false;
    }
    show();
  });
  const anyColor = () => {
    picked.color = picked.any = any.value;
    picked.erase = false;
    show();
  };
  any.addEventListener('input', anyColor);
  any.addEventListener('click', anyColor);
  page.addEventListener('keydown', (ev) => {
    ev.stopPropagation(); // the page's own keys (the tutor's, the shortcuts) wait while it is open
    const k = ev.key.toLowerCase();
    if ((ev.metaKey || ev.ctrlKey) && (k === 'z' || k === 'y')) {
      ev.preventDefault();
      step(k === 'z' && !ev.shiftKey);
    } else if (!ev.metaKey && !ev.ctrlKey && !ev.altKey && (k === 'p' || k === 'e')) {
      picked.erase = k === 'e';
      show();
    }
  });

  /* ---------- drawing ---------- */
  const at = (ev: PointerEvent): [number, number] => {
    const r = cv.getBoundingClientRect(),
      z = (cv.clientWidth || 1) / (r.width || 1) / scale;
    return [(ev.clientX - r.left) * z, (ev.clientY - r.top) * z];
  };
  // the tip: a ring as wide as the line or the eraser, that follows the pointer
  const moveTip = (ev: PointerEvent) => {
    const r = cv.getBoundingClientRect(),
      d = Math.max(6, size() * scale);
    tip.hidden = ev.pointerType === 'touch' && !(live && picked.erase);
    tip.style.width = tip.style.height = `${d}px`;
    tip.style.translate = `${ev.clientX - r.left - d / 2}px ${ev.clientY - r.top - d / 2}px`;
  };
  const push = (ev: PointerEvent) => {
    if (!live) return;
    const [x, y] = at(ev),
      { p } = live.s,
      k = p.length - 3;
    const d = Math.hypot(x - p[k]!, y - p[k + 1]!);
    if (d * scale < 1.5) return;
    const target = live.s.e
      ? size()
      : lineWidth(size(), d / Math.max(1, ev.timeStamp - live.at), ev.pointerType === 'pen' ? ev.pressure : null);
    live.w += (target - live.w) * 0.35;
    live.at = ev.timeStamp;
    p.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(live.w * 10));
  };
  cv.addEventListener('pointerdown', (ev) => {
    // while a pen is in use, a palm resting on the page draws nothing
    if (ev.pointerType === 'touch' && Date.now() - penAt < 1500) return;
    const penErases = ev.button === 5 || (ev.buttons & 32) === 32; // the pen's other end
    if (live || (ev.button !== 0 && !penErases)) return;
    ev.preventDefault();
    try {
      cv.setPointerCapture(ev.pointerId);
    } catch {
      /* the pointer is already up */
    }
    if (ev.pointerType === 'pen') penAt = Date.now();
    const [x, y] = at(ev),
      erase = picked.erase || penErases,
      w = erase
        ? picked.erase
          ? size()
          : ERASER[1]!
        : lineWidth(size(), 0, ev.pointerType === 'pen' ? ev.pressure : null);
    const s: Stroke = { c: picked.color, p: [Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(w * 10)] };
    if (erase) s.e = 1;
    live = { s, id: ev.pointerId, at: ev.timeStamp, w };
    page.classList.add('drawing');
    const ctx = cv.getContext('2d');
    if (ctx) paint(ctx, s, color());
    moveTip(ev);
    show();
  });
  cv.addEventListener('pointermove', (ev) => {
    if (live && ev.pointerId !== live.id) return;
    moveTip(ev);
    if (!live) return;
    if (ev.pointerType === 'pen') penAt = Date.now();
    const from = live.s.p.length / 3;
    const between = ev.getCoalescedEvents?.() ?? [];
    for (const e of between.length ? between : [ev]) push(e);
    const ctx = cv.getContext('2d');
    if (ctx && live.s.p.length / 3 > from) paint(ctx, live.s, color(), from);
  });
  const up = (ev: PointerEvent) => {
    if (!live || ev.pointerId !== live.id) return;
    if (ev.pointerType === 'pen') penAt = Date.now();
    const { s } = live;
    live = null;
    page.classList.remove('drawing');
    const ctx = cv.getContext('2d');
    if (ctx) finish(ctx, s, color());
    if (ev.pointerType === 'touch') tip.hidden = true;
    // erasing an empty page is no change
    if (!s.e || state.strokes.length || state.image) change({ strokes: [...state.strokes, s], image: state.image });
    show();
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointerleave', () => live || (tip.hidden = true));

  const still = floating(page, {
    bar: $('.draw-head'),
    mover: $('.draw-badge'),
    minW: 440,
    minH: 470,
    key: 'procademy.drawing.v1',
    floats: () => window.innerWidth > 700 && window.innerHeight > 500,
  });
  const fit = new ResizeObserver(() => live || redraw());
  page.addEventListener('close', () => {
    fit.disconnect();
    still();
    past = next = [];
    closed();
    setTimeout(() => page.remove(), 320); // once it has faded
  });
  document.body.append(page);
  show();
  const f = from?.getBoundingClientRect();
  page.showModal();
  if (f?.width) {
    page.style.setProperty('--from-x', `${f.left + f.width / 2 - page.offsetLeft}px`);
    page.style.setProperty('--from-y', `${f.top + f.height / 2 - page.offsetTop}px`);
  }
  $('[data-do="pen"]').focus({ preventScroll: true });
  redraw();
  fit.observe(cv);
  if (state.image)
    void picture(state.image).then((got) => {
      im = got;
      redraw();
    });
  return page;
}
