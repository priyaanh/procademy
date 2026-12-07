// The browser tests never touch real saved data: the store keeps everything in memory from the moment it loads.
import '../src/core/globals.ts';
import '../src/core/store.js';

(window as unknown as { STORE: { useMemory(on: boolean): void } }).STORE.useMemory(true);
