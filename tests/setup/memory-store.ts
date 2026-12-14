// The browser tests never touch real saved data: the store keeps everything in memory from the moment it loads.
import '../../src/core/globals.ts';
import { STORE } from '../../src/core/store.ts';

// biome-ignore lint/correctness/useHookAtTopLevel: the store's memory switch, not a React hook
STORE.useMemory(true);
