/*
 * Phones: the main pages in a bar along the bottom (src/styles/app.css shows it below 700 px), and More for the
 * rest. Home and More stay put; the learner chooses the three between them (profile.tabs). On a computer the same
 * More opens from a button in the header, under the menu.
 *
 * The bar and the sheet are kept for the whole visit, each drawn by its own React root. A redraw that today's code
 * did with innerHTML (the bar after the tabs are chosen, More each time it opens) draws afresh (a new key), so the
 * language switch (LANG) still translates the words of the nodes as they are added. Lighting the page's section
 * changes only classes and aria-current, as before.
 */
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { Icon as Drawn } from '../ui/icon.tsx';
import { Star } from './crumbs.tsx';
import { favKey, favs, onRecentChange, type PageLink, recentPages } from './favorites.ts';
import { type OnRecent, RecentClear, RecentX, removeRecent } from './recent.tsx';
import { type Section, sectionOf } from './sections.ts';

/** each main page: its address, name, icon and what it holds */
export const PAGES = {
  unlimited: ['#/unlimited', 'Practice', 'unlimited', 'Any skill or topic, as long as you like'],
  courses: ['#/courses', 'Courses', 'book', 'Every grade, and the CPM books'],
  tutor: ['#/tutor', 'Tutor', 'sparkle', 'Ask about any question'],
  cpm: ['#/cpm', 'CPM books', 'bookmark', 'Your class book, lesson by lesson'],
  tools: ['#/tools', 'Tools', 'calc', 'Calculators, labs and puzzles'],
  progress: ['#/progress', 'Progress', 'trophy', 'Your skills, streak and badges'],
  family: ['#/family', 'Family and class', 'school', 'Progress for everyone you help'],
  profile: ['#/profile', 'Profile', 'person', 'Your account, and who is learning'],
  settings: ['#/settings', 'Settings', 'settings', 'Theme, text size and more'],
  help: ['#/help', 'Help', 'info', 'Short how-tos for every part'],
  feedback: ['#/feedback', 'Send feedback', 'chat', 'Tell us about a bug or suggest an improvement'],
  sitemap: ['#/sitemap', 'All pages', 'globe', 'Everything in Procademy, in one place'],
} as const satisfies Record<string, readonly [string, string, string, string]>;
export type PageKey = keyof typeof PAGES;

export const CHOOSABLE: readonly PageKey[] = ['unlimited', 'courses', 'tutor', 'cpm', 'tools', 'progress'];
const DEFAULT_TABS: readonly PageKey[] = ['unlimited', 'courses', 'tutor'];
const choosable = (k: unknown): k is PageKey => CHOOSABLE.some((c) => c === k);
/** the three tabs between Home and More (profile.tabs, when it is three pages that can be chosen) */
export const chosenTabs = (saved: unknown): readonly PageKey[] =>
  Array.isArray(saved) && saved.length === 3 && saved.every(choosable) ? saved : DEFAULT_TABS;

export const isPhone = (): boolean =>
  typeof window.matchMedia === 'function' ? matchMedia('(max-width: 700px)').matches : innerWidth <= 700;

/* ---------- what More holds ---------- */
type Links = [string, string][];
/** the site's pages in groups (VIEWS.pageGroups) */
export interface SiteGroups {
  day: [string, Links];
  practice: [string, Links];
  courses: [string, Links];
  tools: [string, Links][];
  help: [string, Links];
  you: [string, Links];
}
export interface Chip {
  h: string;
  t: string;
  star: boolean;
  /** the page on screen */
  here: boolean;
}
export interface MoreSection {
  name: string;
  cls: string;
  /** each list, under its own subheading (sub) or not */
  lists: { sub: string | null; chips: Chip[] }[];
  /** Recent: Clear beside the heading, and an X on each page (recent.tsx) */
  recent?: true;
}
export interface MoreData {
  /** a phone's More (from the tab bar): the pages the bar hasn't, and Choose the tabs */
  phone: boolean;
  pages: PageKey[];
  a: MoreSection[];
  b: MoreSection[];
}
export interface MoreInput {
  phone: boolean;
  tabs: readonly PageKey[];
  /** favKey of the address on screen */
  hereKey: string;
  favs: PageLink[];
  recent: PageLink[];
  groups: SiteGroups | null;
}

/** what More holds: the pages not in the tab bar (on a computer, not in the menu), favorites, recent pages, then
    every other page in groups, tools by subject, so each is two taps away on a phone */
export function moreData({ phone, tabs, hereKey, favs: fav, recent, groups: g }: MoreInput): MoreData {
  const PHONE_MORE: readonly PageKey[] = [
    'cpm',
    'tools',
    'progress',
    'unlimited',
    'courses',
    'tutor',
    'family',
    'profile',
    'settings',
  ];
  const pages: PageKey[] = [
    ...(phone ? PHONE_MORE.filter((k) => !tabs.includes(k)) : (['family', 'profile', 'settings'] as const)),
    'help',
    'sitemap',
  ];
  const chips = (list: [string, string, boolean?][]): Chip[] =>
    list.map(([h, t, star]) => ({ h, t, star: !!star, here: favKey(h) === hereKey }));
  const one = (name: string, list: Chip[], cls = ''): MoreSection => ({
    name,
    cls,
    lists: [{ sub: null, chips: list }],
  });
  const rec = recent
    .filter((r) => favKey(r.h) !== hereKey && !fav.some((f) => favKey(f.h) === favKey(r.h)))
    .slice(0, 4);
  const shown = new Set<string>([...pages.map((k) => PAGES[k][0]), ...tabs.map((k) => PAGES[k][0]), '#/']);
  const rest = (list: Links): Links => list.filter(([h]) => !shown.has(h));
  const a: MoreSection[] = [];
  if (fav.length) a.push(one('Favorites', chips(fav.map((x) => [x.h, x.t, true]))));
  if (rec.length) a.push({ ...one('Recent', chips(rec.map((x) => [x.h, x.t])), 'more-recent'), recent: true });
  const b: MoreSection[] = [];
  if (g) {
    for (const [n, list] of [g.day, g.practice]) a.push(one(n, chips(rest(list))));
    b.push({
      name: 'Tools by subject',
      cls: 'more-tools',
      lists: g.tools.map(([n, list]) => ({ sub: n, chips: chips(list) })),
    });
    for (const [n, list] of [g.help, g.you, g.courses]) if (rest(list).length) b.push(one(n, chips(rest(list))));
  }
  return { phone, pages, a, b };
}

/* ---------- drawing ---------- */
function Icon({ cls, name, size }: { cls: string; name: string; size: number }) {
  return (
    <span className={cls}>
      <Drawn name={name} size={size} />
    </span>
  );
}

/** a style attribute written as it is (React would write margin:0 0 6px as margin: 0px 0px 6px) */
const styleAttr = (css: string) => (el: HTMLElement | null) => {
  el?.setAttribute('style', css);
};

export interface BarState {
  tabs: readonly PageKey[];
  /** the section lit (none until a page says) */
  sec: Section | null;
  /** the tabs lit since the bar was drawn (they keep an empty class attribute, as classList left it) */
  lit: readonly string[];
  moreOn: boolean;
  moreLit: boolean;
  /** More is open from this bar */
  expanded: boolean;
}
const litClass = (on: boolean, was: boolean) => (on ? 'active' : was ? '' : undefined);

export function TabBar({ bar, onMore }: { bar: BarState; onMore?: () => void }) {
  const links: [string, string, string, string][] = [['home', '#/', 'Home', 'home']];
  for (const k of bar.tabs) links.push([k, PAGES[k][0], PAGES[k][1], PAGES[k][2]]);
  return (
    <>
      {links.map(([k, href, name, ic], i) => (
        <a
          key={i}
          href={href}
          data-nav={k}
          className={litClass(k === bar.sec, bar.lit.includes(k))}
          aria-current={k === bar.sec ? 'page' : undefined}
        >
          <Icon cls="tab-ic" name={ic} size={22} />
          {name}
        </a>
      ))}
      <button
        type="button"
        id="tab-more"
        className={litClass(bar.moreOn, bar.moreLit)}
        aria-expanded={bar.expanded ? 'true' : 'false'}
        aria-controls="more-sheet"
        onClick={onMore}
      >
        <Icon cls="tab-ic" name="more" size={22} />
        More
      </button>
    </>
  );
}

function Chips({ chips }: { chips: Chip[] }) {
  return (
    <ul className="more-links">
      {chips.map((c, i) => (
        <li key={i}>
          <a href={c.h} aria-current={c.here ? 'page' : undefined}>
            {c.star ? (
              <span className="more-star">
                <Star on={true} />
              </span>
            ) : null}
            {c.t}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Recent: its heading with Clear beside it, then each page with its X */
function RecentSec({ sec, onRecent }: { sec: MoreSection; onRecent?: OnRecent }) {
  return (
    <section className={'more-sec ' + sec.cls} aria-labelledby="more-h-recent">
      <div className="more-hrow">
        <h3 className="more-h" id="more-h-recent">
          {sec.name}
        </h3>
        <RecentClear onClick={() => onRecent?.(null, 0)} />
      </div>
      <ul className="more-links">
        {sec.lists[0]?.chips.map((c, i) => (
          <li key={i} className="more-rec">
            <a href={c.h} aria-current={c.here ? 'page' : undefined}>
              {c.t}
            </a>
            <RecentX page={c} size={15} onClick={() => onRecent?.(c.h, i)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function MoreSec({ sec, onRecent }: { sec: MoreSection; onRecent?: OnRecent }) {
  if (sec.recent) return <RecentSec sec={sec} onRecent={onRecent} />;
  return (
    <section className={'more-sec' + (sec.cls ? ' ' + sec.cls : '')}>
      <h3 className="more-h">{sec.name}</h3>
      {sec.lists.map((l, i) => [
        l.sub === null ? null : (
          <h4 key={'h' + i} className="more-sub">
            {l.sub}
          </h4>
        ),
        <Chips key={i} chips={l.chips} />,
      ])}
    </section>
  );
}

/** Choose the tabs: three of the pages, then Save */
function TabPick({ on, onSave }: { on: readonly PageKey[]; onSave?: (tabs: PageKey[]) => void }) {
  const [checked, setChecked] = useState<readonly PageKey[]>(on);
  const n = checked.length;
  return (
    <>
      <p className="small muted" ref={styleAttr('margin:0 0 6px')}>
        Choose three. Home and More always stay.
      </p>
      {CHOOSABLE.map((k) => (
        <label key={k} className="tab-opt">
          <input
            type="checkbox"
            value={k}
            defaultChecked={on.includes(k)}
            disabled={!checked.includes(k) && n >= 3}
            onChange={(ev) => {
              const now = ev.currentTarget.checked;
              // at once, as before: a second box can be ticked straight after the first
              flushSync(() => setChecked((was) => CHOOSABLE.filter((x) => (x === k ? now : was.includes(x)))));
            }}
          />
          {' ' + PAGES[k][1]}
        </label>
      ))}
      {'\n      '}
      <div className="btn-row" ref={styleAttr('margin-top:8px')}>
        <button
          type="button"
          className="btn sm primary"
          id="tabs-save"
          disabled={n !== 3}
          onClick={() => onSave?.(CHOOSABLE.filter((k) => checked.includes(k)))}
        >
          Save
        </button>
      </div>
    </>
  );
}

export interface Pick {
  /** counts the times it was opened: each draws afresh */
  gen: number;
  open: boolean;
  on: readonly PageKey[];
}

export function MoreBody({
  data,
  sec,
  pick,
  onChoose,
  onSave,
  onRecent,
}: {
  data: MoreData;
  /** the section lit */
  sec: Section | null;
  pick: Pick | null;
  onChoose?: () => void;
  onSave?: (tabs: PageKey[]) => void;
  onRecent?: OnRecent;
}) {
  return (
    <>
      <div className="more-a">
        <div className="more-pages">
          {data.pages.map((k) => (
            <a
              key={k}
              className={'more-page' + (k === sec ? ' active' : '')}
              href={PAGES[k][0]}
              data-nav={k}
              aria-current={k === sec ? 'page' : undefined}
            >
              <Icon cls="more-ic" name={PAGES[k][2]} size={20} />
              <span>
                <b>{PAGES[k][1]}</b>
                <small>{PAGES[k][3]}</small>
              </span>
            </a>
          ))}
        </div>
        {data.a.map((s, i) => (
          <MoreSec key={i} sec={s} onRecent={onRecent} />
        ))}
      </div>
      <div className="more-b">
        {data.b.map((s, i) => (
          <MoreSec key={i} sec={s} />
        ))}
      </div>
      {data.phone ? (
        <div className="more-foot">
          <button
            type="button"
            className="btn sm ghost more-choose"
            id="tabs-choose"
            aria-expanded={pick?.open ? 'true' : 'false'}
            onClick={onChoose}
          >
            Choose the tabs at the bottom
          </button>
          <div className="tab-pick" id="tab-pick" hidden={!pick?.open}>
            {pick ? <TabPick key={pick.gen} on={pick.on} onSave={onSave} /> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}

/* ---------- the bar, the sheet and the header's More, for the whole visit ---------- */
export interface TabsAndMore {
  showMore(on: boolean, from?: Element | null): void;
  isOpen(): boolean;
  /** light the page's section (called while the router draws a page: drawn at the end of that commit) */
  light(sec: Section | null): void;
}

export function tabsAndMore(render: () => void): TabsAndMore {
  const tabbar = document.createElement('nav'),
    moreSheet = document.createElement('nav'),
    backdrop = document.createElement('div');
  tabbar.className = 'tabbar';
  tabbar.setAttribute('aria-label', 'Main');
  moreSheet.className = 'more-sheet';
  moreSheet.id = 'more-sheet';
  moreSheet.hidden = true;
  moreSheet.setAttribute('aria-label', 'More pages');
  backdrop.className = 'more-backdrop';
  backdrop.hidden = true;
  // a computer: More beside the profile button, for the pages the menu has no room for (header.tsx draws it)
  const topMore = document.getElementById('top-more') ?? document.createElement('button');

  const barRoot = createRoot(tabbar),
    sheetRoot = createRoot(moreSheet);
  let bar: BarState | null = null,
    barKey = 0,
    moreBtn: HTMLElement | null = null,
    moreFrom: Element | null = null;
  let sheet: { data: MoreData; sec: Section | null } | null = null,
    sheetKey = 0,
    pick: Pick | null = null,
    picks = 0;
  const shut = () => moreSheet.hidden === true;
  const tabsNow = () => chosenTabs(STORE.get().profile.tabs);
  const paint = (fn: () => void, sync: boolean) => (sync ? flushSync(fn) : fn());

  const drawBar = (sync = true) => {
    if (bar) {
      const el = <TabBar key={barKey} bar={bar} onMore={() => showMore(shut(), moreBtn)} />;
      paint(() => barRoot.render(el), sync);
    }
  };
  const drawSheet = (sync = true) => {
    if (sheet) {
      const el = (
        <MoreBody
          key={sheetKey}
          data={sheet.data}
          sec={sheet.sec}
          pick={pick}
          onChoose={chooseTabs}
          onSave={save}
          onRecent={(h, at) => removeRecent(moreSheet, h, at)}
        />
      );
      paint(() => sheetRoot.render(el), sync);
    }
  };

  function drawTabs() {
    bar = { tabs: tabsNow(), sec: null, lit: [], moreOn: false, moreLit: false, expanded: false };
    barKey++;
    drawBar();
    moreBtn = tabbar.querySelector('#tab-more');
    drawMore(shut() ? isPhone() : moreFrom !== topMore); // an open More keeps its kind (the tabs were just chosen in it)
  }
  function drawMore(phone: boolean) {
    const g = VIEWS.pageGroups();
    sheet = {
      data: moreData({
        phone,
        tabs: tabsNow(),
        hereKey: favKey(location.hash || '#/'),
        favs: favs(),
        recent: recentPages(),
        groups: g,
      }),
      sec: sectionOf(location.hash.replace(/^#/, '') || '/'),
    };
    pick = null;
    sheetKey++;
    drawSheet();
  }
  /** the three tabs between Home and More, chosen in the More sheet */
  function chooseTabs() {
    if (pick?.open) {
      pick = { ...pick, open: false };
      drawSheet();
      return;
    }
    pick = { gen: ++picks, open: true, on: tabsNow() };
    drawSheet();
    moreSheet.querySelector('#tab-pick')?.scrollIntoView({ block: 'nearest' });
  }
  function save(tabs: PageKey[]) {
    STORE.setProfile({ tabs });
    drawTabs();
    render();
    VIEWS.toast('Tabs saved');
  }

  document.body.append(backdrop, moreSheet, tabbar);
  function showMore(on: boolean, from?: Element | null) {
    if (on) {
      moreFrom = from || moreBtn;
      drawMore(moreFrom !== topMore); // from the tab bar: a phone's More
    }
    moreSheet.hidden = backdrop.hidden = !on;
    document.body.classList.toggle('more-open', on);
    const expanded = on && moreBtn === moreFrom;
    if (bar && bar.expanded !== expanded) {
      bar = { ...bar, expanded };
      drawBar();
    }
    topMore.setAttribute('aria-expanded', String(on && topMore === moreFrom));
    if (on) {
      moreSheet.scrollTop = 0;
      moreSheet.querySelector('a')?.focus({ preventScroll: true });
    }
  }
  drawTabs();
  // a page taken off Recent, here or in the sidebar: an open More shows the list as it is now, and stays open
  onRecentChange(() => {
    if (!shut()) drawMore(moreFrom !== topMore);
  });
  topMore.addEventListener('click', () => showMore(shut(), topMore));
  backdrop.addEventListener('click', () => showMore(false));
  const closeOnLink = (ev: Event) => {
    if (ev.target instanceof Element && ev.target.closest('a')) showMore(false);
  };
  moreSheet.addEventListener('click', closeOnLink); // also when it's the page already open
  tabbar.addEventListener('click', closeOnLink);
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !shut()) {
      const back = moreFrom;
      showMore(false);
      if (back instanceof HTMLElement) back.focus();
    }
  });
  window.addEventListener('hashchange', () => showMore(false));
  // the window crossing between phone and computer widths: More fits the new one
  if (typeof window.matchMedia === 'function') {
    const mq = matchMedia('(max-width: 700px)');
    const flip = () => {
      if (!shut()) showMore(false);
      drawMore(isPhone());
    };
    if (mq.addEventListener) mq.addEventListener('change', flip);
  }

  return {
    showMore,
    isOpen: () => !shut(),
    light(sec) {
      // the tab or More for the page's section is lit, on every page inside it too (a skill lights Courses)
      if (bar) {
        const moreOn = !!sec && sec !== 'home' && !tabsNow().includes(sec);
        bar = {
          ...bar,
          sec,
          lit: sec && !bar.lit.includes(sec) ? [...bar.lit, sec] : bar.lit,
          moreOn,
          moreLit: bar.moreLit || moreOn,
        };
        drawBar(false);
      }
      if (sheet) {
        sheet = { ...sheet, sec };
        drawSheet(false);
      }
    },
  };
}
