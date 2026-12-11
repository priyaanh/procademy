/* The choices in Settings › This device (one-handed mode, data saver, the lesson beside practice): kept apart
   from the learner's own data, so they stay with the phone or tablet rather than follow the account. */
import type { Session } from '../core/engine.ts';
import { frame } from './frame.ts';

export const DEVICE_SET = 'procademy.device.v1';

export interface DeviceSet {
  oneHand?: boolean;
  dataSaver?: boolean;
  lessonBeside?: boolean;
  [other: string]: unknown;
}

export const devSet = (): DeviceSet => {
  try {
    const o: unknown = JSON.parse(localStorage.getItem(DEVICE_SET) || 'null');
    return o && typeof o === 'object' ? (o as DeviceSet) : {};
  } catch {
    return {};
  }
};

/** the practice set the page on screen is running, if any (the exercise player keeps it on <main>) */
export const sessionOnScreen = (): Session | undefined =>
  (frame.main as HTMLElement & { __session?: Session }).__session;
