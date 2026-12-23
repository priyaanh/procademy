/**
 * README.md's version badges, checked against the versions the repo really uses (the bun-update skill).
 *
 *   node .claude/skills/bun-update/scripts/readme-badges.mts            report only
 *   node .claude/skills/bun-update/scripts/readme-badges.mts --write    also fix README.md
 *
 * A version badge is a static shields.io badge whose message is a version: `img.shields.io/badge/bun-1.4-1865f2`.
 * Where each version comes from:
 *   node            .node-version
 *   bun             `bun-version:` in the workflows (what CI runs)
 *   anything else   the package of exactly that name in a package.json git tracks (`vite`)
 * A badge keeps its precision: `bun-1.4` follows 1.4.5 -> 1.5.0 as `bun-1.5`. With --write, the same version
 * written in the README's text after the badge's name ("Node 26 and Bun 1.4") changes with it.
 * Badges with a moving value (CI status, the release) are left alone.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const write = process.argv.includes('--write');
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const at = (f: string) => path.join(root, f);
const read = (f: string) => (fs.existsSync(at(f)) ? fs.readFileSync(at(f), 'utf8') : '');
const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n');

const VERSION = /^v?\d+(\.\d+){0,2}$/;
const sourceOf = (label: string): { version: string; from: string } | null => {
  const name = label.toLowerCase();
  if (name === 'node') {
    const v = read('.node-version').trim();
    return v ? { version: v.replace(/^v/, ''), from: '.node-version' } : null;
  }
  if (name === 'bun') {
    for (const f of tracked.filter((t) => /^\.github\/workflows\/.+\.ya?ml$/.test(t))) {
      const v = /bun-version:\s*["']?(\d+\.\d+\.\d+)/.exec(read(f))?.[1];
      if (v) return { version: v, from: f };
    }
    return null;
  }
  for (const f of tracked.filter((t) => path.basename(t) === 'package.json' && !t.includes('node_modules/'))) {
    const pkg = JSON.parse(read(f));
    for (const section of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      for (const [dep, spec] of Object.entries<string>(pkg[section] ?? {})) {
        const v = /(\d+\.\d+\.\d+)/.exec(spec)?.[1];
        if (v && dep.toLowerCase() === name) return { version: v, from: f };
      }
    }
  }
  return null;
};

let readme = read('README.md');
const BADGE = /img\.shields\.io\/badge\/([^?)\s"']+)/g;
const fixes: [string, string, string][] = [];
for (const [, path_] of readme.matchAll(BADGE)) {
  const parts = path_!.split(/(?<!-)-(?!-)/);
  if (parts.length < 3) continue;
  const [label, message] = [decodeURIComponent(parts[0]!), decodeURIComponent(parts[1]!)];
  if (!VERSION.test(message)) continue;
  const source = sourceOf(label);
  if (!source) {
    console.log(`  ${label} ${message}: no source found for "${label}"; check it by hand`);
    continue;
  }
  const precision = message.replace(/^v/, '').split('.').length;
  const want = (message.startsWith('v') ? 'v' : '') + source.version.split('.').slice(0, precision).join('.');
  if (want === message) console.log(`  ${label} ${message}: matches ${source.from}`);
  else {
    console.log(`  ${label} ${message} -> ${want} (from ${source.from})`);
    fixes.push([label, message, want]);
  }
}
if (!fixes.length) console.log('README.md version badges are up to date.');

if (write && fixes.length) {
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const [label, from, to] of fixes) {
    readme = readme.replace(
      new RegExp(`(img\\.shields\\.io/badge/${esc(encodeURIComponent(label))}-)${esc(from)}(-)`, 'g'),
      `$1${to}$2`,
    );
    readme = readme.replace(new RegExp(`\\b(${esc(label)} )${esc(from)}(?!\\w|\\.\\d)`, 'gi'), `$1${to}`);
  }
  fs.writeFileSync(at('README.md'), readme);
  console.log('Rewrote README.md: check `git diff README.md`.');
}
