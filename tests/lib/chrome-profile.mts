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
/* every Chrome still running. A run that ended without stop() (a thrown check, a Vitest timeout, Ctrl-C, run.sh
   killed) used to delete the profile but leave Chrome itself running with no parent: four of them, 70 processes and
   over a gigabyte, were found still going half an hour after their run, on a laptop with 8 GB. */
const running = new Set<ChildProcess>();
const killAll = () => {
  for (const chrome of running) if (chrome.exitCode === null && chrome.signalCode === null) chrome.kill();
  running.clear();
};
// a run that ends early (process.exit, a failed check) still cleans up
process.once('exit', () => {
  killAll();
  live.forEach(remove);
});
// a signal skips 'exit', so end Chrome here too, then exit as the signal would have
for (const [signal, code] of [
  ['SIGINT', 130],
  ['SIGTERM', 143],
  ['SIGHUP', 129],
] as const)
  process.once(signal, () => process.exit(code));

export interface DevTools {
  webSocketDebuggerUrl: string;
}

/** a fresh profile: pass `flag` to Chrome, `devTools(chrome)` once it is started, and `stop(chrome)` instead of
    chrome.kill() */
export function chromeProfile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'procademy-chrome-'));
  live.add(dir);
  /** the debugging port Chrome took, once it has started with --remote-debugging-port=0 (it writes the port in its
      profile). Choosing a free port first let a second run take it in between, and a check then drove the other
      run's Chrome. */
  const port = (): number | null => {
    try {
      return Number(fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]) || null;
    } catch {
      return null;
    }
  };
  return {
    flag: '--user-data-dir=' + dir,
    port,
    /** Chrome's DevTools address once it has started, or null when it quit or never did. A busy CI runner has
        taken more than 12 s to start one, so this waits up to a minute, but stops at once if Chrome has gone. */
    devTools: async (chrome: ChildProcess, ms = 60_000): Promise<DevTools | null> => {
      running.add(chrome); // from here on, ended with this run whatever happens
      chrome.once('exit', () => running.delete(chrome));
      const until = Date.now() + ms;
      while (Date.now() < until && chrome.exitCode === null && chrome.signalCode === null) {
        const p = port();
        if (p)
          try {
            return (await (await fetch(`http://127.0.0.1:${p}/json/version`)).json()) as DevTools;
          } catch {
            /* listening soon */
          }
        await new Promise((r) => setTimeout(r, 100));
      }
      return null;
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
