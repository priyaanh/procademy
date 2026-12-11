/*
 * The header's avatar: with several learners on this device, a short menu switches between them at once. With one
 * learner (or a modifier key held) the avatar keeps its own action.
 */
import { frame } from './frame.ts';

let avBtn: HTMLElement | null = null;

export const closeLearnerMenu = (): void => {
  const m = document.getElementById('learner-menu');
  if (m) m.remove();
  if (avBtn) avBtn.removeAttribute('aria-expanded');
};

const initial = (name: string | null | undefined): string => {
  const t = name ? name.trim() : '';
  return t ? window.VIEWS._h.esc(Array.from(t)[0]!.toUpperCase()) : '?';
};

function menuHtml(): string {
  const esc = window.VIEWS._h.esc,
    act = LEARNERS.active();
  return (
    '<p class="tiny muted">Who is practicing?</p>' +
    LEARNERS.list()
      .map((x) => {
        const hue = x.avatar ? x.avatar.hue : undefined;
        return `<button type="button" role="menuitemradio" aria-checked="${x.id === act}" data-switch="${esc(x.id)}"><span class="avatar" style="--av:${hue == null ? 215 : Number(hue) || 0}" aria-hidden="true">${initial(x.name)}</span><span class="lm-name">${esc(x.name || 'Unnamed learner')}</span>${x.id === act ? '<span class="tiny muted">now</span>' : x.pin ? '<span class="tiny muted">PIN</span>' : ''}</button>`;
      })
      .join('') +
    '<div class="lm-links"><a role="menuitem" href="#/profile">Profile</a><a role="menuitem" href="#/settings">Settings</a></div>'
  );
}

async function onMenuClick(e: MouseEvent): Promise<void> {
  const V = window.VIEWS,
    el = e.target as Element,
    b = el.closest<HTMLElement>('[data-switch]');
  if (el.closest('a')) {
    closeLearnerMenu();
    return;
  }
  if (!b) return;
  const id = b.dataset.switch!,
    who = LEARNERS.list().find((x) => x.id === id);
  if (id === LEARNERS.active()) {
    closeLearnerMenu();
    return;
  }
  if (who && who.pin) {
    try {
      sessionStorage.setItem('procademy.goLearners', '1');
    } catch {
      /* the Profile page opens at the top */
    }
    closeLearnerMenu();
    location.hash = '#/profile';
    V.toast(`Enter ${who.name || 'their'}’s PIN on the Profile page.`);
    return;
  }
  try {
    await LEARNERS.switchTo(id);
    closeLearnerMenu();
    V.toast(`Switched to ${(who && who.name) || 'this learner'}.`);
    frame.render();
  } catch (er) {
    closeLearnerMenu();
    V.toast((er as Error).message);
  }
}

function openMenu(btn: HTMLElement): void {
  const m = document.createElement('div');
  m.id = 'learner-menu';
  m.className = 'learner-menu';
  m.setAttribute('role', 'menu');
  m.setAttribute('aria-label', 'Switch learner');
  m.innerHTML = menuHtml();
  document.body.appendChild(m);
  const r = btn.getBoundingClientRect();
  m.style.top = Math.round(r.bottom + 8) + 'px';
  m.style.right = Math.max(8, Math.round(innerWidth - r.right)) + 'px';
  btn.setAttribute('aria-expanded', 'true');
  m.querySelector<HTMLElement>('[aria-checked="true"], button')!.focus();
  m.addEventListener('click', onMenuClick);
}

export function installLearnerMenu(): void {
  const btn = (avBtn = document.getElementById('avatar-btn'));
  if (btn)
    btn.addEventListener('click', (ev) => {
      if (!window.LEARNERS || LEARNERS.count() < 2 || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      ev.preventDefault();
      if (document.getElementById('learner-menu')) {
        closeLearnerMenu();
        return;
      }
      openMenu(btn);
    });
  document.addEventListener('click', (ev) => {
    const m = document.getElementById('learner-menu'),
      t = ev.target as Node;
    if (m && !m.contains(t) && t !== avBtn && !(avBtn && avBtn.contains(t))) closeLearnerMenu();
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && document.getElementById('learner-menu')) {
      closeLearnerMenu();
      if (avBtn) avBtn.focus();
    }
  });
  window.addEventListener('hashchange', closeLearnerMenu);
}
