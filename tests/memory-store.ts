// The browser tests never touch real saved data: the store keeps everything in memory from the moment it loads.
import '../src/core/globals.ts';
import { STORE } from '../src/core/store.ts';

STORE.useMemory(true);
