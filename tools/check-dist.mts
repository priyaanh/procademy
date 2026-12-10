#!/usr/bin/env node
/* Checks the website build (dist/) before it is published:
   - index.html keeps its security policy, has no inline script, and loads exactly boot.js and one module entry;
   - what is copied (public/, boot.js) is byte for byte its source;
   - every chunk the app imports is there;
   - the service worker keeps exactly the built files (sw.js SHELL), under a version named by them.
   Run after `vite build`: node tools/check-dist.mts */
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..'),
  dist = path.join(root, 'dist');
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.log('dist/ is missing: run bun run build');
  process.exit(1);
}

const walk = (dir: string): string[] =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const files = walk(dist).map((f) => path.relative(dist, f).split(path.sep).join('/'));
const read = (rel: string) => fs.readFileSync(path.join(dist, rel));
const problems: string[] = [];

const html = read('index.html').toString();
if (!/http-equiv="Content-Security-Policy"/.test(html)) problems.push('index.html: no Content-Security-Policy');
if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(html))
  problems.push('index.html: an inline script (the policy would block it)');
const scripts = [...html.matchAll(/<script\b([^>]*)>/gi)].map((m) => m[1]!);
const modules = scripts.filter((a) => /type="module"/.test(a));
const plain = scripts.filter((a) => !/type="module"/.test(a));
if (modules.length !== 1) problems.push(`index.html: ${modules.length} module scripts, expected 1`);
if (plain.length !== 1 || !/src="src\/shell\/boot\.js"/.test(plain[0] || ''))
  problems.push('index.html: the only plain script should be src/shell/boot.js');

const copied = files.filter((f) => !f.startsWith('assets/') && f !== 'index.html' && f !== 'sw.js');
for (const rel of copied) {
  const src = path.join(root, rel.startsWith('src/') ? rel : path.join('public', rel));
  if (!fs.existsSync(src)) problems.push(`${rel}: in dist/ but its source is not in the repo`);
  else if (!fs.readFileSync(src).equals(read(rel))) problems.push(`${rel}: differs from its source`);
}

for (const rel of files.filter((f) => /^assets\/.*\.js$/.test(f))) {
  for (const [, chunk] of read(rel)
    .toString()
    .matchAll(/import\(`\.\/([\w.-]+\.js)`\)/g)) {
    if (!files.includes('assets/' + chunk)) problems.push(`${rel} imports assets/${chunk}, which is missing`);
  }
}

const sw = read('sw.js').toString();
const version = /const VERSION = '([^']*)'/.exec(sw);
const shell = /const SHELL = (\[[^\]]*\]);/.exec(sw);
if (!version || !/^procademy-b[0-9a-f]{10}$/.test(version[1]!))
  problems.push('sw.js: VERSION was not set by the build');
if (!shell) problems.push('sw.js: SHELL was not filled in by the build');
else {
  const cached = (JSON.parse(shell[1]!) as string[]).filter((f) => f !== './').map((f) => f.replace(/^\.\//, ''));
  for (const f of cached) if (!files.includes(f)) problems.push(`sw.js caches ${f}, which is not in dist/`);
  const skipped = /^(sw\.js|procademy-offline\.html|badges\/)/;
  for (const f of files)
    if (!skipped.test(f) && !cached.includes(f)) problems.push(`${f} is in dist/ but sw.js does not keep it`);
}

if (problems.length) {
  console.log(problems.slice(0, 30).join('\n'));
  console.log(`FAIL: ${problems.length} problem(s)`);
  process.exit(1);
}
console.log(
  `${files.length} files: one module entry and no inline script; copies identical to their sources; every chunk present; sw.js keeps them all`,
);
