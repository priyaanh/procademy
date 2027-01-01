/* The on-screen keyboard, on phones and tablets: while it is open, body.kb-open moves the tab bar and the floating
   buttons out of the way, and the field being typed in stays on screen. --seen-bottom (on <html>) says where the part
   of the page above the keyboard ends, for a page that fits itself to it, as the tutor does on an iPad. */

const isField = (el: Element | null): boolean => !!el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);

/** watches the keyboard for the fields in main; returns what stops it */
export function keepFieldInView(main: HTMLElement): () => void {
  const vv = window.visualViewport;
  if (!vv) return () => {};
  const root = document.documentElement;
  const stop = new AbortController();
  const { signal } = stop;
  /** the row of keys over a plugged-in keyboard counts too; zooming in with two fingers doesn't */
  const fit = () => {
    const covered = isField(document.activeElement) && vv.scale <= 1.01 && window.innerHeight - vv.height > 40;
    if (covered) root.style.setProperty('--seen-bottom', `${Math.round(vv.pageTop + vv.height)}px`);
    else root.style.removeProperty('--seen-bottom');
    return covered;
  };
  vv.addEventListener(
    'resize',
    () => {
      const el = document.activeElement;
      const open = isField(el) && vv.height < window.innerHeight * 0.78;
      document.body.classList.toggle('kb-open', open);
      // Safari slides the whole page up to show the field; the tutor makes room for it instead, so it slides back
      if (fit() && document.body.classList.contains('on-ai-page')) {
        window.scrollTo(0, 0);
        fit();
      }
      if (open && el && main.contains(el)) {
        const r = el.getBoundingClientRect();
        if (r.bottom > vv.offsetTop + vv.height - 16 || r.top < 70) el.scrollIntoView({ block: 'center' });
      }
    },
    { signal },
  );
  vv.addEventListener('scroll', fit, { signal });
  return () => stop.abort();
}
