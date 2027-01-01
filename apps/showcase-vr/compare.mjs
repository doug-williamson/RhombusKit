#!/usr/bin/env node
// Visual comparison: builds the showcase twice, from `main` and from your
// working tree, photographs both in the same browser on the same machine, and
// compares them pixel for pixel.
//
// Nothing is stored in the repo. Saved images only match the machine that made
// them, so they could not run in CI or on a second computer.
//
//   corepack pnpm vr                                every page and overlay
//   corepack pnpm vr nav-list                       only tests matching a name
//   corepack pnpm vr --project=mobile               only the phone size
//   corepack pnpm vr --base v1.20.2                 compare with another commit
//
// The build of `main` is cached in tmp/vr by commit, so later runs skip it.
// Set VR_ACCEPT=true to report the differences without failing (CI sets it when
// a pull request carries the `visual-change` label).
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  openSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const ROOT = git('rev-parse', '--show-toplevel');
const WORK = join(ROOT, 'tmp', 'vr');
const BUILT = join('dist', 'apps', 'showcase', 'browser');
const TEMP = realpathSync(tmpdir());

const args = process.argv.slice(2);
const at = args.indexOf('--base');
const baseRef = at >= 0 ? args.splice(at, 2)[1] : null;
const names = args.filter((a) => !a.startsWith('-'));
const options = args.filter((a) => a.startsWith('-'));
if (names.length) options.push('-g', names.join('|'));

mkdirSync(WORK, { recursive: true });
const env = { ...process.env };

// The package builds call a bare `pnpm`, which Corepack users may not have.
if (spawnSync('pnpm --version', { shell: true }).status !== 0) {
  const bin = mkdtempSync(join(TEMP, 'rhombuskit-pnpm-'));
  writeFileSync(join(bin, 'pnpm'), '#!/bin/sh\nexec corepack pnpm "$@"\n', { mode: 0o755 });
  writeFileSync(join(bin, 'pnpm.cmd'), '@corepack pnpm %*\r\n');
  env.PATH = `${bin}${delimiter}${env.PATH}`;
  process.on('exit', () => rmSync(bin, { recursive: true, force: true }));
}

/** Run a build step with its output in a log file, shown only if it fails. */
function step(log, cwd, command, extraEnv = {}) {
  return new Promise((done, fail) => {
    const out = openSync(log, 'a');
    spawn(command, { cwd, shell: true, stdio: ['ignore', out, out], env: { ...env, ...extraEnv } })
      .on('error', fail)
      .on('exit', (code) => {
        if (code === 0) return done();
        const tail = readFileSync(log, 'utf8').split('\n').slice(-40).join('\n');
        fail(new Error(`\`${command}\` failed in ${cwd}:\n${tail}`));
      });
  });
}

/** Build the showcase at `sha` in a throwaway worktree and keep only its output. */
async function buildBase(sha) {
  const out = join(WORK, `main-${sha.slice(0, 12)}`);
  if (existsSync(out)) return out;
  const log = join(WORK, 'main.log');
  writeFileSync(log, '');
  const tree = join(TEMP, `rhombuskit-main-${process.pid}`);
  git('worktree', 'add', '--detach', tree, sha);
  try {
    // HUSKY=0: installing in the throwaway tree must not touch your git hooks.
    await step(log, tree, 'pnpm install --frozen-lockfile --prefer-offline', { HUSKY: '0' });
    await step(log, tree, 'pnpm exec nx build showcase', { NX_DAEMON: 'false' });
    for (const old of readdirSync(WORK)) {
      if (old.startsWith('main-')) rmSync(join(WORK, old), { recursive: true });
    }
    cpSync(join(tree, BUILT), `${out}.partial`, { recursive: true });
    renameSync(`${out}.partial`, out);
  } finally {
    git('worktree', 'remove', '--force', tree);
  }
  return out;
}

async function buildHead() {
  const log = join(WORK, 'yours.log');
  writeFileSync(log, '');
  await step(log, ROOT, 'pnpm exec nx build showcase');
  return join(ROOT, BUILT);
}

function baseCommit() {
  if (baseRef) return git('rev-parse', `${baseRef}^{commit}`);
  const main = spawnSync('git', ['rev-parse', '--verify', '--quiet', 'origin/main']).status === 0;
  return git('merge-base', main ? 'origin/main' : 'main', 'HEAD');
}

const sha = baseCommit();
console.log(`Comparing your working tree with ${git('log', '-1', '--format=%h %s', sha)}`);
console.log('Building both. The build of main is kept for next time.');
const builds = await Promise.allSettled([buildBase(sha), buildHead()]);
const failed = builds.filter((b) => b.status === 'rejected');
if (failed.length) {
  for (const f of failed) console.error(f.reason.message);
  process.exit(1);
}

const playwright = createRequire(import.meta.url).resolve('@playwright/test/cli');
const run = spawnSync(
  process.execPath,
  [playwright, 'test', '--config=apps/showcase-vr/playwright.config.ts', ...options],
  {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...env, VR_MAIN_DIR: builds[0].value, VR_YOURS_DIR: builds[1].value },
  },
);
process.exit(run.status ?? 1);
