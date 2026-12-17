// Unlimited mode: opening the tutor starts a helper on this device in the background; the cloud answers while a
// service is free, and this device answers at once whenever the cloud is busy; settings show it and switch it off.
import { within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { go, text, tick, user } from '../helpers/index.ts';
import {
  askAndWait,
  type DeviceAsk,
  deviceModel,
  free,
  freeServicesOnly,
  lastSaid,
  localOff,
  net,
  panel,
  restoreNetwork,
  until,
  useStandIn,
} from '../helpers/stand-ins/tutor.ts';

const S = STORE,
  TU = TUTOR,
  UI = TUTORUI;
const localCalls: DeviceAsk[] = [];
const unlimitedBox = () =>
  within(panel()).getByRole('checkbox', { name: /Also run the free AI on this device/ }) as HTMLInputElement;

beforeAll(async () => {
  S.reset();
  S.setProfile({ welcomed: true, tutor: undefined });
  useStandIn();
  freeServicesOnly();
  await TU.unload();
  TU.engineFactory = deviceModel('Answer from this device.', localCalls, 30, true);
  free();
  localOff();
});
afterAll(async () => {
  UI.close();
  restoreNetwork();
  await TU.unload();
  localOff();
  TU.engineFactory = null;
});

describe('the helper on this device', () => {
  test('unlimited: opening the tutor starts the on-device helper in the background', async () => {
    await go('#/skill/math7.circles');
    UI.open();
    await tick(10);
    expect(['loading', 'ready']).toContain(TU.local.state);
  });

  test('unlimited: once ready, the panel says there is never a wait', async () => {
    await until(() => TU.local.state === 'ready', 800);
    expect(TU.local.state).toBe('ready');
    expect(text(panel().querySelector('#tutor-status'))).toMatch(/never a wait/i);
  });
});

describe('who answers', () => {
  test('unlimited: while a cloud service is free, the cloud answers', async () => {
    const calls = await askAndWait('Cloud is free');
    expect(calls).toHaveLength(1);
    expect(TU.lastProvider).not.toBe('device');
    expect(localCalls).toHaveLength(0);
  });

  test('unlimited: when the cloud is busy, this device answers straight away, with no countdown', async () => {
    TU._nextFree.llm7 = Date.now() + 60000;
    TU._nextFree.pollinations = Date.now() + 30000;
    const t0 = performance.now();
    const calls = await askAndWait('Cloud is busy');
    expect(calls).toHaveLength(0);
    expect(localCalls).toHaveLength(1);
    expect(performance.now() - t0).toBeLessThan(1000);
    expect(lastSaid().content).toBe('Answer from this device.');
  });

  test('unlimited: a device answer says where it came from', () => {
    expect(text(panel().querySelector('.tmsg.assistant:last-child'))).toMatch(/answered on this device/);
  });

  test('unlimited: if the cloud turns out to be busy, this device answers instead of waiting', async () => {
    free();
    net.plan.llm7.push({ status: 429, retry: 40 });
    net.plan.pollinations.push({ status: 402, retry: 30 });
    await askAndWait('Busy only once asked');
    expect(localCalls).toHaveLength(2);
    expect(lastSaid().content).toBe('Answer from this device.');
  });
});

describe('in settings', () => {
  test('unlimited: settings show it on, and ready', async () => {
    UI.showSettings();
    await tick();
    expect(unlimitedBox()).toBeChecked();
    expect(text(panel())).toMatch(/On · no waiting/);
  });

  test('unlimited: it can be switched off', async () => {
    await user.click(unlimitedBox());
    expect(S.get().profile.tutor!.unlimited).toBe(false);
    await user.click(unlimitedBox()); // and on again
  });
});
