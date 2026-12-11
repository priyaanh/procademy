/*
 * A message that stays until it's put away (APP.notice), and the small helpers the access and speed parts share.
 */
import type { Session } from '../core/engine.ts';
import { frame } from './frame.ts';

type SessionRoot = HTMLElement & { __session?: Session };
/** the page's <main>, with the practice set drawn into it */
export const pageRoot = (): SessionRoot => frame.main as SessionRoot;

export const svg = (n: string, k?: number): string => (window.ICONS ? ICONS.svg(n, k || 20) : '');
export const esc = (s: unknown): string => VIEWS._h.esc(s);

type NoticeOpts = NonNullable<Parameters<typeof APP.notice>[1]>;

/** a message that stays until it's put away: a timer that ended, storage that's full.
    APP.notice(text, { id, icon, ok, actions: [[label, fn(bar)]], quiet }) */
export function installNotice(): void {
  APP.notice = function notice(text: string, opts?: NoticeOpts): HTMLElement {
    const o = opts || {};
    const id = o.id || 'app-notice',
      old = document.getElementById(id);
    if (old) old.remove();
    const acts = o.actions || [],
      bar = document.createElement('div');
    bar.id = id;
    bar.className = 'app-notice';
    bar.setAttribute('role', o.quiet ? 'status' : 'alert');
    bar.innerHTML = `<span class="an-ic" aria-hidden="true">${svg(o.icon || 'info')}</span><p>${esc(text)}</p><span class="an-acts">${acts.map(([l], k) => `<button type="button" class="btn sm${k ? '' : ' primary'}" data-act="${k}">${esc(l)}</button>`).join('')}<button type="button" class="btn sm${acts.length ? ' ghost' : ' primary'}" data-ok>${esc(o.ok || 'OK')}</button></span>`;
    bar.addEventListener('click', (ev) => {
      const b = (ev.target as Element).closest('button');
      if (!b) return;
      if (b.hasAttribute('data-ok')) {
        bar.remove();
        return;
      }
      const a = acts[Number(b.dataset.act)];
      if (a && a[1]) a[1](bar);
    });
    document.body.appendChild(bar);
    return bar;
  };
}
