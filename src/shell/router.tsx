/*
 * The React root: react-router's HashRouter decides which page an address opens. Most pages still draw into
 * <main id="main"> as they always have: their route's element (LegacyScreen) runs the view there. A page rewritten
 * in React (src/screens/) is drawn straight into <main> through a portal (ReactScreen), with no element of its own
 * around it, so its markup and app.css's `main > …` rules stay as they were. Either way the bookkeeping of
 * page-flow.ts runs before the browser paints. The root itself is an element kept off the page.
 */
import { createContext, Fragment, type ReactNode, useContext, useLayoutEffect, useReducer, useRef } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { HashRouter, useRoutes } from 'react-router';
import { CoursesScreen } from '../screens/courses.tsx';
import { CpmBookScreen } from '../screens/cpm-book.tsx';
import { CpmHomeScreen } from '../screens/cpm-home.tsx';
import { CpmLessonScreen } from '../screens/cpm-lesson.tsx';
import { HelpScreen } from '../screens/help.tsx';
import { HomeScreen } from '../screens/home.tsx';
import { PracticeScreen } from '../screens/practice.tsx';
import { SitemapScreen } from '../screens/sitemap.tsx';
import { ToolsScreen } from '../screens/tools.tsx';
import { UpdatesScreen } from '../screens/updates.tsx';
import {
  connect,
  currentPath,
  drawCount,
  type FrameHooks,
  lastCourses,
  onRedraw,
  openingPath,
  pagePath,
  ROUTES,
  render,
  showPage,
} from './page-flow.ts';
import {
  dec,
  type LegacyRoute,
  type RouteMatch,
  routeObjects,
  routerPath,
  type ScreenName,
  settle,
} from './route-table.ts';

/** each React page, given its route's match (a page that keeps state across addresses is keyed by its address,
    so each one draws it afresh) */
const SCREENS: Record<ScreenName, (m: RouteMatch) => ReactNode> = {
  home: () => <HomeScreen />,
  courses: (m) => (
    <CoursesScreen key={m[0]} filter={m[1] === undefined ? undefined : dec(m[1])} remembered={lastCourses} />
  ),
  help: (m) => <HelpScreen id={m[1]} />,
  updates: () => <UpdatesScreen />,
  sitemap: () => <SitemapScreen />,
  tools: () => <ToolsScreen />,
  cpmHome: () => <CpmHomeScreen />,
  cpmBook: (m) => <CpmBookScreen id={m[1]!} />,
  cpmLesson: (m) => <CpmLessonScreen bookId={m[1]!} lessonId={dec(m[2]!)} />,
  practice: (m) => <PracticeScreen skillId={dec(m[1]!)} />,
};

interface Page {
  /** the address as it is */
  raw: string;
  /** the address the page opens on (a tabbed page's remembered tab) */
  path: string;
  /** counts APP.render()'s redraws */
  version: number;
}
const PageContext = createContext<Page>({ raw: '/', path: '/', version: 0 });

let main: HTMLElement;

function LegacyScreen({ route }: { route: LegacyRoute | null }) {
  const { raw, path, version } = useContext(PageContext);
  useLayoutEffect(() => {
    showPage(main, raw, path, settle(ROUTES, OBJECTS, route, path));
  }, [route, raw, path, version]);
  return null;
}

/* The portal adds the screen to <main> while the page before it is still there, so the frame's leaving check
   (page-flow's leaving hook: a practice set left halfway) still sees it; that page's nodes go as the screen is
   shown. Drawing again (APP.render) draws the screen afresh (a new key), as innerHTML did, so the language switch
   translates its words as they are added. */
function ReactScreen({ route }: { route: LegacyRoute }) {
  const { raw, path, version } = useContext(PageContext);
  const before = useRef<ChildNode[] | null>(null);
  before.current ??= [...main.childNodes];
  // the route's expression may refuse the address and hand it to another route, an old page or none
  const picked = settle(ROUTES, OBJECTS, route, path),
    name = picked?.route.screen;
  useLayoutEffect(() => {
    const now = settle(ROUTES, OBJECTS, route, path);
    const stale = before.current ?? [];
    before.current = [];
    const clear = () => {
      for (const n of stale) if (n.parentNode === main) n.remove();
    };
    showPage(main, raw, path, now?.route.screen ? { ...now, route: { ...now.route, draw: clear } } : now);
  }, [route, raw, path, version]);
  return picked && name ? createPortal(<Fragment key={version}>{SCREENS[name](picked.m)}</Fragment>, main) : null;
}

/* A screen still being finished (its route keeps the old page, route.old) draws that old page, unless its name is
   switched on in localStorage procademy.preview.v1 (a JSON list, read once at start), to preview it or run the tests
   against it while it is finished. */
const PREVIEW = 'procademy.preview.v1';
function previewing(name: ScreenName): boolean {
  try {
    const on: unknown = JSON.parse(localStorage.getItem(PREVIEW) || '[]');
    return Array.isArray(on) && on.includes(name);
  } catch {
    return false;
  }
}
/** does React draw this route's page now? */
const reactDraws = (route: LegacyRoute): route is LegacyRoute & { screen: ScreenName } =>
  !!route.screen && (!route.old || previewing(route.screen));

const OBJECTS = routeObjects(ROUTES, (route) =>
  route && reactDraws(route) ? <ReactScreen route={route} /> : <LegacyScreen route={route} />,
);

function Pages() {
  const [version, again] = useReducer((n: number) => n + 1, 0);
  useLayoutEffect(() => onRedraw(again), []);
  const raw = currentPath();
  const path = openingPath(raw);
  const element = useRoutes(OBJECTS, { pathname: routerPath(path) });
  return <PageContext value={{ raw, path, version }}>{element}</PageContext>;
}

/* react-router's hash history hears the address change from popstate, which comes before hashchange. The pages
   draw on hashchange, in the order of its listeners: a page's own capture listener sees it before it goes
   (Unlimited keeps the questions answered), the listeners of the parts loaded before the frame stop what they run,
   and the frame's menus follow the new page. So the history gets this window, whose popstate is the hashchange
   listener shell.ts adds where app.js used to draw the page (hearAddress). */
let heard: (() => void) | null = null;
const historyWindow = new Proxy(window, {
  get(target, key) {
    if (key === 'addEventListener' || key === 'removeEventListener')
      return (type: string, fn: () => void) => {
        if (type !== 'popstate') throw new Error('the router listens for popstate only');
        heard = key === 'addEventListener' ? fn : null;
      };
    const v: unknown = Reflect.get(target, key);
    return typeof v === 'function' ? v.bind(target) : v;
  },
});
/** a hashchange listener: the page for the new address draws when it runs */
export const hearAddress = (ev?: HashChangeEvent) => {
  // the address has moved on again since this change (both were made before either was heard): the later change
  // draws the page
  if (ev?.newURL && ev.newURL !== location.href) return;
  const before = drawCount();
  heard?.();
  // it went away and came straight back (Try one question, then Home at once): react-router reads the page it already
  // shows and draws nothing, so the page is drawn again here, with what changed meanwhile, as app.js drew a page on
  // every hashchange
  if (drawCount() === before && currentPath() === pagePath()) render();
};

/** start routing: the first page draws a moment later, then one each time the address changes (hearAddress) */
export function startRouter(frame: FrameHooks) {
  main = document.getElementById('main')!;
  connect(frame);
  // no transitions: a page draws as soon as its address is heard, before the next hashchange listener runs
  createRoot(document.createElement('div')).render(
    <HashRouter window={historyWindow} useTransitions={false}>
      <Pages />
    </HashRouter>,
  );
}
