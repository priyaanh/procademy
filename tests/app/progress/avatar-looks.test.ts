// Avatar looks earned with points and practice, and a banner earned by mastery.
import { within } from '@testing-library/react';
import { beforeAll, expect, test } from 'vitest';
import { go, main, page, text, user } from '../helpers/index.ts';

const S = STORE;
/** a look in one of the profile's rows (the section starts folded, so the options are found as a click reaches them) */
const look = (row: string, name: RegExp) =>
  within(page().getByRole('radiogroup', { name: row, hidden: true })).getByRole('radio', { name, hidden: true });

beforeAll(() => {
  S.reset();
  S.setProfile({ welcomed: true, seenNews: 'n12', name: 'Pia', grade: 7, enrolled: ['math-7'] });
  S.get().points = 700;
  S.setSkill('math7.add-negatives', { level: 4, tries: 5, right: 5 });
});

test('avatar looks: one not yet earned says what earns it', async () => {
  await go('#/profile');
  await user.click(look('Frame', /Double ring/));
  expect((S.get().profile.avatar || {}).frame).toBeFalsy();
  expect(text(document.querySelector('.toast'))).toMatch(/1,200 points to unlock/);
});

test('avatar looks: a frame and a blue shade earned with points, and a banner earned by mastery', async () => {
  await user.click(look('Frame', /^\W*Ring/));
  await user.click(look('Blue shades', /Sky/));
  await user.click(look('Profile banner', /Dots/));
  expect(S.get().profile.avatar!.frame).toBe('ring');
  expect(S.get().profile.avatar!.shade).toBe('sky');
  const avatarBtn = document.getElementById('avatar-btn')!;
  expect(avatarBtn.querySelector('.avatar.av-f-ring.av-sh-sky')).toBeInTheDocument();
  expect(avatarBtn.textContent!.trim()).toBe('P');
  expect(main().querySelector('.profile-head.bn-dots')).toBeInTheDocument();
  expect(main().querySelector('details.lk')).toHaveAttribute('open');
});
