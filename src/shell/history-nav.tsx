/* Back and Forward in the side menu, as a browser's own: they step through the pages opened in this tab, and each is
   dimmed when there is nowhere to go. Most useful in the installed app, which has no browser buttons. They never
   leave Procademy: the Navigation API only counts this site's own pages. */
import { useEffect, useState } from 'react';
import { Icon } from '../ui/icon.tsx';

/** the part of the browser's Navigation API used here (window.navigation) */
export interface HistoryNavigation {
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
  back(): unknown;
  forward(): unknown;
  addEventListener(type: 'currententrychange', fn: () => void): void;
  removeEventListener(type: 'currententrychange', fn: () => void): void;
}

const browserNavigation = (): HistoryNavigation | undefined =>
  typeof window === 'undefined' ? undefined : (window as unknown as { navigation?: HistoryNavigation }).navigation;

/** [can go back, can go forward]; without the Navigation API both stay on and the browser decides */
function useSteps(nav: HistoryNavigation | undefined): [boolean, boolean] {
  const read = (): [boolean, boolean] => (nav ? [nav.canGoBack, nav.canGoForward] : [true, true]);
  const [steps, setSteps] = useState(read);
  useEffect(() => {
    if (!nav) return;
    const update = () => setSteps([nav.canGoBack, nav.canGoForward]);
    update();
    nav.addEventListener('currententrychange', update);
    return () => nav.removeEventListener('currententrychange', update);
  }, [nav]);
  return steps;
}

export function HistoryNav({ nav = browserNavigation() }: { nav?: HistoryNavigation }) {
  const [canBack, canForward] = useSteps(nav);
  return (
    // biome-ignore lint/a11y/useSemanticElements: a group of two buttons, not a form's fieldset
    <div className="side-history" role="group" aria-label="Page history">
      <button
        type="button"
        className="iconbtn side-back"
        aria-label="Back"
        title="Back to the last page"
        disabled={!canBack}
        onClick={() => (nav ? nav.back() : history.back())}
      >
        <Icon name="chevronLeft" size={20} />
      </button>
      <button
        type="button"
        className="iconbtn side-forward"
        aria-label="Forward"
        title="Forward to the next page"
        disabled={!canForward}
        onClick={() => (nav ? nav.forward() : history.forward())}
      >
        <Icon name="chevronRight" size={20} />
      </button>
    </div>
  );
}
