/*
 * The React root: react-router's HashRouter decides which page an address opens. The pages themselves still draw
 * into <main id="main"> as they always have; each route's element (LegacyScreen) runs its view there, with the
 * bookkeeping of page-flow.ts, before the browser paints. React owns nothing on screen yet: its root is an element
 * kept off the page.
 */
import { createContext, useContext, useLayoutEffect, useReducer } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, useRoutes } from 'react-router';
import { connect, currentPath, type FrameHooks, onRedraw, openingPath, ROUTES, showPage } from './page-flow.ts';
import { type LegacyRoute, routeObjects, routerPath, settle } from './route-table.ts';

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

const OBJECTS = routeObjects(ROUTES, (route) => <LegacyScreen route={route} />);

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
export const hearAddress = () => heard?.();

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
