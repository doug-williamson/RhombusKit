// Slot references in shipped styles. Plain node, zero deps:
//   node --test tools/slot-refs.test.mjs
//
// The material-preset bridge (and, from W2A, core's component styles) read the
// base tier's `--rhombus-*` slots. Two failure modes no screenshot shows:
//
// 1. A misspelt or removed slot name: a var() that resolves to nothing, so the
//    property silently falls back to Material's or the browser's default.
// 2. Version skew: @rhombuskit/material-preset (or core) newer than the app's
//    root @rhombuskit/tokens, whose CSS predates the slot. Every read whose
//    classic value is expressible without a literal length or colour therefore
//    carries that classic value as its fallback, so a skewed install still
//    renders classic. The fallback must equal the slot's base default exactly:
//    tokens owns the value, the fallback only mirrors it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCAN = ['packages/material-preset/src/styles', 'packages/core/scss', 'packages/core/src'];

/** The base tier's defaults, read from the generated `:where(:root, [data-theme])` block. */
function baseDefaults() {
  const css = readFileSync(join(root, 'packages/tokens/src/generated/primitives.css'), 'utf8');
  const start = css.indexOf(':where(:root, [data-theme]) {');
  assert.ok(start >= 0, 'primitives.css carries the base-tier block');
  const body = css.slice(start, css.indexOf('}', start));
  return new Map([...body.matchAll(/^\s*(--[\w-]+)\s*:\s*(.+?);\s*$/gm)].map((m) => [m[1], m[2]]));
}

function* scssFiles(dir) {
  for (const entry of readdirSync(dir)) {
    const abs = join(dir, entry);
    if (statSync(abs).isDirectory()) yield* scssFiles(abs);
    else if (entry.endsWith('.scss')) yield abs;
  }
}

/** Blank out comments, keeping line numbers (and `://` inside strings/urls). */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

/** Every `var(--rhombus-…[, fallback])` in `src`, with its fallback (or null) and line. */
function slotReads(src) {
  const out = [];
  const re = /var\(\s*(--rhombus-[a-z0-9-]+)\s*/g;
  let m;
  while ((m = re.exec(src))) {
    let i = re.lastIndex;
    let fallback = null;
    if (src[i] === ',') {
      let depth = 0;
      let j = i + 1;
      for (; j < src.length; j++) {
        if (src[j] === '(') depth++;
        else if (src[j] === ')') {
          if (depth === 0) break;
          depth--;
        }
      }
      fallback = src.slice(i + 1, j).trim().replace(/\s+/g, ' ');
    }
    out.push({ name: m[1], fallback, line: src.slice(0, m.index).split('\n').length });
  }
  return out;
}

/**
 * Drop the fallbacks of slot reads nested in a value: a fallback that reads another
 * slot (`var(--rhombus-chip-shape, var(--radius-full))`) mirrors a default that
 * names that slot (`var(--rhombus-chip-shape)`). The nested read is checked as a
 * read of its own.
 */
export function stripSlotFallbacks(value) {
  let out = '';
  for (let i = 0; i < value.length; ) {
    const m = /^var\(\s*(--rhombus-[a-z0-9-]+)\s*,/.exec(value.slice(i));
    if (!m) {
      out += value[i++];
      continue;
    }
    let depth = 0;
    let j = i + m[0].length;
    for (; j < value.length; j++) {
      if (value[j] === '(') depth++;
      else if (value[j] === ')') {
        if (depth === 0) break;
        depth--;
      }
    }
    out += `var(${m[1]})`;
    i = j + 1;
  }
  return out;
}

test('a nested slot read is compared without its own fallback', () => {
  assert.equal(stripSlotFallbacks('var(--rhombus-a, var(--radius-full))'), 'var(--rhombus-a)');
  assert.equal(stripSlotFallbacks('calc(var(--rhombus-a, var(--x, 1px)) * 2)'), 'calc(var(--rhombus-a) * 2)');
  assert.equal(stripSlotFallbacks('var(--radius-full)'), 'var(--radius-full)');
});

/** A classic value that needs a literal length or colour cannot be mirrored in a component style. */
const needsLiteral = (value) => /\d(px|rem)\b|#[0-9a-f]{3,8}\b|\b(rgba?|hsla?)\(/i.test(value);

const defaults = baseDefaults();
const reads = [];
for (const dir of SCAN) {
  for (const file of scssFiles(join(root, dir))) {
    const rel = relative(root, file).replace(/\\/g, '/');
    const src = stripComments(readFileSync(file, 'utf8'));
    // A name the file declares itself resolves there, not from the base tier.
    const declared = new Set([...src.matchAll(/(--rhombus-[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    for (const read of slotReads(src)) reads.push({ ...read, file: rel, local: declared.has(read.name) });
  }
}

test('the scan finds the bridge slot reads (guards a vacuous pass)', () => {
  const bridge = reads.filter((r) => r.file.endsWith('_bridge.scss'));
  assert.ok(bridge.length >= 50, `expected the bridge's slot reads, found ${bridge.length}`);
});

/**
 * Component-local hooks (`--rhombus-avatar-size`, `--rhombus-app-shell-*`) are
 * not base-tier slots: the component declares them itself, in its SCSS or as a
 * host style binding in its TypeScript. A name declared nowhere is a typo.
 */
function coreLocalHooks() {
  const names = new Set();
  const walk = function* (dir) {
    for (const entry of readdirSync(dir)) {
      const abs = join(dir, entry);
      if (statSync(abs).isDirectory()) yield* walk(abs);
      else if (/\.(scss|ts)$/.test(entry) && !entry.endsWith('.spec.ts')) yield abs;
    }
  };
  for (const dir of ['packages/core/scss', 'packages/core/src']) {
    for (const file of walk(join(root, dir))) {
      const src = readFileSync(file, 'utf8');
      const decl = file.endsWith('.scss') ? /(--rhombus-[a-z0-9-]+)\s*:/g : /['"`.](--rhombus-[a-z0-9-]+)/g;
      for (const m of src.matchAll(decl)) names.add(m[1]);
    }
  }
  return names;
}

/**
 * Consumer-set hooks a component reads with its own fallback and never declares.
 * Listed by name, so a misspelt slot cannot pass as one: adding a hook here is a
 * deliberate, reviewed act.
 */
const CONSUMER_HOOKS = new Set(['--rhombus-app-shell-toolbar-height', '--rhombus-nav-list-inset']);

test('every slot read names a base-tier token (or a hook its component declares)', () => {
  const local = new Set([...coreLocalHooks(), ...CONSUMER_HOOKS]);
  const unknown = reads
    .filter((r) => !defaults.has(r.name))
    .filter((r) => r.file.startsWith('packages/material-preset/') || !local.has(r.name))
    .map((r) => `${r.file}:${r.line} ${r.name}`);
  assert.deepEqual(unknown, []);
});

test('every slot read carries its classic value as the fallback, unless that needs a literal', () => {
  const problems = [];
  for (const r of reads) {
    const classic = defaults.get(r.name);
    // An `initial` default leaves the slot invalid in classic, so each read's own
    // fallback (or, with none, inheritance) IS the classic value: nothing to mirror.
    if (classic === undefined || r.local || classic === 'initial') continue;
    if (r.fallback === null) {
      if (!needsLiteral(classic)) problems.push(`${r.file}:${r.line} var(${r.name}) needs fallback ${classic}`);
    } else if (stripSlotFallbacks(r.fallback) !== classic) {
      problems.push(`${r.file}:${r.line} var(${r.name}, ${r.fallback}) — the base default is ${classic}`);
    }
  }
  assert.deepEqual(problems, []);
});
