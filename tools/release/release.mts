/* Makes a release of Procademy: the release job in .github/workflows/ci.yml runs it from the repo root, once every
   other job has passed. It is the semantic-release command without that command's default plugins, whose npm
   plugin brought the whole npm CLI (and the known vulnerabilities of the packages npm bundles): the release engine,
   @semantic-release/core, with the plugins listed in .releaserc.json, and the two rules the command kept around
   the engine (no release from a pull request, and only a dry run away from CI).
     node tools/release/release.mts             in CI
     node tools/release/release.mts --dry-run   what the next release would be (the GitHub plugin needs GITHUB_TOKEN)
     node tools/release/release.mts --no-ci     a real release away from CI (only into a scratch clone) */
import { readFileSync } from 'node:fs';
import { inspect, parseArgs } from 'node:util';
import semanticRelease, { getLogger, resolveConfig, resolveEnvCi } from '@semantic-release/core';

const { values } = parseArgs({
  options: { 'dry-run': { type: 'boolean' }, ci: { type: 'boolean' } },
  allowNegative: true,
});

const cwd = process.cwd();
const { env } = process;
const envCi = resolveEnvCi({ cwd, env });
const streams = { stdout: process.stdout, stderr: process.stderr };
const context = { cwd, env, envCi, ...streams, logger: getLogger(streams) };

// tokens and passwords never reach the log (the engine hides them in what it writes; this covers what it doesn't)
const secrets = Object.entries(env)
  .filter(([name, value]) => /token|password|credential|secret|private/i.test(name) && (value ?? '').trim().length >= 5)
  .map(([, value]) => value as string);
const hide = (text: string) => secrets.reduce((out, secret) => out.split(secret).join('[secure]'), text);

const core = JSON.parse(readFileSync(new URL('package.json', import.meta.resolve('@semantic-release/core')), 'utf8'));
context.logger.log(`Running ${core.name} version ${core.version}`);

let resolved: Awaited<ReturnType<typeof resolveConfig>>;
try {
  resolved = await resolveConfig(
    context,
    { ...(values['dry-run'] && { dryRun: true }), ...(values.ci === false && { ci: false }) },
    { buildPlugins: true },
  );
  if (!resolved.plugins) throw new Error('the release engine built no plugins from .releaserc.json');
} catch (error) {
  // the configuration or a plugin could not be loaded: the engine hasn't started, so nothing has been written yet
  process.stderr.write(`${hide(inspect(error))}\n`);
  process.exit(1);
}
const { options, plugins } = resolved;

if (envCi.isCi && envCi.isPr && !options.noCi) {
  context.logger.log("This run was triggered by a pull request and therefore a new version won't be published.");
} else {
  if (!envCi.isCi && !options.dryRun && !options.noCi) {
    options.dryRun = true;
    context.logger.warn('This run was not triggered in a known CI environment, running in dry-run mode.');
  }
  // the engine works out `branch` and `branches` itself before the first plugin runs, so the context it is handed
  // leaves them out (its types list them as given)
  const input = { context: { ...context, options }, plugins } as unknown as Parameters<typeof semanticRelease>[0];
  try {
    await semanticRelease(input);
  } catch {
    process.exitCode = 1; // the engine has already written what went wrong
  }
}
