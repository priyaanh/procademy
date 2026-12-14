// The Profile page: a favorite subject shown under the name, and an avatar builder whose choice shows in the header.
import { within } from '@testing-library/react';
import { beforeAll, expect, test } from 'vitest';
import { go, page, user } from '../helpers/index.ts';

const S = STORE;
const avatarChoice = (group: string, name: string) =>
  within(page().getByRole('radiogroup', { name: group })).getByRole('radio', { name });

beforeAll(async () => {
  S.reset();
  S.setProfile({ welcomed: true, name: 'Ria' });
  await go('#/x-set');
  await go('#/profile');
  await user.selectOptions(page().getByRole('combobox', { name: 'Favorite subject' }), 'science');
  await user.click(avatarChoice('Shape', 'Hexagon'));
  await user.click(avatarChoice('Inside', 'Star'));
});

test('profile: a favorite subject, shown under the name', () => {
  expect(S.get().profile.favSubject).toBe('science');
  expect(document.querySelector('#main .profile-fav')).toHaveTextContent(/Science/);
});

test('avatar builder: a shape and a symbol, shown in the header too', () => {
  expect(S.get().profile.avatar?.shape).toBe('hex');
  expect(S.get().profile.avatar?.face).toBe('star');
  expect(document.querySelector('#avatar-btn .avatar[data-shape="hex"] svg')).toBeInTheDocument();
  expect(avatarChoice('Inside', 'Star')).toHaveAttribute('aria-checked', 'true');
});
