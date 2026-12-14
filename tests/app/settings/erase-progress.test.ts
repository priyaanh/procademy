// Erase all progress, on Settings: not signed in, it only asks to be sure; Cancel keeps everything; a PIN left over
// from an older version is dropped when a copy is loaded.
import { fireEvent, waitFor, within } from '@testing-library/react';
import { beforeAll, describe, expect, test } from 'vitest';
import { go, page, user } from '../helpers/index.ts';

const S = STORE;
/** Settings' Start over card */
const startOver = () => within(document.getElementById('lock-card')!);
/** the form that opens under the card to confirm */
const confirmForm = () => document.getElementById('lock-form');

beforeAll(() => {
  S.reset();
  S.setProfile({ welcomed: true });
  S.setSkill('math7.circles', { level: 2, tries: 7, right: 5, sets: 1, last: Date.now() });
});

describe('erase all progress, not signed in', () => {
  test('erase: Settings has an Erase all progress button', async () => {
    await go('#/settings');
    expect(startOver().getByRole('button', { name: 'Erase all progress' })).toBeInTheDocument();
    expect(ACCOUNT.lock.locked()).toBe(false);
  });

  test('erase: not signed in, it just asks to be sure', async () => {
    await user.click(startOver().getByRole('button', { name: 'Erase all progress' }));
    expect(document.getElementById('lock-panel')).toHaveTextContent('Erase all progress?');
    expect(page().queryByLabelText('Your account password')).not.toBeInTheDocument();
  });

  test('erase: Cancel erases nothing', async () => {
    await user.click(within(confirmForm()!).getByRole('button', { name: 'Cancel' }));
    expect(S.skill('math7.circles').level).toBe(2);
    expect(confirmForm()).not.toBeInTheDocument();
  });

  test('erase: confirming erases all progress', async () => {
    await user.click(startOver().getByRole('button', { name: 'Erase all progress' }));
    fireEvent.submit(confirmForm()!);
    await waitFor(() => expect(S.skill('math7.circles').level).toBe(0));
  });

  test('erase: a PIN left from before is dropped', () => {
    const loaded = S.importJSON(
      JSON.stringify({ app: 'procademy', data: { skills: {}, profile: { pin: { salt: 'a', hash: 'b' } } } }),
    );
    expect(loaded).toBeTruthy();
    expect(S.get().profile).not.toHaveProperty('pin');
    S.reset();
  });
});
