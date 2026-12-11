/*
 * The header drawn by React (src/shell/header.tsx) holds every element the rest of the app attaches to, in the
 * order app.css lays them out, and its menu lights the right section on every page.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  Object.assign(globalThis, { window: globalThis }); // icons.ts puts ICONS on window
});
await import('../../src/shell/icons.ts');
const { HeaderBar, MENU } = await import('../../src/shell/header.tsx');
const { sectionOf } = await import('../../src/shell/sections.ts');

const html = renderToStaticMarkup(createElement(HeaderBar, { version: '9.9.9' }));
const at = (needle: string) => {
  const i = html.indexOf(needle);
  expect(i, needle).toBeGreaterThan(-1);
  return i;
};

describe('header', () => {
  test('every element another part attaches to is there, once, in order', () => {
    const order = [
      'class="brand"', // brandHome (sidebar.tsx), the tour
      'data-brand=""', // applyPrefs writes the site's name
      'class="brand-version"',
      'class="top-title"', // the page's name on a phone (app.js)
      'class="iconbtn side-bell"',
      'id="side-toggle"', // the rail (sidebar.tsx)
      'class="nav"', // lit section, the tour, focus after a menu choice (app.js)
      'id="search-form"', // quick search, the search page
      'id="search-input"',
      'id="side-extra"', // the sidebar's lists
      'id="search-open"',
      'id="stats"', // streak and points; the study timer's chip goes before it (prep.ts)
      'id="top-more"', // More on a computer (tabbar.tsx)
      'id="avatar-btn"', // the account's avatar, the learner menu
      'href="#/settings"', // the tour's last stop
    ];
    const places = order.map(at);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    for (const id of html.matchAll(/ id="([^"]+)"/g)) expect(html.split(` id="${id[1]}"`).length, id[1]).toBe(2);
    expect(html).toContain('Version 9.9.9');
  });

  test('each menu item is the page that lights it, with its icon and name', () => {
    for (const [nav, href, name] of MENU) {
      expect(sectionOf(href.replace(/^#/, '')), href).toBe(nav);
      expect(html).toMatch(
        new RegExp(
          `<a href="${href}" data-nav="${nav}" title="[^"]+"><span class="nav-ic"[^>]*><svg[^]*?</span><span class="nav-tx">${name}</span></a>`,
        ),
      );
    }
  });

  test('the section of the page on screen is lit, and only it', () => {
    const lit = renderToStaticMarkup(
      createElement(HeaderBar, { version: '1', state: { section: 'tools', stats: null, statsDrawn: 0, title: '' } }),
    );
    expect(lit.match(/class="active"/g)).toHaveLength(1);
    expect(lit).toMatch(/<a href="#\/tools" data-nav="tools" title="[^"]+" class="active" aria-current="page">/);
    expect(html).not.toContain('aria-current');
  });

  test('streak and points, as the old pills, and the name of the page', () => {
    const show = (days: number, points: number) =>
      renderToStaticMarkup(
        createElement(HeaderBar, {
          version: '1',
          state: { section: null, stats: { days, points }, statsDrawn: 1, title: 'Fractions' },
        }),
      );
    expect(show(3, 5890)).toContain(
      '<div class="stats" id="stats"><span class="stat-pill" title="Practice streak in days">Streak 3</span><span class="stat-pill" title="Points">5,890 pts</span></div>',
    );
    expect(show(0, 0)).toContain('<span class="stat-pill cold" title="Practice streak in days">Streak 0</span>');
    expect(show(0, 0)).toContain('<span class="top-title" aria-hidden="true">Fractions</span>');
    expect(html).toContain('<div class="stats" id="stats"></div>');
  });

  test('the controls are named', () => {
    for (const label of [
      'Procademy home',
      'Main',
      'Updates',
      'Search skills, courses and tools',
      'Search',
      'More',
      'Your profile',
      'Settings',
    ])
      at(`aria-label="${label}"`);
  });
});
