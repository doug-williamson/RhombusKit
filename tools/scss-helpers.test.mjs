// Unit tests for @rhombuskit/core's public SCSS helpers (packages/core/scss/_type.scss,
// _space.scss). Plain node, no new dependency:
//   node --test tools/scss-helpers.test.mjs
// Sass is not linked at the workspace root, so it is loaded through
// @angular/build (the same compiler that builds the components).
//
// The helpers' value is the compile-time check: a role, step or text slot that
// does not exist must fail the build, never emit a var() that resolves to nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const requireFromBuild = createRequire(createRequire(import.meta.url).resolve('@angular/build/package.json'));
const sass = requireFromBuild('sass');

const SCSS_DIR = join(root, 'packages/core/scss');

/** Compile `source` with the public helper directory on the load path. */
const compile = (source) => sass.compileString(source, { loadPaths: [SCSS_DIR] }).css;

test('type() emits the four role properties', () => {
  const css = compile(`@use 'type'; .a { @include type.type(body-medium); }`);
  for (const prop of ['size', 'line-height', 'tracking', 'weight']) {
    assert.match(css, new RegExp(`var\\(--type-body-medium-${prop}\\)`));
  }
});

test('type() with an unknown role fails the build', () => {
  assert.throws(() => compile(`@use 'type'; .a { @include type.type(bogus); }`), /Unknown type role `bogus`/);
});

test('space() returns the step variable', () => {
  assert.match(compile(`@use 'space'; .a { padding: space.space(4); }`), /padding: var\(--space-4\)/);
});

test('space() with a step off the scale fails the build', () => {
  assert.throws(() => compile(`@use 'space'; .a { padding: space.space(7); }`), /Unknown spacing step `7`/);
});

test('type-slot() emits the four slot properties', () => {
  const css = compile(`@use 'type'; .a { @include type.type-slot(dialog-headline); }`);
  assert.match(css, /font-size: var\(--rhombus-dialog-headline-size\)/);
  assert.match(css, /line-height: var\(--rhombus-dialog-headline-line-height\)/);
  assert.match(css, /letter-spacing: var\(--rhombus-dialog-headline-tracking\)/);
  assert.match(css, /font-weight: var\(--rhombus-dialog-headline-weight\)/);
});

test('type-slot() declares $m3-only parts under the m3 profile only, at zero added specificity', () => {
  const css = compile(
    `@use 'type'; .a { @include type.type-slot(menu-trigger-label, $m3-only: (line-height, weight)); }`,
  );
  const [classic, m3] = [/\.a \{([^}]*)\}/.exec(css)?.[1] ?? '', /:where\(:root\[data-profile=m3\]\) \.a \{([^}]*)\}/.exec(css)?.[1] ?? ''];
  assert.match(classic, /font-size: var\(--rhombus-menu-trigger-label-size\)/);
  assert.match(classic, /letter-spacing: var\(--rhombus-menu-trigger-label-tracking\)/);
  assert.doesNotMatch(classic, /line-height|font-weight/);
  assert.match(m3, /line-height: var\(--rhombus-menu-trigger-label-line-height\)/);
  assert.match(m3, /font-weight: var\(--rhombus-menu-trigger-label-weight\)/);
  assert.doesNotMatch(m3, /font-size|letter-spacing/);
});

test('type-slot() with an unknown $m3-only part fails the build', () => {
  assert.throws(
    () => compile(`@use 'type'; .a { @include type.type-slot(menu-trigger-label, $m3-only: (colour)); }`),
    /Unknown text slot part `colour`/,
  );
});

test('type-slot() with an unknown text slot fails the build', () => {
  assert.throws(
    () => compile(`@use 'type'; .a { @include type.type-slot(bogus-title); }`),
    /Unknown text slot `bogus-title`/,
  );
});

/** Text slots in the base tier: a `--rhombus-<name>-size` with all four siblings. */
function baseTextSlots() {
  const css = readFileSync(join(root, 'packages/tokens/src/generated/primitives.css'), 'utf8');
  const names = new Set([...css.matchAll(/^\s*(--rhombus-[\w-]+)\s*:/gm)].map((m) => m[1]));
  return [...names]
    .filter((n) => n.endsWith('-size') && !n.startsWith('--rhombus-sys-'))
    .map((n) => n.slice('--rhombus-'.length, -'-size'.length))
    .filter((s) => ['line-height', 'weight', 'tracking'].every((p) => names.has(`--rhombus-${s}-${p}`)))
    .sort();
}

test("type-slot()'s list matches the base tier's text slots", () => {
  const source = readFileSync(join(SCSS_DIR, '_type.scss'), 'utf8');
  const block = source.match(/\$text-slots:\s*\(([^)]*)\)/);
  assert.ok(block, '_type.scss declares $text-slots');
  const listed = block[1]
    .split(/[\s,]+/)
    .filter(Boolean)
    .sort();
  const base = baseTextSlots();
  assert.ok(base.length >= 2, 'the base tier carries text slots (dialog-headline, card-title)');
  assert.deepEqual(listed, base);
});
