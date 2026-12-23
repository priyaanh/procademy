/* A semantic-release plugin, listed in .releaserc.json: it writes the release's version into package.json and leaves
   the rest of the file exactly as it was. That is all this repo used @semantic-release/npm for (with npmPublish
   off), and that plugin brought the whole npm CLI with it, along with the known vulnerabilities of the packages npm
   bundles. @semantic-release/git, after it, commits the file. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

type Context = { cwd: string; nextRelease?: { version: string }; logger: { log(message: string): void } };

/** package.json's text with its version set to `version`, every other character as it was. */
export function withVersion(text: string, version: string): string {
  const pkg = JSON.parse(text);
  if (typeof pkg.version !== 'string') throw new Error('package.json has no "version" to update');
  const out = text.replace(/("version"\s*:\s*")[^"]*(")/, (_, start: string, end: string) => start + version + end);
  // the first "version" in the text must be the package's own, not one inside another field
  if (!isDeepStrictEqual(JSON.parse(out), { ...pkg, version })) {
    throw new Error(`package.json's version could not be set to ${version} without changing anything else`);
  }
  return out;
}

const packageJson = (cwd: string) => join(cwd, 'package.json');

/** Before anything is released: package.json has a version this plugin can set. */
export function verifyConditions(_config: unknown, { cwd }: Context): void {
  withVersion(readFileSync(packageJson(cwd), 'utf8'), '0.0.0');
}

export function prepare(_config: unknown, { cwd, nextRelease, logger }: Context): void {
  if (!nextRelease) return;
  const file = packageJson(cwd);
  writeFileSync(file, withVersion(readFileSync(file, 'utf8'), nextRelease.version));
  logger.log(`Wrote version ${nextRelease.version} to package.json`);
}
