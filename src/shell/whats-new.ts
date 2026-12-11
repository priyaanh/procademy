/*
 * What's new, once, the first time after an update: the newest items, with Got it. A first visit has nothing to
 * announce, so it only marks the update as seen.
 */
export function installWhatsNew(): void {
  const W = window.WHATSNEW,
    latest = W && W.UPDATES && W.UPDATES[0];
  if (!latest || window.PROCADEMY_OFFLINE) return;
  const S = window.STORE,
    st = S.get(),
    p = st.profile,
    returning = Object.values(st.days).some((d) => d.q) || Object.keys(st.skills).length;
  if (p.seenUpdate === latest[0]) return;
  if (!returning) {
    S.setProfile({ seenUpdate: latest[0] });
    return;
  }
  const esc = window.VIEWS._h.esc,
    items = latest[1].slice(0, 3);
  const pop = document.createElement('aside');
  pop.id = 'wn-pop';
  pop.className = 'wn-pop';
  pop.setAttribute('aria-labelledby', 'wn-pop-h');
  pop.innerHTML = `<div class="row between"><h2 id="wn-pop-h">New in Procademy</h2><button type="button" class="iconbtn sm" id="wn-pop-x" aria-label="Close">${ICONS.svg('close', 18)}</button></div>
      <ul>${items.map(([href, name, what]) => `<li><a href="${esc(href)}"><b>${esc(name)}</b></a><span class="small muted">${esc(what.length > 90 ? what.slice(0, 87) + '…' : what)}</span></li>`).join('')}</ul>
      <div class="btn-row"><a class="btn sm" href="#/new">See everything new</a><button type="button" class="btn sm primary" id="wn-pop-ok">Got it</button></div>`;
  const seen = () => {
    S.setProfile({ seenUpdate: latest[0] });
    pop.remove();
  };
  document.body.appendChild(pop);
  pop.querySelector('#wn-pop-ok')!.addEventListener('click', seen);
  pop.querySelector('#wn-pop-x')!.addEventListener('click', seen);
  pop.querySelectorAll('a').forEach((a) => a.addEventListener('click', seen));
}
