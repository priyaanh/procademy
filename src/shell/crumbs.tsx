/*
 * Breadcrumbs: the same line, in the same place, at the top of every page but Home. A page's own trail (a skill's
 * course and unit, a CPM chapter's book) is kept and tidied: it moves to the very top, starts at Home, and ends with
 * the page itself. Other pages get Home, their section and their name. The line also holds Back to course (units
 * and skills), Copy link and Full screen (tools) and the favorite star.
 *
 * The line is one <nav> kept for the whole visit, drawn by its own React root. Pages still draw into <main> with
 * innerHTML, which takes the line off; app.js's observer then calls place() again, which puts the same element
 * back at the top.
 */
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { dec } from './route-table.ts';
import { sectionHome, sectionOf } from './sections.ts';

export interface Crumb {
  href: string | null;
  text: string;
}

export interface Trail {
  path: string;
  items: Crumb[];
  /** Back to course, on a unit or skill page */
  back: { href: string; title: string } | null;
  /** Copy link and Full screen */
  tool: boolean;
  fav: boolean;
}

/** what the trail is made from */
export interface TrailInput {
  path: string;
  title: string;
  /** the page's own trail (null: the page drew none) */
  own: Crumb[] | null;
  back: Trail['back'];
  fav: boolean;
}

const HOME: Crumb = { href: '#/', text: 'Home' };

/** the breadcrumbs for a page, or null when there would be fewer than two */
export function crumbsFor({ path, title, own, back, fav }: TrailInput): Trail | null {
  const top = sectionHome(path);
  let items: Crumb[];
  if (own) {
    items = [...own];
    if (!items.length || items[0]!.href !== '#/') items.unshift(HOME);
    // and through its section: a skill's trail goes by Courses
    if (top && !items.some((x) => x.href === top[0]) && '#' + path !== top[0])
      items.splice(1, 0, { href: top[0], text: top[1] });
  } else {
    items = [HOME];
    if (top && top[1] !== title && '#' + path !== top[0] && '#' + path + '/' !== top[0])
      items.push({ href: top[0], text: top[1] });
    if (title) items.push({ href: null, text: title });
  }
  if (items.length < 2) return null;
  return { path, items, back, tool: sectionOf(path) === 'tools' && path !== '/tools', fav };
}

/** a page's own trail, read from its links and names */
export const ownCrumbs = (el: Element): Crumb[] =>
  [...el.children]
    .filter((e) => /^(A|SPAN|B|STRONG)$/.test(e.tagName))
    .map((e) => ({ href: e.tagName === 'A' ? e.getAttribute('href') : null, text: (e.textContent ?? '').trim() }))
    .filter((x) => x.text);

/** the course a unit or skill page belongs to */
export function courseOfPage(path: string) {
  let m = /^\/unit\/([^/]+)\//.exec(path);
  if (m) return ACADEMY.courseById(m[1]!);
  m = /^\/skill\/([^/]+)$/.exec(path);
  const w = m && ACADEMY.whereIs(dec(m[1]!));
  return w ? w.course : null;
}

/* ---------- the icons (app.js uses the star and the back arrow as markup) ---------- */
const STAR_D = 'm12 3.5 2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 17l-5.2 2.8 1-5.9-4.3-4.2 5.9-.8z';
const BACK_D = 'M19 12H5M11 6l-6 6 6 6';
const FULL_D = 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5';
const LINK_D = [
  'M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1',
  'M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1',
];

export const STAR = (on: boolean): string =>
  `<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${STAR_D}"/></svg>`;
export const BACK_IC = `<svg class="ic" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${BACK_D}"/></svg>`;

export function Star({ on }: { on: boolean }) {
  return (
    <svg
      className="ic"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill={on ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={STAR_D} />
    </svg>
  );
}

function LineIcon({ d }: { d: readonly string[] }) {
  return (
    <svg
      className="ic"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {d.map((p) => (
        <path key={p} d={p} />
      ))}
    </svg>
  );
}

/* on a phone the line keeps Home and the page just above this one (the page's own name is its heading) */
const itemClass = (k: number, last: number) => (k === last ? 'cr-cur' : k > 0 && k < last - 1 ? 'cr-mid' : 'cr-up');

export function CrumbsLine({ trail }: { trail: Trail }) {
  const { items, back, tool, fav } = trail;
  const last = items.length - 1;
  return (
    <>
      <ol>
        {items.map((x, k) => [
          k === 1 && last > 2 ? (
            <li key="gap" className="cr-gap" aria-hidden="true">
              …
            </li>
          ) : null,
          <li key={k} className={itemClass(k, last)}>
            {x.href && k < last ? (
              <a href={x.href}>{x.text}</a>
            ) : (
              <span aria-current={k === last ? 'page' : undefined}>{x.text}</span>
            )}
          </li>,
        ])}
      </ol>
      {/* the space today's markup always had between the two */}
      {'\n      '}
      <span className="crumb-acts">
        {back ? (
          <a className="crumb-btn crumb-back" href={back.href} title={back.title}>
            <LineIcon d={[BACK_D]} />
            <span className="cb-long">Back to course</span>
            <span className="cb-short">Course</span>
          </a>
        ) : null}
        {tool ? (
          <>
            <button
              type="button"
              className="crumb-btn crumb-share"
              title="Copy a link that opens this tool as it is now"
            >
              <LineIcon d={LINK_D} />
              <span>Copy link</span>
            </button>
            <button type="button" className="crumb-btn crumb-full" title="Use the whole screen for this tool">
              <LineIcon d={[FULL_D]} />
              <span>Full screen</span>
            </button>
          </>
        ) : null}
        <button
          type="button"
          className={'crumb-btn crumb-fav' + (fav ? ' on' : '')}
          aria-pressed={fav ? 'true' : 'false'}
          aria-label="Favorite"
          title={fav ? 'Remove from favorites' : 'Add to favorites (they’re listed under More)'}
        >
          <Star on={fav} />
        </button>
      </span>
    </>
  );
}

/** the page on screen, as the line reads it (times: when it was last placed, for the rate guard) */
export interface CrumbsPage {
  path: string;
  title: string;
  none?: boolean;
  times?: number[];
}

/** no breadcrumbs on Home, in a practice set or flashcards (their own Back is in the same spot), on the tutor's
    full-height page, or while a page loads */
export const noCrumbs = (page: CrumbsPage, main: HTMLElement): boolean =>
  !!page.none ||
  sectionOf(page.path) === 'home' ||
  !!main.querySelector('.ex-head, .boot-wait') ||
  document.body.classList.contains('on-ai-page');

/** the breadcrumbs of main: place() puts them in (or takes them away) for the page on screen; fav() redraws the star */
export function crumbsLine(main: HTMLElement, isFav: (hash: string) => boolean) {
  const nav = document.createElement('nav');
  const root = createRoot(nav);
  let trail: Trail | null = null,
    drawn = 0;
  /* Each placement draws the line afresh (a new key), as innerHTML did: the language switch (LANG) translates
     the words of nodes as they are added. Inside a React commit (a page drawn by the router), the update is
     flushed at the end of that commit, before the browser paints; elsewhere (the observer, the star) flushSync
     draws it at once. */
  const draw = (sync: boolean) => {
    if (!trail) return;
    const line = <CrumbsLine key={drawn} trail={trail} />;
    if (sync) flushSync(() => root.render(line));
    else root.render(line);
  };
  return {
    place(page: CrumbsPage, sync: boolean) {
      const path = page.path,
        mine = nav.parentNode === main ? nav : null;
      if (noCrumbs(page, main)) {
        mine?.remove();
        return;
      }
      const own = [...main.querySelectorAll('.crumbs:not([data-app])')];
      if (mine && mine.dataset.path === path && main.firstElementChild === mine && !own.length) return; // already in place
      const now = Date.now();
      page.times = (page.times || []).filter((t) => now - t < 1000).concat(now);
      if (page.times.length > 6) return; // never a tug of war with a page
      const course = courseOfPage(path);
      const next = crumbsFor({
        path,
        title: page.title || '',
        own: own[0] ? ownCrumbs(own[0]) : null,
        back: course ? { href: VIEWS._h.courseHref(course), title: course.title } : null,
        fav: isFav(location.hash),
      });
      if (!next) {
        mine?.remove();
        return;
      }
      own.forEach((el) => el.remove());
      if (!mine) for (const a of [...nav.attributes]) nav.removeAttribute(a.name); // as a new element
      nav.className = 'crumbs';
      nav.dataset.app = '1';
      nav.dataset.path = path;
      nav.setAttribute('aria-label', 'Breadcrumb');
      if (next.items.length > 2) nav.dataset.long = '1';
      else delete nav.dataset.long;
      trail = next;
      drawn++;
      draw(sync);
      main.prepend(nav);
    },
    fav(on: boolean) {
      if (!trail) return;
      trail = { ...trail, fav: on };
      draw(true);
    },
  };
}
