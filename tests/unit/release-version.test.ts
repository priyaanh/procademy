// The release's package.json plugin (tools/release/set-version.mts, listed in .releaserc.json): it sets the version
// and leaves every other character of the file as it was, and refuses a file it can't change that way.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { prepare, verifyConditions, withVersion } from '../../tools/release/set-version.mts';

const site = readFileSync('package.json', 'utf8');
const { version } = JSON.parse(site);

describe('the release sets the version in package.json', () => {
  test("the site's package.json: only the version changes", () => {
    expect(withVersion(site, '9.8.7')).toBe(site.replace(`"version": "${version}"`, '"version": "9.8.7"'));
  });

  test("another file's own layout is kept (tabs, no newline at the end)", () => {
    const text = '{\n\t"name": "x",\n\t"version" :"0.1.0",\n\t"private": true\n}';
    expect(withVersion(text, '0.2.0')).toBe('{\n\t"name": "x",\n\t"version" :"0.2.0",\n\t"private": true\n}');
  });

  test('a package.json without a version is refused', () => {
    expect(() => withVersion('{ "name": "x" }', '1.0.0')).toThrow('no "version"');
  });

  test("a version inside another field, before the package's own, is refused rather than changed", () => {
    const text = '{ "engines": { "version": "1" }, "version": "1.0.0" }';
    expect(() => withVersion(text, '2.0.0')).toThrow('without changing anything else');
  });

  test('prepare writes the next version into the package.json where the release runs', () => {
    const cwd = mkdtempSync(join(tmpdir(), 'release-version-'));
    try {
      writeFileSync(join(cwd, 'package.json'), site);
      const logged: string[] = [];
      const logger = { log: (message: string) => logged.push(message) };
      verifyConditions({}, { cwd, logger });
      prepare({}, { cwd, logger, nextRelease: { version: '9.8.7' } });
      expect(JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'))).toEqual({
        ...JSON.parse(site),
        version: '9.8.7',
      });
      expect(logged).toEqual(['Wrote version 9.8.7 to package.json']);
    } finally {
      rmSync(cwd, { recursive: true, force: true });
    }
  });
});
