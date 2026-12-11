/*
 * The header: the logo, the menu, search, streak and points, More, the profile and Settings. On a computer it is
 * also the sidebar (app.css): the bell, the panel button and the lists under the menu sit in it too.
 *
 * It is drawn once, before the parts that read it load (src/app-modules.ts), and never redrawn: those parts still
 * attach to its elements by id and change them in place (quick search adds its panel, the study timer its chip, the
 * account the avatar, app.js the streak and the lit menu item). React keeps none of that, so a second render
 * would undo it.
 */
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Icon } from '../ui/icon.tsx';
import { NavLabel, navTitle } from './sidebar.tsx';

/** the menu: each page's section (data-nav, sections.ts), address and name */
export const MENU: readonly (readonly [nav: string, href: string, name: string])[] = [
  ['home', '#/', 'Home'],
  ['courses', '#/courses', 'Courses'],
  ['unlimited', '#/unlimited', 'Practice'],
  ['cpm', '#/cpm', 'CPM'],
  ['tutor', '#/tutor', 'Tutor'],
  ['tools', '#/tools', 'Tools'],
  ['progress', '#/progress', 'Progress'],
];

function Logo() {
  return (
    <svg className="logo" aria-hidden="true" viewBox="0 0 64 64">
      <defs>
        <linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b82ff" />
          <stop offset="1" stopColor="#1650e0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#logo-g)" />
      <g transform="rotate(40 32 32)">
        <path d="M21.5 27C15 30 12.5 36 13 42.5L21.5 38.5Z" fill="#fff" />
        <path d="M42.5 27C49 30 51.5 36 51 42.5L42.5 38.5Z" fill="#fff" />
        <path d="M32 6C41.5 12.5 45 24.5 43 38H21C19 24.5 22.5 12.5 32 6Z" fill="#fff" />
        <circle cx="32" cy="22.5" r="5.6" fill="#1a5ae8" />
        <circle cx="30.3" cy="20.8" r="1.9" fill="#fff" fillOpacity=".55" />
        <path d="M26 38H38L36.5 41.5H27.5Z" fill="#cfe0ff" />
        <path d="M27.5 41.5C27.5 48 30 52.5 32 56C34 52.5 36.5 48 36.5 41.5Z" fill="#ffb020" />
        <path d="M30 41.5C30 45.5 31 48.5 32 50.5C33 48.5 34 45.5 34 41.5Z" fill="#ffe08a" />
      </g>
    </svg>
  );
}

// the search magnifiers are drawn a little differently from ICONS' search
function BoxMagnifier() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function ButtonMagnifier() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <path d="M15.5 15.5 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function Gear() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"
        transform="translate(-1 0)"
      />
    </svg>
  );
}

export function HeaderBar({ version }: { version: string }) {
  return (
    <div className="bar">
      <a className="brand" href="#/" aria-label="Procademy home">
        <Logo />
        <span className="brand-text">
          <span className="word" data-brand="">
            Procademy
          </span>
          {/* shown in the sidebar only (app.css) */}
          <span className="brand-version">{`Version ${version}`}</span>
        </span>
      </a>
      {/* a phone shows the page's name here once its heading scrolls under the header (app.js) */}
      <span className="top-title" aria-hidden="true" />
      <a className="iconbtn side-bell" href="#/new" aria-label="Updates" title="What’s new in Procademy">
        <Icon name="bell" size={19} />
      </a>
      {/* its name and state follow the rail (sidebar.tsx) */}
      <button type="button" className="iconbtn side-toggle" id="side-toggle">
        <Icon name="panel" size={19} />
      </button>
      <nav className="nav" aria-label="Main">
        {MENU.map(([nav, href, name]) => (
          <a key={nav} href={href} data-nav={nav} title={navTitle(nav) ?? undefined}>
            <NavLabel nav={nav} label={name} />
          </a>
        ))}
      </nav>
      <div className="search">
        {/* biome-ignore lint/a11y/useSemanticElements: a form, so Enter searches; app.css and quick search use it */}
        <form id="search-form" role="search">
          <span className="qs-field">
            <span className="icon" aria-hidden="true">
              <BoxMagnifier />
            </span>
            <input
              id="search-input"
              type="search"
              placeholder="Search skills, courses and tools"
              aria-label="Search skills, courses and tools"
              autoComplete="off"
            />
          </span>
        </form>
      </div>
      {/* the sidebar's lists (sidebar.tsx draws them in their own root) */}
      <div className="side-extra" id="side-extra" />
      <button type="button" className="search-open" id="search-open" aria-label="Search">
        <ButtonMagnifier />
      </button>
      <div className="stats" id="stats" />
      <button
        type="button"
        className="iconbtn top-more"
        id="top-more"
        aria-expanded="false"
        aria-controls="more-sheet"
        aria-label="More"
        title="More pages, your favorites and recent pages"
      >
        <Icon name="more" size={20} />
      </button>
      {/* biome-ignore lint/a11y/useAnchorContent: named by its aria-label; the account draws the learner's avatar in it */}
      <a className="avatar-btn" id="avatar-btn" href="#/profile" aria-label="Your profile" title="Your profile" />
      <a className="iconbtn" href="#/settings" aria-label="Settings" title="Settings">
        <Gear />
      </a>
    </div>
  );
}

/** draws the header into index.html's <header class="top">, at once */
export function drawHeader(): void {
  const top = document.querySelector('header.top');
  if (!top) return;
  flushSync(() => createRoot(top).render(<HeaderBar version={__APP_VERSION__} />));
}
