/**
 * Newer releases of the GitHub Actions the workflows pin (the bun-update skill).
 *
 *   node .claude/skills/bun-update/scripts/action-bumps.mts            report only
 *   node .claude/skills/bun-update/scripts/action-bumps.mts --write    also rewrite the workflow files
 *
 *   --min-age-days=N   skip releases younger than N days (default 3)
 *   --allow=a,b        no age rule for these actions (owner/repo, e.g. github/codeql-action)
 *
 * Every action is pinned as `uses: owner/repo[/path]@<40-hex sha> # vX.Y.Z`. Each moves to the newest stable release
 * in its own major, pinned to the commit that release's tag points at (looked up through `gh`, so it is the action's
 * own commit, never a fork's). Majors and actions not pinned that way are reported, never changed.
 *
 * The report ends with every major not taken: the action, the workflows that use it, its version now and the newest,
 * the majors in between, when the newest came out, and its releases page.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

type Release = { tag_name: string; draft: boolean; prerelease: boolean; published_at: string | null };
type Ver = [number, number, number];

const args = process.argv.slice(2);
const option = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const write = args.includes('--write');
const minAgeDays = Number(option('min-age-days') ?? 3);
const allow = new Set((option('allow') ?? '').split(',').filter(Boolean));

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const gh = (...a: string[]) =>
  execFileSync('gh', ['api', ...a], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const parse = (v: string): Ver | null => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(v);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
};
const cmp = (a: Ver, b: Ver) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

const dirs = ['.github/workflows', '.github/actions'].map((d) => path.join(root, d)).filter((d) => fs.existsSync(d));
const walk = (d: string): string[] =>
  fs
    .readdirSync(d, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const files = dirs.flatMap(walk).filter((f) => /\.ya?ml$/.test(f));

const PINNED = /uses:\s*([\w.-]+\/[\w.-]+)((?:\/[\w./-]+)?)@([0-9a-f]{40})\s*#\s*(v?\d+\.\d+\.\d+)\b/;
const USES = /uses:\s*([^\s#]+)/;

type Use = { file: string; repo: string; sub: string; sha: string; tag: string };
const uses: Use[] = [];
const unpinned = new Set<string>();
for (const file of files) {
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = PINNED.exec(line);
    if (m) uses.push({ file, repo: m[1]!, sub: m[2]!, sha: m[3]!, tag: m[4]! });
    else {
      const u = USES.exec(line)?.[1];
      if (u && !u.startsWith('./') && !u.startsWith('docker://')) unpinned.add(`${path.relative(root, file)}: ${u}`);
    }
  }
}

const releases = new Map<string, Release[]>();
const releasesOf = (repo: string) => {
  if (!releases.has(repo)) {
    const pages = gh(
      '--paginate',
      `repos/${repo}/releases?per_page=100`,
      '--jq',
      '.[] | {tag_name, draft, prerelease, published_at} | @json',
    );
    releases.set(
      repo,
      pages
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l) as Release),
    );
  }
  return releases.get(repo)!;
};
const commitOf = (repo: string, tag: string) => gh(`repos/${repo}/commits/${tag}`, '--jq', '.sha').trim();

type Plan = {
  repo: string;
  from: string;
  to: string | null;
  sha: string | null;
  held: string | null;
  major: string | null;
  crossed: string;
  out: string;
};
const plans = new Map<string, Plan>();
for (const u of uses) {
  const key = `${u.repo}@${u.tag}`;
  if (plans.has(key)) continue;
  const cur = parse(u.tag)!;
  const stable = releasesOf(u.repo).filter((r) => !r.draft && !r.prerelease && parse(r.tag_name));
  const newer = stable.filter((r) => cmp(parse(r.tag_name)!, cur) > 0);
  const byVersion = (a: Release, b: Release) => cmp(parse(b.tag_name)!, parse(a.tag_name)!);
  const inMajor = newer.filter((r) => parse(r.tag_name)![0] === cur[0]).sort(byVersion);
  const old = (r: Release) =>
    allow.has(u.repo) || (Date.now() - Date.parse(r.published_at ?? '')) / 86_400_000 >= minAgeDays;
  const ripe = inMajor.find(old) ?? null;
  const held = inMajor[0] && inMajor[0] !== ripe ? inMajor[0].tag_name : null;
  const majors = newer.filter((r) => parse(r.tag_name)![0] > cur[0]).sort(byVersion);
  const major = majors[0]?.tag_name ?? null;
  const crossed = [...new Set(majors.map((r) => parse(r.tag_name)![0]))].sort((a, b) => a - b).join(', ');
  const out = (majors[0]?.published_at ?? '').slice(0, 10);
  const to = ripe ? ripe.tag_name : null;
  const sha = to ? commitOf(u.repo, to) : null;
  plans.set(key, { repo: u.repo, from: u.tag, to, sha, held, major, crossed, out });
}

let toUpdate = 0;
for (const p of plans.values()) {
  const said: string[] = [];
  if (p.to) {
    said.push(`${p.from} -> ${p.to} (${p.sha!.slice(0, 12)})`);
    toUpdate++;
  } else if (p.held || p.major) said.push(p.from);
  if (p.held) said.push(`(${p.held} is under ${minAgeDays} days old: held back; --allow=${p.repo} to take it)`);
  if (p.major) said.push(`(${p.major} is a major: not taken)`);
  console.log(`  ${p.repo.padEnd(36)} ${said.length ? said.join('  ') : `${p.from} (up to date)`}`);
}
for (const u of unpinned) console.log(`  not pinned to a commit: ${u}`);

if (write) {
  for (const file of new Set(uses.map((u) => u.file))) {
    const before = fs.readFileSync(file, 'utf8');
    const after = before
      .split('\n')
      .map((line) => {
        const m = PINNED.exec(line);
        const p = m && plans.get(`${m[1]}@${m[4]}`);
        if (!m || !p?.to) return line;
        const v = m[4]!.startsWith('v') ? 'v' : '';
        return line.replace(`@${m[3]}`, `@${p.sha}`).replace(`# ${m[4]}`, `# ${v}${p.to.replace(/^v/, '')}`);
      })
      .join('\n');
    if (after !== before) {
      fs.writeFileSync(file, after);
      console.log(`Rewrote ${path.relative(root, file)}`);
    }
  }
}
console.log('\nBreaking updates not taken (majors):');
const breaking = [...plans.values()]
  .filter((p) => p.major)
  .map((p) => {
    const where = [
      ...new Set(uses.filter((u) => u.repo === p.repo && u.tag === p.from).map((u) => path.basename(u.file))),
    ].join(', ');
    return [
      p.repo,
      where,
      `${p.from} -> ${p.major}`,
      `crosses ${p.crossed}`,
      p.out,
      `https://github.com/${p.repo}/releases`,
    ];
  });
if (!breaking.length) console.log('  none');
const widths = breaking.reduce((w, row) => row.map((c, i) => Math.max(c.length, w[i] ?? 0)), [] as number[]);
for (const row of breaking) console.log(`  ${row.map((c, i) => c.padEnd(widths[i]!)).join('  ')}`.trimEnd());

console.log(`\n${toUpdate} action(s) to update across ${files.length} workflow file(s).`);
