/* A throwaway profile for each headless Chrome. Without --user-data-dir, headless Chrome on macOS makes its own
   scoped_dir profile under ~/Library/{Caches,Application Support}/Google/Chrome-headless and never removes it,
   even on a clean exit: 30-50 MB a launch, tens of GB a day of test runs. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');

const live = new Set();
const remove = (dir) => {
  live.delete(dir);
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 });
};
// a run that ends early (process.exit, a failed check) still cleans up
process.once('exit', () => live.forEach(remove));

/** a fresh profile: pass `flag` to Chrome, and `stop(chrome)` instead of chrome.kill() */
function chromeProfile() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'procademy-chrome-'));
  live.add(dir);
  return {
    flag: '--user-data-dir=' + dir,
    /** ends Chrome, waits (up to 5 s) for it to let go of the profile, then deletes it */
    stop: async (chrome) => {
      if (chrome && chrome.exitCode === null && chrome.signalCode === null) {
        const exited = new Promise((r) => chrome.once('exit', r));
        chrome.kill();
        await Promise.race([exited, new Promise((r) => setTimeout(r, 5000))]);
      }
      remove(dir);
    },
  };
}

module.exports = { chromeProfile };
