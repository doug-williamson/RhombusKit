#!/usr/bin/env node
// verify-styles — the overrides-only guard for component styles.
//
// Scans the kit's component-style sources and enforces two rule classes:
//
//   strict   zero tolerance: a `.mat-mdc-*` / `.mdc-*` selector, or `::ng-deep`.
//            Material is customised only through `mat.*-overrides()` mixins
//            under a `.rhombus-*` selector or `:root`.
//   ratchet  raw px/rem lengths, hex/rgb/hsl colour literals, and a type role's
//            font-size with no line-height beside it, counted per file against
//            tools/verify-styles.baseline.json. A count may only fall; when it
//            does, the guard asks for the baseline to be lowered.
//
// The only allowlist is an inline comment naming why the next line is exempt:
//   // verify-styles-disable-next-line <reason>
//   /* verify-styles-disable-next-line <reason> */   (inline TS styles)
// A disable comment without a reason is itself a violation.
//
// Comments never count (`://` inside a url is not a comment). Every violation
// is reported as file:line with the offending text — never just the first.
//
// Flags:
//   --root <dir>         scan another repo root (the unit tests use this)
//   --report             print per-file ratchet counts and every disabled line
//   --update-baseline    record today's counts (refused while strict hits exist)
//
// Zero dependencies; structure and exit codes modelled on verify-tokens.mjs.
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { resolve, dirname, relative, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const rootArg = args.indexOf('--root');
const ROOT =
  rootArg >= 0
    ? resolve(args[rootArg + 1])
    : resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPORT = args.includes('--report');
const UPDATE = args.includes('--update-baseline');
const BASELINE_PATH = join(ROOT, 'tools', 'verify-styles.baseline.json');

// Component-style sources: SCSS everywhere below, inline `styles:` in core TS.
const SCAN = [
  { dir: 'packages/core/src', scss: true, ts: true },
  { dir: 'packages/core/scss', scss: true, ts: false },
  { dir: 'packages/core/labs', scss: true, ts: true },
  { dir: 'packages/material-preset/src', scss: true, ts: false },
];

const DISABLE = 'verify-styles-disable-next-line';
const STRICT = [/\.(?:mat-mdc|mdc)-[\w-]+/g, /::ng-deep/g];
const LENGTH = /(?<![\w.$#-])-?(?:\d+\.\d+|\.\d+|\d+)(?:px|rem)\b/g;
const COLOR = [/#[0-9a-fA-F]{3,8}\b/g, /\b(?:rgba?|hsla?)\(/g];
const ROLE_SIZE = /(?<![\w-])font-size:\s*var\(--type-[\w-]+-size\b/g;
const LINE_HEIGHT = /(?<![\w-])line-height:/;
const KINDS = ['length', 'color', 'type'];
const NONE = { length: 0, color: 0, type: 0 };

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules') continue;
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) walk(abs, out);
    else out.push(abs);
  }
  return out;
}

/**
 * Replace everything outside inline `styles:` literals with spaces (newlines
 * kept), so the CSS scanner sees only style text at its real line numbers.
 *
 * Fails closed: a `styles:` value that is not a plain string literal or an
 * array of them (an identifier, a comment between items, a `${}` in a
 * template) can't be read without evaluating code, so its line is returned in
 * `unscannable` and reported as an error instead of being skipped.
 */
function maskToInlineStyles(src) {
  const keep = new Uint8Array(src.length);
  const unscannable = [];
  const re = /\bstyles\s*:\s*/g;
  let m;
  while ((m = re.exec(src))) {
    let i = re.lastIndex;
    const inArray = src[i] === '[';
    if (inArray) i++;
    let readable = true;
    for (;;) {
      while (i < src.length && /[\s,]/.test(src[i])) i++;
      if (inArray && src[i] === ']') break;
      const q = src[i];
      if (q !== '`' && q !== "'" && q !== '"') {
        readable = false;
        break;
      }
      let j = i + 1;
      while (j < src.length && src[j] !== q) {
        if (q === '`' && src[j] === '$' && src[j + 1] === '{') {
          readable = false;
          break;
        }
        j += src[j] === '\\' ? 2 : 1;
      }
      if (!readable) break;
      for (let k = i + 1; k < j; k++) keep[k] = 1;
      i = j + 1;
      if (!inArray) break;
    }
    if (!readable) unscannable.push(src.slice(0, m.index).split('\n').length);
  }
  let text = '';
  for (let k = 0; k < src.length; k++) text += keep[k] || src[k] === '\n' ? src[k] : ' ';
  return { text, unscannable };
}

/**
 * Split text into code (comments blanked, newlines kept) and the comments
 * themselves, with the line each comment ends on.
 */
function stripComments(text) {
  const code = text.split('');
  const comments = [];
  let line = 1;
  let i = 0;
  let quote = null;
  while (i < text.length) {
    const c = text[i];
    if (c === '\n') {
      line++;
      quote = null;
      i++;
      continue;
    }
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      i++;
      continue;
    }
    if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      const stop = end < 0 ? text.length : end + 2;
      const body = text.slice(i + 2, end < 0 ? text.length : end);
      for (let k = i; k < stop; k++) {
        if (text[k] === '\n') line++;
        else code[k] = ' ';
      }
      comments.push({ body, line });
      i = stop;
      continue;
    }
    if (c === '/' && text[i + 1] === '/' && text[i - 1] !== ':') {
      let k = i;
      while (k < text.length && text[k] !== '\n') code[k++] = ' ';
      comments.push({ body: text.slice(i + 2, k), line });
      i = k;
      continue;
    }
    i++;
  }
  return { code: code.join(''), comments };
}

/**
 * The lines that take a type role's size in a rule that sets no line-height, so the
 * text stands on whatever line the page has. The rule may set it further in (under m3
 * only, say), or through a mixin of the file's own.
 */
function sizesWithoutALine(code) {
  const rules = [];
  const open = [];
  for (let i = 0; i < code.length; i++) {
    if (code[i] === '{') open.push({ start: i, interpolation: code[i - 1] === '#' });
    else if (code[i] === '}') {
      const rule = open.pop();
      if (rule && !rule.interpolation) rules.push({ start: rule.start, body: code.slice(rule.start, i + 1) });
    }
  }
  const mixins = rules.flatMap(({ start, body }) => {
    const name = code.slice(0, start).match(/@mixin\s+([\w-]+)[^{};]*$/)?.[1];
    return name && LINE_HEIGHT.test(body) ? [name] : [];
  });
  const includes = new RegExp(`@include\\s+(?:${mixins.join('|') || '(?!)'})(?![\\w-])`);

  return [...code.matchAll(ROLE_SIZE)].flatMap(({ index }) => {
    // Inner rules close first, so the first one around it is its own.
    const own = rules.find(({ start, body }) => start < index && index < start + body.length);
    if (own && (LINE_HEIGHT.test(own.body) || includes.test(own.body))) return [];
    return [code.slice(0, index).split('\n').length];
  });
}

function scanFile(abs) {
  const rel = relative(ROOT, abs).split(sep).join('/');
  const raw = readFileSync(abs, 'utf8').replace(/\r\n/g, '\n');
  const { text, unscannable } = abs.endsWith('.ts')
    ? maskToInlineStyles(raw)
    : { text: raw, unscannable: [] };
  const srcLines = raw.split('\n');
  const { code, comments } = stripComments(text);

  const result = { rel, strict: [], badDisable: [], disabled: [], length: [], color: [], type: [] };
  result.unscannable = unscannable.map((line) => ({ line, text: srcLines[line - 1].trim() }));
  const exempt = new Set();
  for (const c of comments) {
    const body = c.body.trim();
    if (!body.startsWith(DISABLE)) continue;
    const reason = body.slice(DISABLE.length).trim();
    if (!reason) result.badDisable.push({ line: c.line, text: srcLines[c.line - 1].trim() });
    else {
      exempt.add(c.line + 1);
      result.disabled.push({ line: c.line + 1, reason });
    }
  }

  code.split('\n').forEach((lineText, idx) => {
    const line = idx + 1;
    if (exempt.has(line)) return;
    const shown = srcLines[idx].trim();
    for (const re of STRICT) {
      for (const _ of lineText.matchAll(re)) result.strict.push({ line, text: shown });
    }
    for (const m of lineText.matchAll(LENGTH)) {
      if (parseFloat(m[0]) !== 0) result.length.push({ line, text: shown });
    }
    for (const re of COLOR) {
      for (const _ of lineText.matchAll(re)) result.color.push({ line, text: shown });
    }
  });
  for (const line of sizesWithoutALine(code)) {
    if (!exempt.has(line)) result.type.push({ line, text: srcLines[line - 1].trim() });
  }
  return result;
}

const files = SCAN.flatMap(({ dir, scss, ts }) =>
  walk(join(ROOT, dir)).filter(
    (f) => (scss && f.endsWith('.scss')) || (ts && f.endsWith('.ts') && !f.endsWith('.spec.ts')),
  ),
).sort();
const results = files.map(scanFile);

const errors = [];
const notices = [];
for (const r of results) {
  for (const v of r.strict) errors.push(`✗ [strict] ${r.rel}:${v.line}  ${v.text}`);
  for (const v of r.badDisable)
    errors.push(`✗ [disable-without-reason] ${r.rel}:${v.line}  ${v.text}`);
  for (const v of r.unscannable)
    errors.push(
      `✗ [unscannable-styles] ${r.rel}:${v.line}  ${v.text}  ` +
        '(inline styles must be plain string literals, or an array of them, to be checked)',
    );
}

const counts = {};
for (const r of results) {
  if (KINDS.some((kind) => r[kind].length))
    counts[r.rel] = Object.fromEntries(KINDS.map((kind) => [kind, r[kind].length]));
}
/** Every file's counts together, as "length 0, color 0, type 0". */
const totals = () =>
  KINDS.map((kind) => `${kind} ${Object.values(counts).reduce((sum, c) => sum + c[kind], 0)}`).join(', ');

if (UPDATE) {
  if (errors.length) {
    console.error('\nRefusing to update the baseline while strict violations exist:\n');
    errors.forEach((e) => console.error(' ', e));
    process.exit(1);
  }
  mkdirSync(dirname(BASELINE_PATH), { recursive: true });
  writeFileSync(BASELINE_PATH, JSON.stringify(counts, null, 2) + '\n');
  console.log(`✓ Updated verify-styles baseline (${Object.keys(counts).length} files; ${totals()}).`);
  process.exit(0);
}

let baseline = null;
try {
  baseline = JSON.parse(readFileSync(BASELINE_PATH, 'utf8'));
} catch {
  errors.push('✗ verify-styles baseline missing/unreadable — run: node tools/verify-styles.mjs --update-baseline');
}

if (baseline) {
  for (const r of results) {
    const base = { ...NONE, ...baseline[r.rel] };
    for (const kind of KINDS) {
      const now = r[kind].length;
      if (now > base[kind]) {
        errors.push(`✗ [ratchet] ${r.rel}: ${kind} ${now} > baseline ${base[kind]}`);
        for (const v of r[kind]) errors.push(`    ${r.rel}:${v.line}  ${v.text}`);
      } else if (now < base[kind]) {
        notices.push(
          `↓ ${r.rel}: ${kind} ${now} < baseline ${base[kind]} — lower the baseline ` +
            '(node tools/verify-styles.mjs --update-baseline)',
        );
      }
    }
  }
  const scanned = new Set(results.map((r) => r.rel));
  for (const rel of Object.keys(baseline)) {
    if (!scanned.has(rel)) notices.push(`↓ ${rel}: no longer scanned — lower the baseline`);
  }
}

if (REPORT) {
  console.log('verify-styles report — ratchet counts per file:');
  for (const [rel, c] of Object.entries(counts)) {
    console.log(`  ${rel}  ${KINDS.map((kind) => `${kind} ${c[kind]}`).join('  ')}`);
  }
  console.log(`  TOTAL  ${totals()}  (${Object.keys(counts).length} files)`);
  console.log('Disabled lines:');
  for (const r of results) for (const d of r.disabled) console.log(`  ${r.rel}:${d.line}  ${d.reason}`);
}

notices.forEach((n) => console.log(n));

if (errors.length > 0) {
  console.error('\nStyle verification failed:\n');
  errors.forEach((e) => console.error(' ', e));
  console.error(
    '\nUse mat.*-overrides() instead of internal selectors, tokens instead of literals, and a\n' +
      "role's line-height with its font-size (the type mixins set both),\n" +
      'or a `// verify-styles-disable-next-line <reason>` comment for a justified exception.\n',
  );
  process.exit(1);
}

console.log(
  `✓ verify-styles: ${results.length} files, 0 strict violations, ratchet within baseline (${totals()}).`,
);
