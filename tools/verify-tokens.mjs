#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tsImport } from 'tsx/esm/api';

const __dirname = dirname(fileURLToPath(import.meta.url));
const tokensRoot = resolve(__dirname, '../packages/tokens');

// Load CONTRACT from source via tsx programmatic API so plain `node` works.
const typesUrl = new URL('../packages/tokens/src/types.ts', import.meta.url).href;
const { CONTRACT, BASE } = await tsImport(typesUrl, import.meta.url);

// Two tiers of semantic names (see packages/tokens/src/types.ts):
//   theme tier = CONTRACT: every pack must define every name;
//   base tier  = BASE: the generator defaults every name in a
//                `:where(:root, [data-theme])` block, and a pack or profile
//                MAY override any subset.
const BASE_SEL = ':where(:root, [data-theme])';

// radius / type / space / state / motion / border-width are theme-independent
// primitives, but they are a PUBLISHED part of the token API: the MCP server's
// list_tokens surfaces them and app-level surfaces consume them. Freeze their
// NAMES append-only, exactly like the semantic CONTRACT. The raw colour palette
// and font-family primitives stay internal (not frozen). Names are read from
// the generated primitives.css — the same generated-artifact posture as the
// theme-pack check below (and avoids a brittle tsx import of the multi-export
// primitives spec).
const PUBLISHED_PRIMITIVE_PREFIXES = ['--radius-', '--type-', '--space-', '--state-', '--motion-duration-', '--motion-ease-', '--border-width', '--control-height-', '--field-height', '--row-height'];
const primitivesCss = readFileSync(
  resolve(tokensRoot, 'src/generated/primitives.css'),
  'utf8'
);
// NOTE the dedupe. This scrape is line-oriented and block-unaware, and since the
// density scale landed, primitives.css re-declares the same five names inside
// `:root[data-density='compact']` and `:root[data-density='comfortable']`. Without
// `new Set` each would be written to the snapshot three times, the guard below
// (which compares sorted arrays) would then demand those duplicates forever, and
// the published-primitive count would read 32 instead of 22. Mandatory, not
// cosmetic.
const publishedPrimitives = [
  ...new Set(
    [...primitivesCss.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gim)]
      .map((m) => m[1])
      .filter((n) => PUBLISHED_PRIMITIVE_PREFIXES.some((p) => n.startsWith(p)))
  ),
].sort();
const primitivesSnapshotPath = resolve(tokensRoot, 'primitives.snapshot.json');
const baseSnapshotPath = resolve(tokensRoot, 'base.snapshot.json');
const sortedBase = [...BASE].sort();

// --- CONTRACT freeze guard -------------------------------------------------
// The committed snapshot is the public token CONTRACT. Names are append-only
// within a major version: renaming or removing a name is a breaking change.
// Any drift (add OR remove) fails CI so it is reviewed deliberately; an
// intentional change is recorded with `--update-snapshot`.
const snapshotPath = resolve(tokensRoot, 'contract.snapshot.json');
const sortedContract = [...CONTRACT].sort();

if (process.argv.includes('--update-snapshot')) {
  writeFileSync(snapshotPath, JSON.stringify(sortedContract, null, 2) + '\n');
  console.log(`✓ Updated CONTRACT snapshot (${sortedContract.length} tokens).`);
  writeFileSync(primitivesSnapshotPath, JSON.stringify(publishedPrimitives, null, 2) + '\n');
  console.log(`✓ Updated published-primitives snapshot (${publishedPrimitives.length} tokens).`);
  writeFileSync(baseSnapshotPath, JSON.stringify(sortedBase, null, 2) + '\n');
  console.log(`✓ Updated base-tier snapshot (${sortedBase.length} tokens).`);
  process.exit(0);
}

const errors = [];

let snapshot = null;
try {
  snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8'));
} catch {
  errors.push(
    '✗ CONTRACT snapshot missing/unreadable — run: node tools/verify-tokens.mjs --update-snapshot'
  );
}
if (snapshot) {
  const snapSet = new Set(snapshot);
  const curSet = new Set(sortedContract);
  const removed = snapshot.filter((n) => !curSet.has(n));
  const added = sortedContract.filter((n) => !snapSet.has(n));
  removed.forEach((n) =>
    errors.push(`✗ CONTRACT token removed/renamed — BREAKING (next major only): ${n}`)
  );
  added.forEach((n) =>
    errors.push(`✗ CONTRACT token added — allowed (append-only) but snapshot not updated: ${n}`)
  );
  if (removed.length || added.length) {
    errors.push('  → If intentional, run: node tools/verify-tokens.mjs --update-snapshot');
  }
}

// --- Published-primitive freeze guard --------------------------------------
// Same append-only contract as CONTRACT, for the published radius / motion /
// border-width primitive names.
let primSnapshot = null;
try {
  primSnapshot = JSON.parse(readFileSync(primitivesSnapshotPath, 'utf8'));
} catch {
  errors.push(
    '✗ Published-primitives snapshot missing/unreadable — run: node tools/verify-tokens.mjs --update-snapshot'
  );
}
if (primSnapshot) {
  const snapSet = new Set(primSnapshot);
  const curSet = new Set(publishedPrimitives);
  const removed = primSnapshot.filter((n) => !curSet.has(n));
  const added = publishedPrimitives.filter((n) => !snapSet.has(n));
  removed.forEach((n) =>
    errors.push(`✗ Published primitive removed/renamed — BREAKING (next major only): ${n}`)
  );
  added.forEach((n) =>
    errors.push(`✗ Published primitive added — allowed (append-only) but snapshot not updated: ${n}`)
  );
  if (removed.length || added.length) {
    errors.push('  → If intentional, run: node tools/verify-tokens.mjs --update-snapshot');
  }
}

// --- Base-tier freeze guard ------------------------------------------------
// Base names are public override hooks (slot tokens, M3 roles): append-only
// like CONTRACT. Unlike CONTRACT, adding one does not break third-party packs,
// because the base block supplies the default.
let baseSnapshot = null;
try {
  baseSnapshot = JSON.parse(readFileSync(baseSnapshotPath, 'utf8'));
} catch {
  errors.push(
    '✗ Base-tier snapshot missing/unreadable — run: node tools/verify-tokens.mjs --update-snapshot'
  );
}
if (baseSnapshot) {
  const snapSet = new Set(baseSnapshot);
  const curSet = new Set(sortedBase);
  const removed = baseSnapshot.filter((n) => !curSet.has(n));
  const added = sortedBase.filter((n) => !snapSet.has(n));
  removed.forEach((n) =>
    errors.push(`✗ Base token removed/renamed — BREAKING (next major only): ${n}`)
  );
  added.forEach((n) =>
    errors.push(`✗ Base token added — allowed (append-only) but snapshot not updated: ${n}`)
  );
  if (removed.length || added.length) {
    errors.push('  → If intentional, run: node tools/verify-tokens.mjs --update-snapshot');
  }
}

/** Top-level `selector { --a: x; }` blocks as { selector, names[] }. */
function cssBlocks(source) {
  const out = [];
  for (const m of source.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selector = m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim();
    if (!selector) continue;
    const names = [...m[2].matchAll(/(?:^|;)\s*(--[a-z0-9-]+)\s*:/gi)].map((d) => d[1]);
    out.push({ selector, names });
  }
  return out;
}

// --- Theme tier: every pack defines every CONTRACT name ---------------------
// Exact declaration match: a substring test would let `--error-container`
// stand in for a missing `--error`.
const themeCSS = readFileSync(
  resolve(tokensRoot, 'dist/css/theme-rhombus.css'),
  'utf8'
);
const themeBlocks = cssBlocks(themeCSS);

const themeNames = ['rhombus-light', 'rhombus-dark'];

for (const themeName of themeNames) {
  const block = themeBlocks.find((b) => b.selector === `[data-theme="${themeName}"]`);
  if (!block) {
    errors.push(`✗ Theme block missing: [data-theme="${themeName}"]`);
    continue;
  }
  for (const name of CONTRACT) {
    if (!block.names.includes(name)) {
      errors.push(`✗ [${themeName}] missing token: ${name}`);
    }
  }
}

// --- Base tier: the base block defines every BASE name ----------------------
// Checked in both artefacts a consumer can enter through.
const primitivesDistCSS = readFileSync(resolve(tokensRoot, 'dist/css/primitives.css'), 'utf8');
for (const [label, blocks] of [
  ['primitives.css', cssBlocks(primitivesDistCSS)],
  ['theme-rhombus.css', themeBlocks],
]) {
  const base = blocks.find((b) => b.selector === BASE_SEL);
  if (!base) {
    errors.push(`✗ [${label}] base-tier block missing: ${BASE_SEL}`);
    continue;
  }
  for (const name of BASE) {
    if (!base.names.includes(name)) errors.push(`✗ [${label}] base block missing token: ${name}`);
  }
}

// --- Neither tier: catch typos in packs and profiles ------------------------
// A pack or profile may only (re)define a CONTRACT name, a BASE name, or a
// published primitive (a profile retunes motion). Anything else is a typo that
// would silently do nothing.
const known = new Set([...CONTRACT, ...BASE, ...publishedPrimitives]);
for (const { selector, names } of themeBlocks) {
  if (selector === BASE_SEL || !/\[data-(theme|profile)=/.test(selector)) continue;
  for (const name of names) {
    if (!known.has(name)) errors.push(`✗ [${selector}] unknown token (neither tier): ${name}`);
  }
}

if (errors.length > 0) {
  console.error('\nToken verification failed:\n');
  errors.forEach((e) => console.error(' ', e));
  console.error('\nRerun: pnpm run generate\n');
  process.exit(1);
}

console.log(
  `✓ All ${CONTRACT.length} contract tokens verified in ${themeNames.length} theme packs; ` +
    `${BASE.length} base-tier tokens defaulted; ` +
    `CONTRACT + ${publishedPrimitives.length} published-primitive + base snapshots match.`
);
