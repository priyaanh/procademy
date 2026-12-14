// Get the app: Home offers an Install button only where the browser offers one, from the third visit after practice
// on two different days, and only once; Settings always has it, or says how (the taps for Safari).
import { fireEvent, waitFor, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, main, page, user } from '../helpers/index.ts';

const S = STORE;
const INSTALL_KEY = 'procademy.install.v1',
  VISITS_KEY = 'procademy.visits.v1';

/** Home drawn afresh (Settings first, as the old suite did) */
const home = async () => {
  await go('#/settings');
  return go('#/');
};
/** Home's offer, a section named by its heading */
const homeOffer = () => page().queryByRole('region', { name: 'Get the Procademy app' });
/** Settings' slot for it (inside a section that starts closed, so its controls are found hidden) */
const settingsSlot = () => main().querySelector<HTMLElement>('[data-install="settings"]')!;

/** the browser's install prompt, as Chrome hands it over */
let prompted = 0;
const fakePrompt = () => ({
  prompt() {
    prompted++;
  },
  userChoice: Promise.resolve({ outcome: 'accepted' as const }),
});
type Prompt = Parameters<typeof INSTALL._setPrompt>[0];

beforeAll(() => {
  localStorage.removeItem(INSTALL_KEY);
  S.reset();
  S.setProfile({ grade: 7, welcomed: true, seenNews: 'n12' });
});
afterAll(() => {
  INSTALL._setPrompt(null);
  localStorage.removeItem(INSTALL_KEY);
});

describe('Home offers it only when it is worth it', () => {
  let visits0: string | null = null;
  afterAll(() => {
    if (visits0 == null) localStorage.removeItem(VISITS_KEY);
    else localStorage.setItem(VISITS_KEY, visits0);
  });

  test('app: Home doesn’t offer it before the browser can install', async () => {
    await home();
    expect(homeOffer()).not.toBeInTheDocument();
  });

  test('app: … or before a learner has practiced on two different days', async () => {
    INSTALL._setPrompt(fakePrompt() as unknown as Prompt);
    await home();
    expect(homeOffer()).not.toBeInTheDocument();
  });

  test('app: … or before the third visit', async () => {
    S.get().days[S.dayShift(S.today(), -1)] = { q: 5, right: 4, pts: 0 };
    S.get().days[S.today()] = { q: 3, right: 3, pts: 0 };
    visits0 = localStorage.getItem(VISITS_KEY);
    localStorage.setItem(VISITS_KEY, JSON.stringify({ n: 2, at: Date.now() }));
    await home();
    expect(homeOffer()).not.toBeInTheDocument();
  });

  test('app: the third visit waits for the browser’s install event', async () => {
    localStorage.setItem(VISITS_KEY, JSON.stringify({ n: 3, at: Date.now() }));
    INSTALL._setPrompt(null);
    await home();
    expect(homeOffer()).not.toBeInTheDocument();
  });

  test('app: Home shows its Install button when the browser says it can install', async () => {
    fireEvent(window, Object.assign(new Event('beforeinstallprompt', { cancelable: true }), fakePrompt()));
    const offer = await waitFor(() => homeOffer()!);
    expect(within(offer).getByRole('button', { name: 'Install' })).toBeInTheDocument();
    expect(offer).toHaveTextContent(/Get the Procademy app/);
  });

  test('app: Not now puts it away', async () => {
    await user.click(within(homeOffer()!).getByRole('button', { name: 'Not now' }));
    expect(homeOffer()).not.toBeInTheDocument();
  });

  test('app: Home offers it once: not again after Not now, however long ago', async () => {
    localStorage.setItem(INSTALL_KEY, JSON.stringify({ later: Date.now() - 30 * 864e5 }));
    await home();
    expect(homeOffer()).not.toBeInTheDocument();
  });
});

describe('Settings', () => {
  beforeAll(() => localStorage.removeItem(INSTALL_KEY));

  test('app: Settings always has it', async () => {
    await go('#/settings');
    expect(within(settingsSlot()).getByRole('button', { name: 'Install', hidden: true })).toBeInTheDocument();
  });

  test('app: Install opens the browser’s own prompt, and once accepted says it’s installed', async () => {
    await user.click(within(settingsSlot()).getByRole('button', { name: 'Install', hidden: true }));
    await waitFor(() => expect(settingsSlot()).toHaveTextContent(/installed on this device/));
    expect(prompted).toBe(1);
    expect(INSTALL.installed()).toBe(true);
  });

  test('app: where the browser can’t install, Settings says how', async () => {
    localStorage.removeItem(INSTALL_KEY);
    INSTALL._setPrompt(null);
    await go('#/settings');
    expect(settingsSlot().querySelector('[data-install-act]')).not.toBeInTheDocument();
    expect(settingsSlot()).toHaveTextContent(/Add to Home Screen/);
  });
});
