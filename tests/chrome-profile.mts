/* A throwaway profile for each headless Chrome. Without --user-data-dir, headless Chrome on macOS makes its own
   scoped_dir profile under ~/Library/{Caches,Application Support}/Google/Chrome-headless and never removes it,
   even on a clean exit: 30-50 MB a launch, tens of GB a day of test runs. */
import type { ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const live = new Set<string>();
const remove = (dir: string) => {
  live.delete(dir);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
};
// a run that ends early (process.exit, a failed check) still cleans up
process.once('exit', () => live.forEach(remove));

/** a fresh profile: pass `flag` to Chrome, and `stop(chrome)` instead of chrome.kill() */
export function chromeProfile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'procademy-chrome-'));
  live.add(dir);
  return {
    flag: '--user-data-dir=' + dir,
    /** the debugging port Chrome took, once it has started with --remote-debugging-port=0 (it writes the port in
        its profile). Choosing a free port first let a second run take it in between, and a check then drove the
        other run's Chrome. */
    port: (): number | null => {
      try {
        return Number(fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]) || null;
      } catch {
        return null;
      }
    },
    /** ends Chrome, waits (up to 5 s) for it to let go of the profile, then deletes it */
    stop: async (chrome: ChildProcess | null) => {
      if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
        const exited = new Promise((r) => chrome.once('exit', r));
        chrome.kill();
        await Promise.race([exited, new Promise((r) => setTimeout(r, 5000))]);
      }
      remove(dir);
    },
  };
}
