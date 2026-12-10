/* A Vite dev server for the parity checks, on a free port, serving `dir` (the repo, or a worktree of an older
   commit when a baseline is taken from it). */
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net, { type AddressInfo } from 'node:net';
import path from 'node:path';

export const ROOT = path.join(import.meta.dirname, '..', '..');

const freePort = () =>
  new Promise<number>((res, rej) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', rej);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address() as AddressInfo;
      srv.close(() => res(port));
    });
  });

export async function start(dir = ROOT) {
  const port = await freePort();
  const vite = path.join(ROOT, 'node_modules', '.bin', 'vite');
  // --bypass-lock: the checks run several dev servers side by side on purpose (Vite 8.4 stops a second one by default)
  const proc = spawn(vite, ['--port', String(port), '--strictPort', '--host', '127.0.0.1', '--bypass-lock'], {
    cwd: dir,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, APP_VERSION: '0.0.0' }, // the same in every picture, whatever the latest release
  });
  let log = '';
  proc.stdout.on('data', (d) => {
    log += d;
  });
  proc.stderr.on('data', (d) => {
    log += d;
  });
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 200; i++) {
    try {
      if ((await fetch(url)).ok) return { url, stop: () => proc.kill() };
    } catch {
      /* not yet */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  proc.kill();
  throw new Error('the dev server did not start:\n' + log);
}

/** a checkout of `ref` beside the repo, sharing its node_modules; returns its folder and a cleanup */
export function worktree(ref: string) {
  const sha = execFileSync('git', ['rev-parse', '--verify', ref + '^{commit}'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const dir = path.join(ROOT, '.parity', 'ref-' + sha.slice(0, 10));
  execFileSync('git', ['worktree', 'add', '--force', '--detach', dir, sha], { cwd: ROOT, stdio: 'ignore' });
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  return {
    dir,
    sha,
    remove: () => execFileSync('git', ['worktree', 'remove', '--force', dir], { cwd: ROOT, stdio: 'ignore' }),
  };
}
