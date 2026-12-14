/*
 * The shared components (src/ui/) draw the markup the old screens write by hand. Where the old side is a pure
 * function of its arguments (views.js choice, setSeg, setToggle, meTabs, explainBtn, toast; ICONS.svg) it is called
 * as it is; otherwise the old side is markup copied from a call site (named beside each case).
 */
import { createElement, Fragment, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.hoisted(() => {
  // what views.js reads while it loads (it only defines functions, and listens to the window and the page)
  const listen = { addEventListener() {} };
  Object.assign(globalThis, {
    window: globalThis,
    ACADEMY: {},
    ENGINE: {},
    STORE: {},
    M: {
      esc: (s: unknown) =>
        String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!),
    },
    addEventListener: listen.addEventListener,
    document: listen,
  });
});
const { ICONS } = await import('../../src/shell/icons.ts');
const { BACK_IC, CrumbsLine, STAR } = await import('../../src/shell/crumbs.tsx');
await import('../../src/views/views.js');
const UI = await import('../../src/ui/index.ts');

interface OldViews {
  toast(msg: string): void;
  meTabs(on: string): string;
  _h: {
    dotsHtml(marks: string[], i: number): string;
    padHtml(math: boolean, open: boolean, undoEmpty: boolean): string;
    lineHtml(
      sp: { min: number; max: number; step: number; label: number; start?: number | null },
      v: number | null,
      done: boolean,
      ok: boolean,
      narrow: boolean,
    ): string;
    choice(o: {
      id?: string;
      label?: string;
      labelledBy?: string;
      opts: [string, string, string?][];
      cur: string;
      cls?: string;
    }): string;
    setSeg(
      id: string,
      label: string,
      help: string,
      opts: [string, string, string?, string?][],
      cur: string,
      keys?: string,
    ): string;
    setToggle(id: string, label: string, help: string, on: boolean, keys?: string): string;
    explainBtn(label: string, ask: string): string;
    searchBox(o: {
      id: string;
      label: string;
      placeholder?: string;
      labelled?: boolean;
      landmark?: boolean;
      cls?: string;
    }): string;
  };
}
const V = (globalThis as unknown as { VIEWS: OldViews }).VIEWS;

const h = createElement;
const render = (el: ReactNode) => renderToStaticMarkup(h(Fragment, null, el));

/* the two serializers write the same thing differently: attribute order, boolean attributes, an empty <path/> (or
   <line/>, <circle/>, <rect/>),
   quote entities, the case of attribute names (autoComplete: HTML reads both as autocomplete), and the white space
   between two tags (a template's line break, which nothing shows) */
const same = (html: string) =>
  html
    .replace(/>\s+</g, '><')
    .replace(/<(path|line|circle|rect) ([^>]*?)\/>/g, '<$1 $2></$1>')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/<([a-z0-9]+)((?:\s+[a-zA-Z-]+(?:="[^"]*")?)*)\s*\/?>/g, (_, tag: string, attrs: string) => {
      const list = (attrs.match(/[a-zA-Z-]+(?:="[^"]*")?/g) ?? [])
        .map((a) => (a.includes('=') ? a : a + '=""').replace(/^[^=]+/, (n) => n.toLowerCase()))
        .sort();
      return '<' + tag + (list.length ? ' ' + list.join(' ') : '') + '>';
    });
const expectSame = (el: ReactNode, old: string, why?: string) => expect(same(render(el)), why).toBe(same(old));

describe('Icon', () => {
  test('every icon at every size is ICONS.svg', () => {
    for (const name of ICONS.names)
      for (const size of [14, 16, 18, 20, 22]) expectSame(h(UI.Icon, { name, size }), ICONS.svg(name, size), name);
    expectSame(h(UI.Icon, { name: 'home' }), ICONS.svg('home'));
  });
  test("a drawing of its own, as the Tools page's cards draw one", () => {
    // views.js toolIcon, the Ratio table's picture
    const paths = '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 12h18M9 5v14M15 5v14"/>';
    expectSame(
      h(UI.Icon, { drawing: paths, size: 22 }),
      `<svg class="ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths}</svg>`,
    );
  });
  test('an unknown name draws nothing, as ICONS.svg gives nothing', () => {
    for (const name of ['nope', '', 'constructor', '__proto__', 'toString'])
      expect(render(h(UI.Icon, { name }))).toBe('');
  });
  test("the breadcrumbs' line icons and star", () => {
    expectSame(h(UI.Icon, { name: 'back', size: 18 }), BACK_IC);
    const line = render(
      h(CrumbsLine, {
        trail: {
          path: '/x',
          items: [{ href: '#/', text: 'Home' }],
          back: { href: '#/c', title: 'C' },
          tool: true,
          fav: true,
        },
      }),
    );
    const svgs = line.match(/<svg[\s\S]*?<\/svg>/g) ?? [];
    expect(svgs).toHaveLength(4);
    expectSame(h(UI.Icon, { name: 'back', size: 18 }), svgs[0]!);
    expectSame(h(UI.Icon, { name: 'link', size: 18 }), svgs[1]!);
    expectSame(h(UI.Icon, { name: 'full', size: 18 }), svgs[2]!);
    // the star is ICONS' star; the breadcrumbs' copy leaves out stroke-linecap, which a closed outline never shows
    const noCap = (s: string) => same(s).replace(' stroke-linecap="round"', '');
    for (const on of [true, false])
      expect(noCap(render(h(UI.Icon, { name: 'star', size: 18, filled: on })))).toBe(noCap(STAR(on)));
    expect(noCap(render(h(UI.Icon, { name: 'star', size: 18, filled: true })))).toBe(noCap(svgs[3]!));
  });
});

describe('buttons', () => {
  test('Button: each variant and size, as a button and as a link', () => {
    // scratchPad (views.js)
    expectSame(
      h(UI.Button, { size: 'sm', variant: 'ghost', 'data-sc': 'clear' }, 'Clear'),
      '<button type="button" class="btn sm ghost" data-sc="clear">Clear</button>',
    );
    // zoomFigure (views.js)
    expectSame(
      h(UI.Button, { variant: 'primary' }, 'Close'),
      '<button class="btn primary" type="button">Close</button>',
    );
    // meLine (views.js)
    expectSame(
      h(UI.Button, { size: 'sm', id: 'me-sync-now' }, 'Sync now'),
      '<button class="btn sm" type="button" id="me-sync-now">Sync now</button>',
    );
    expectSame(
      h(UI.Button, { size: 'sm', href: '#/profile', id: 'me-switch' }, 'Switch learner'),
      '<a class="btn sm" href="#/profile" id="me-switch">Switch learner</a>',
    );
    // Choose the tabs (tabbar.tsx, as app.js wrote it)
    for (const disabled of [true, false])
      expectSame(
        h(UI.Button, { size: 'sm', variant: 'primary', id: 'tabs-save', disabled }, 'Save'),
        `<button type="button" class="btn sm primary" id="tabs-save"${disabled ? ' disabled' : ''}>Save</button>`,
      );
    // the welcome's links (views.js), an icon before the words
    expectSame(
      h(UI.Button, { href: '#/sprint/x/race', icon: 'timer' }, 'Race the computer'),
      `<a class="btn" href="#/sprint/x/race">${ICONS.svg('timer', 18)} Race the computer</a>`,
    );
    expectSame(
      h(UI.Button, { size: 'sm', href: '#/puzzles/archive', icon: 'calendar' }, 'Past puzzles'),
      `<a class="btn sm" href="#/puzzles/archive">${ICONS.svg('calendar', 18)} Past puzzles</a>`,
    );
    // a link that can't be followed yet (the feature tour)
    expectSame(
      h(UI.Button, { size: 'sm', href: '#/worksheets', id: 'fa-ws', disabled: true }, 'Worksheets'),
      '<a class="btn sm" id="fa-ws" href="#/worksheets" aria-disabled="true">Worksheets</a>',
    );
    // a toggle (the worked example beside a question)
    expectSame(
      h(UI.Button, { size: 'sm', variant: 'ghost', id: 'side-btn', pressed: false, label: 'Worked example' }, 'Ex'),
      '<button type="button" class="btn sm ghost" id="side-btn" aria-pressed="false" aria-label="Worked example">Ex</button>',
    );
    // What should I do now? (Home)
    expectSame(
      h(
        UI.Button,
        { className: 'home-now', id: 'home-now', expanded: false, controls: 'now-pick', icon: 'sparkle' },
        'What should I do now?',
      ),
      `<button type="button" class="btn home-now" id="home-now" aria-expanded="false" aria-controls="now-pick">${ICONS.svg('sparkle', 18)} What should I do now?</button>`,
    );
    expectSame(
      h(UI.Button, { type: 'submit', variant: 'primary' }, 'Sign in'),
      '<button class="btn primary" type="submit">Sign in</button>',
    );
    // CPM books: a link to CPM's site, and a button put away (Change my class lesson, once pressed)
    expectSame(
      h(UI.Button, { size: 'sm', href: 'https://homework.cpm.org/x', external: true }, 'Homework help ↗'),
      '<a class="btn sm" href="https://homework.cpm.org/x" target="_blank" rel="noopener">Homework help ↗</a>',
    );
    expectSame(
      h(UI.Button, { size: 'sm', variant: 'ghost', id: 'cpm-change', hidden: true }, 'Change'),
      '<button class="btn sm ghost" type="button" id="cpm-change" hidden>Change</button>',
    );
  });
  test('Button and explainBtn: the same but for the type, which explainBtn leaves out (a submit inside a form)', () => {
    const old = V._h.explainBtn('Why?', 'Explain <this> "step"');
    expect(old).not.toContain('type=');
    expectSame(
      h(UI.Button, { variant: 'ghost', className: 'tutor-ask', 'data-ask': 'Explain <this> "step"' }, 'Why?'),
      old.replace('<button ', '<button type="button" '),
    );
  });
  test('ButtonRow and ButtonLink', () => {
    // the page that couldn't load (page-flow.ts)
    expectSame(
      h(
        UI.ButtonRow,
        { center: true },
        h(UI.Button, { variant: 'primary', id: 'lazy-again' }, 'Try again'),
        h(UI.Button, { href: '#/' }, 'Home'),
      ),
      '<div class="btn-row" style="justify-content:center"><button type="button" class="btn primary" id="lazy-again">Try again</button><a class="btn" href="#/">Home</a></div>',
    );
    expectSame(h(UI.ButtonRow, null, 'x'), '<div class="btn-row">x</div>');
    // CPM books, the class lesson picker
    expectSame(h(UI.ButtonRow, { flush: true }, 'x'), '<div class="btn-row" style="margin-top:0">x</div>');
    // the skill map, a hint
    expectSame(
      h(UI.ButtonLink, { small: true, id: 'sm-show-folded', expanded: false }, 'Show them'),
      '<button type="button" class="btn-link small" id="sm-show-folded" aria-expanded="false">Show them</button>',
    );
    expectSame(
      h(UI.ButtonLink, { 'data-plain': '2', pressed: true }, 'Show the original'),
      '<button type="button" class="btn-link" data-plain="2" aria-pressed="true">Show the original</button>',
    );
  });
});

describe('cards and chips', () => {
  test('Card: plain, tight and empty, as a div, a section or a link', () => {
    // family.ts, an empty page
    expectSame(
      h(
        UI.Card,
        { variant: 'empty' },
        h('h1', null, 'Not found'),
        h('p', { className: 'muted' }, 'Gone.'),
        h(UI.Button, { variant: 'primary', href: '#/' }, 'Home'),
      ),
      '<div class="card empty"><h1>Not found</h1><p class="muted">Gone.</p><a class="btn primary" href="#/">Home</a></div>',
    );
    // Courses, Study later
    expectSame(
      h(UI.Card, { as: 'section', variant: 'tight', className: 'study-later' }, h('h2', null, 'Study later')),
      '<section class="card tight study-later"><h2>Study later</h2></section>',
    );
    // Settings
    expectSame(
      h(UI.Card, { as: 'section', className: 'set-card', id: 'lock-card' }),
      '<section class="card set-card" id="lock-card"></section>',
    );
    expectSame(h(UI.Card, { labelledBy: 'x-h' }, 'a'), '<div class="card" aria-labelledby="x-h">a</div>');
    // CPM books: the class lesson, in its book's color, and the form to choose it
    expectSame(
      h(UI.Card, { className: 'cpm-now', courseHue: 150 }, 'a'),
      '<div class="card cpm-now" style="--course-h:150;--course:hsl(150 70% 45%);--course-deep:hsl(150 65% 27%)">a</div>',
    );
    expectSame(
      h(UI.Card, { as: 'form', className: 'cpm-pick', id: 'cpm-pick' }, h('h2', null, 'Pick')),
      '<form class="card cpm-pick" id="cpm-pick"><h2>Pick</h2></form>',
    );
    // Help, an article
    expectSame(
      h(UI.Card, { href: '#/help/start', className: 'help-card' }, h('b', null, 'Getting started')),
      '<a class="card help-card" href="#/help/start"><b>Getting started</b></a>',
    );
    // Courses, when nothing matches (hidden until then)
    expectSame(
      h(UI.Card, { variant: 'empty', id: 'course-none', hidden: true }, 'No courses match.'),
      '<div class="card empty" id="course-none" hidden>No courses match.</div>',
    );
    expectSame(h(UI.Card, { id: 'course-none', hidden: false }, 'a'), '<div class="card" id="course-none">a</div>');
  });
  test('Chip: each tone and level', () => {
    expectSame(h(UI.Chip, null, '3 skills'), '<span class="chip">3 skills</span>');
    expectSame(
      h(UI.Chip, { tone: 'up', title: 'You know this word' }, 'Known'),
      '<span class="chip up" title="You know this word">Known</span>',
    );
    expectSame(h(UI.Chip, { tone: 'down' }, 'Down'), '<span class="chip down">Down</span>');
    for (const level of [1, 2, 3, 4] as const)
      expectSame(h(UI.Chip, { level }, 'L'), `<span class="chip lv-${level}">L</span>`);
  });
  test('Level is lvl: each level, and big', () => {
    const names = ['Not started', 'Attempted', 'Familiar', 'Proficient', 'Mastered'];
    names.forEach((name, level) =>
      expectSame(
        h(UI.Level, { level }),
        `<span class="lvl lvl-${level}" role="img" aria-label="${name}" title="${name}"></span>`,
      ),
    );
    expectSame(
      h(UI.Level, { level: 4, big: true }),
      '<span class="lvl lvl-4 big" role="img" aria-label="Mastered" title="Mastered"></span>',
    );
  });
  test('ChipButton: a link, a filter, a toggle with an icon', () => {
    // Key words (a lesson's summary)
    expectSame(
      h(UI.ChipButton, { href: '#/words/slope' }, 'slope'),
      '<a class="chip-btn" href="#/words/slope">slope</a>',
    );
    // the subject filter on Courses
    for (const on of [true, false])
      expectSame(
        h(UI.ChipButton, { 'data-subject': 'geo', pressed: on }, 'Geometry'),
        `<button type="button" class="chip-btn${on ? ' on' : ''}" data-subject="geo" aria-pressed="${on}">Geometry</button>`,
      );
    // Study later on a skill
    for (const later of [true, false])
      expectSame(
        h(
          UI.ChipButton,
          { id: 'later', pressed: later, icon: 'bookmark' },
          later ? 'Saved to study later' : 'Study later',
        ),
        `<button type="button" class="chip-btn${later ? ' on' : ''}" id="later" aria-pressed="${later}">${ICONS.svg('bookmark', 16)}<span>${later ? 'Saved to study later' : 'Study later'}</span></button>`,
      );
    expectSame(
      h(UI.ChipButton, { id: 'bl-next', disabled: true }, 'Next'),
      '<button type="button" class="chip-btn" id="bl-next" disabled>Next</button>',
    );
  });
});

describe('Field', () => {
  /** the old markup has no ids on the help and no aria-describedby: what Field adds */
  const unwired = (html: string) => html.replace(/ aria-describedby="[^"]*"/g, '').replace(/ id="[^"]*-help"/g, '');
  test('an input with help, an optional one, a select', () => {
    // signing up (account.ts)
    const user = render(
      h(UI.Field, {
        id: 'ac-user',
        label: 'Username',
        help: 'Not your full name. Nobody else sees it.',
        name: 'username',
        autoComplete: 'username',
        autoCapitalize: 'off',
        spellCheck: false,
        maxLength: 20,
        placeholder: '3–20 letters, numbers, - or _',
      }),
    );
    expect(same(unwired(user))).toBe(
      same(
        '<div class="field"><label for="ac-user">Username</label><input id="ac-user" name="username" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="20" placeholder="3–20 letters, numbers, - or _"><div class="help">Not your full name. Nobody else sees it.</div></div>',
      ),
    );
    expect(user).toContain('aria-describedby="ac-user-help"');
    expect(user).toContain('<div class="help" id="ac-user-help">');
    const email = render(
      h(UI.Field, {
        id: 'ac-email',
        label: 'Email',
        optional: true,
        type: 'email',
        autoComplete: 'email',
        placeholder: 'A parent’s email is fine',
        help: 'Help.',
      }),
    );
    expect(same(unwired(email))).toBe(
      same(
        '<div class="field"><label for="ac-email">Email <span class="muted">(optional)</span></label><input id="ac-email" type="email" autocomplete="email" placeholder="A parent’s email is fine"><div class="help">Help.</div></div>',
      ),
    );
    // Profile (account.ts)
    const grade = render(
      h(
        UI.Field,
        { id: 'pf-grade', kind: 'select', label: 'Grade', help: 'Shown on your profile.', defaultValue: '3' },
        h('option', { value: '2' }, 'Grade 2'),
        h('option', { value: '3' }, 'Grade 3'),
      ),
    );
    expect(same(unwired(grade))).toBe(
      same(
        '<div class="field"><label for="pf-grade">Grade</label><select id="pf-grade"><option value="2">Grade 2</option><option value="3" selected>Grade 3</option></select><div class="help">Shown on your profile.</div></div>',
      ),
    );
    expectSame(
      h(UI.Field, { id: 'n', label: 'Name', type: 'text' }),
      '<div class="field"><label for="n">Name</label><input type="text" id="n"></div>',
    );
  });
  test('wrapped: the label holds the control', () => {
    // CPM books, the class lesson picker
    expectSame(
      h(
        UI.Field,
        { id: 'cpm-pick-book', kind: 'select', label: 'Book', wrapped: true, defaultValue: 'cc2' },
        h('option', { value: 'cc1' }, 'CC1'),
        h('option', { value: 'cc2' }, 'CC2'),
      ),
      '<label class="field"><span class="label">Book</span><select id="cpm-pick-book"><option value="cc1">CC1</option><option value="cc2" selected>CC2</option></select></label>',
    );
  });
  test('a textarea, and an error tied to the control', () => {
    const html = render(
      h(UI.Field, {
        id: 'reqs',
        kind: 'textarea',
        label: 'Requirements',
        rows: 9,
        help: 'One per line.',
        error: 'Add one.',
      }),
    );
    expect(html).toContain('<textarea rows="9" id="reqs" aria-describedby="reqs-help reqs-error" aria-invalid="true">');
    expect(html).toContain('<p class="ac-msg" id="reqs-error" role="alert">Add one.</p>');
    expect(render(h(UI.Field, { id: 'q', label: 'Q', error: 'Wrong' }))).toContain(
      '<input id="q" aria-describedby="q-error" aria-invalid="true"/>',
    );
  });
  test('words are escaped', () => {
    expect(render(h(UI.Field, { id: 'x', label: '<b>x</b>', help: 'a & b' }))).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
});

describe('SearchBox', () => {
  test('SearchBox is searchBox: labelled or not, a landmark, a class of its own', () => {
    // Courses
    expectSame(
      h(UI.SearchBox, { id: 'course-find', label: 'Find a course', placeholder: 'Find a course: “7th”…' }),
      V._h.searchBox({ id: 'course-find', label: 'Find a course', placeholder: 'Find a course: “7th”…' }),
    );
    // Practice and play, with its own label; Settings, the page's search
    expectSame(
      h(UI.SearchBox, { id: 'ul-q', label: 'Find any skill', labelled: false }),
      V._h.searchBox({ id: 'ul-q', label: 'Find any skill', labelled: false }),
    );
    expectSame(
      h(UI.SearchBox, { id: 'set-find', label: 'Search settings', landmark: true, className: 'set-find' }),
      V._h.searchBox({ id: 'set-find', label: 'Search settings', landmark: true, cls: 'set-find' }),
    );
  });
});

describe('settings rows', () => {
  test('Switch is setToggle', () => {
    for (const help of ['', 'Hints stay open.'])
      for (const on of [true, false])
        for (const keys of [undefined, 'calm quiet'])
          expectSame(
            h(UI.Switch, { id: 'relaxed', label: 'Relaxed mode', help, checked: on, keys }),
            V._h.setToggle('relaxed', 'Relaxed mode', help, on, keys),
            JSON.stringify({ help, on, keys }),
          );
    // a switch with a handler is controlled, and draws the same
    expectSame(
      h(UI.Switch, { id: 's', label: 'S', checked: true, onChange: () => {} }),
      V._h.setToggle('s', 'S', '', true),
    );
  });
  const OPTS: [string, string, string?, string?][] = [
    ['light', 'Light'],
    ['dark', 'Dark'],
    ['es', 'Español', 'es'],
    ['big', 'A+', undefined, 'Larger text'],
  ];
  const opts = OPTS.map(([value, label, lang, ariaLabel]) => ({ value, label, lang, ariaLabel }));
  test('Segmented is choice', () => {
    for (const cur of ['light', 'dark', 'es', 'none']) {
      expectSame(
        h(UI.Segmented, { label: 'Theme', options: opts, value: cur }),
        V._h.choice({
          label: 'Theme',
          opts: OPTS.map(([v, l, lang, aria]) => [
            v,
            l,
            `${lang ? ` lang="${lang}"` : ''}${aria ? ` aria-label="${aria}"` : ''}`,
          ]),
          cur,
        }),
        cur,
      );
      expectSame(
        h(UI.Segmented, {
          id: 'ul-len',
          labelledBy: 'ul-len-h',
          className: 'seg-sm',
          options: opts.slice(0, 2),
          value: cur,
        }),
        V._h.choice({
          id: 'ul-len',
          labelledBy: 'ul-len-h',
          cls: 'seg-sm',
          opts: OPTS.slice(0, 2).map(([v, l]) => [v, l]),
          cur,
        }),
      );
    }
  });
  test('SegmentedRow is setSeg', () => {
    for (const help of ['', 'Follows this device.'])
      for (const keys of [undefined, 'dark light'])
        for (const cur of ['light', 'big'])
          expectSame(
            h(UI.SegmentedRow, { id: 'theme', label: 'Theme', help, keys, options: opts, value: cur }),
            V._h.setSeg('theme', 'Theme', help, OPTS, cur, keys),
            JSON.stringify({ help, keys, cur }),
          );
  });
});

describe('Tabs', () => {
  test('Tabs is meTabs', () => {
    const tabs = [
      { href: '#/profile', label: 'Profile' },
      { href: '#/settings', label: 'Settings' },
    ];
    for (const on of ['profile', 'settings', 'none'])
      expectSame(
        h(UI.Tabs, { label: 'Your profile and settings', tabs, current: '#/' + on, className: 'me-tabs' }),
        V.meTabs(on),
        on,
      );
  });
  test('Tabs as a tablist: the school levels on Courses', () => {
    const tabs = [
      { href: '#/courses', label: 'All' },
      { href: '#/courses/Middle%20school', label: 'Middle school' },
    ];
    expectSame(
      h(UI.Tabs, { role: 'tablist', label: 'Show', tabs, current: '#/courses/Middle%20school' }),
      '<div class="tabs" role="tablist" aria-label="Show"><a role="tab" class="tab" aria-selected="false" href="#/courses">All</a><a role="tab" class="tab on" aria-selected="true" href="#/courses/Middle%20school">Middle school</a></div>',
    );
  });
});

describe('Sheet and Dialog', () => {
  test('Sheet: the backdrop and the panel, as tabbar.tsx makes them', () => {
    for (const open of [false, true])
      expectSame(
        h(UI.Sheet, { open, onClose() {}, id: 'more-sheet', label: 'More pages' }, h('div', { className: 'more-a' })),
        `<div class="more-backdrop"${open ? '' : ' hidden'}></div><nav class="more-sheet" id="more-sheet"${open ? '' : ' hidden'} aria-label="More pages"><div class="more-a"></div></nav>`,
      );
  });
  test('Dialog: the panel with a heading and Close (the keyboard shortcuts), and the wide one (a picture)', () => {
    // app.js; the heading's id is the dialog's id and -h (keys-dialog-h, where app.js wrote keys-h), and its close
    // button had id="keys-x" for app.js's own listener
    expectSame(
      h(
        UI.Dialog,
        { open: false, onClose() {}, id: 'keys-dialog', title: 'Keyboard shortcuts' },
        h('div', { className: 'keys-groups' }),
      ),
      `<dialog id="keys-dialog" class="keys-dialog" aria-labelledby="keys-dialog-h"><div class="row between"><h2 id="keys-dialog-h" style="margin:0">Keyboard shortcuts</h2><button type="button" class="iconbtn sm" aria-label="Close">${ICONS.svg('close', 18)}</button></div><div class="keys-groups"></div></dialog>`,
    );
    // views.js zoomFigure
    expectSame(
      h(
        UI.Dialog,
        { open: false, onClose() {}, wide: true, label: 'The picture, larger' },
        h('div', { className: 'zoom-body' }),
        h(UI.ButtonRow, { center: true }, h(UI.Button, { variant: 'primary' }, 'Close')),
      ),
      '<dialog class="zoom-dlg" aria-label="The picture, larger"><div class="zoom-body"></div><div class="btn-row" style="justify-content:center"><button class="btn primary" type="button">Close</button></div></dialog>',
    );
    // without an id, the heading still names it
    const html = render(h(UI.Dialog, { open: false, onClose() {}, title: 'T' }, null));
    const id = /aria-labelledby="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`<h2 id="${id}"`);
  });
});

describe('toast', () => {
  /** just enough of a page for a toast: the body's children */
  function fakePage() {
    const kids: { className: string; textContent: string; remove(): void }[] = [];
    return {
      kids,
      document: {
        createElement: () => {
          const el = {
            className: '',
            textContent: '',
            remove: () => {
              const i = kids.indexOf(el);
              if (i >= 0) kids.splice(i, 1);
            },
          };
          return el;
        },
        querySelectorAll: (sel: string) => (sel === '.toast' ? kids.filter((k) => k.className === 'toast') : []),
        body: { appendChild: (el: (typeof kids)[number]) => kids.push(el) },
      },
    };
  }
  test('toast() adds the element VIEWS.toast adds, replaces the last one, and goes after the same time', () => {
    vi.useFakeTimers();
    const was = globalThis.document;
    try {
      const runs = [V.toast, UI.toast].map((fn) => {
        const page = fakePage();
        Object.assign(globalThis, { document: page.document });
        fn('Saved');
        fn('Saved again');
        const shown = page.kids.map((k) => ({ cls: k.className, text: k.textContent }));
        vi.advanceTimersByTime(UI.TOAST_MS - 1);
        const before = page.kids.length;
        vi.advanceTimersByTime(1);
        return { shown, before, after: page.kids.length };
      });
      expect(runs[0]).toEqual({ shown: [{ cls: 'toast', text: 'Saved again' }], before: 1, after: 0 });
      expect(runs[1]).toEqual(runs[0]);
    } finally {
      Object.assign(globalThis, { document: was });
      vi.useRealTimers();
    }
  });
  test('Toast draws the same element', () => {
    expectSame(h(UI.Toast, null, 'Saved'), '<div class="toast">Saved</div>');
  });
});

describe('the practice player', () => {
  test('QuestionDots is dotsHtml: a new set, part way, and at the end', () => {
    const sets: [UI.DotMark[], number][] = [
      [['', '', '', '', ''], 0],
      [['right', 'hinted', 'wrong', '', '', '', ''], 3],
      [['right', 'right', 'right', 'right', 'right'], 4],
      [['wrong', 'hinted', '', ''], 2],
    ];
    for (const [marks, current] of sets)
      expectSame(h(UI.QuestionDots, { marks, current }), V._h.dotsHtml([...marks], current), marks.join());
  });
  test('Keypad is padHtml: open or hidden, with powers and roots, with or without something to undo', () => {
    for (const math of [false, true])
      for (const open of [false, true])
        for (const undoEmpty of [false, true])
          expectSame(h(UI.Keypad, { math, open, undoEmpty }), V._h.padHtml(math, open, undoEmpty), `${math} ${open}`);
  });
  test('NumberLine is lineHtml: no answer yet, a jump from the start, answered right and wrong, on a phone', () => {
    const spec = { min: -30, max: 20, step: 1, label: 10, start: -5 };
    const cases: [number | null, boolean, boolean, boolean][] = [
      [null, false, false, false],
      [7, false, false, false],
      [-5, false, false, false],
      [11, true, true, false],
      [-12, true, false, false],
      [3, false, false, true],
    ];
    for (const [value, done, ok, narrow] of cases)
      expectSame(
        h(UI.NumberLine, { spec, value, done, ok, narrow }),
        V._h.lineHtml(spec, value, done, ok, narrow),
        `${value} ${done} ${narrow}`,
      );
    const fromMin = { min: 0, max: 1, step: 0.125, label: 0.25 };
    expectSame(h(UI.NumberLine, { spec: fromMin, value: 0.375 }), V._h.lineHtml(fromMin, 0.375, false, false, false));
  });
});
