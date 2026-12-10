#!/usr/bin/env node
/* The version this commit will be released as, printed for the build to show (CI's build job sets APP_VERSION
   from it). It mirrors semantic-release's commit-analyzer (.releaserc.json, the angular preset): since the last
   v* tag, a breaking change bumps the major, a feat the minor, a fix or perf the patch, and anything else keeps
   the last release's version. The build runs before the release job, so the version cannot come from package.json,
   which semantic-release only updates afterwards. With no tags (a shallow clone) it prints package.json's version.
   Run: node tools/next-version.mts */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const fromPackage = () => JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;

function nextVersion(): string {
  let tag: string;
  try {
    tag = git('describe', '--tags', '--abbrev=0', '--match', 'v[0-9]*');
  } catch {
    return fromPackage();
  }
  const [major, minor, patch] = tag.slice(1).split('.').map(Number) as [number, number, number];
  // each commit as "subject\nbody", split on a NUL so bodies may hold blank lines
  const commits = git('log', '--format=%s%n%b%x00', `${tag}..HEAD`)
    .split('\0')
    .map((c) => c.trim())
    .filter(Boolean);
  const header = /^(\w+)(?:\([^)]*\))?(!)?: /;
  let bump = 0; // 1 patch, 2 minor, 3 major
  for (const c of commits) {
    const m = header.exec(c);
    if (!m) continue;
    if (m[2] || /^BREAKING[ -]CHANGE: /m.test(c)) bump = 3;
    else if (m[1] === 'feat') bump = Math.max(bump, 2);
    else if (m[1] === 'fix' || m[1] === 'perf') bump = Math.max(bump, 1);
  }
  if (bump === 3) return `${major + 1}.0.0`;
  if (bump === 2) return `${major}.${minor + 1}.0`;
  if (bump === 1) return `${major}.${minor}.${patch + 1}`;
  return `${major}.${minor}.${patch}`;
}

console.log(nextVersion());
