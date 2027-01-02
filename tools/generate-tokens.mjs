#!/usr/bin/env node
// GENERATOR — writes src/generated/* from src/spec/*.
// Run via: tsx tools/generate-tokens.mjs (from workspace root)
// or: pnpm run generate (from packages/tokens)
// Do NOT edit generated files manually.

import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const tokensRoot = resolve(__dirname, '../packages/tokens/src');
const generatedDir = resolve(tokensRoot, 'generated');

mkdirSync(generatedDir, { recursive: true });

const BANNER = '/* GENERATED — do not edit. Source: packages/tokens/src/spec/ */\n\n';

// --- Dynamic import of spec files via tsx (handles TS imports) ---
// tsx is required as a workspace devDependency.

const { primitives, densityLevels } = await import('../packages/tokens/src/spec/primitives.ts');
const { CONTRACT, BASE } = await import('../packages/tokens/src/types.ts');
const { baseDefaults } = await import('../packages/tokens/src/spec/base.ts');
const { rhombusLight, rhombusLightBase } = await import('../packages/tokens/src/spec/themes/rhombus-light.ts');
const { rhombusDark, rhombusDarkBase } = await import('../packages/tokens/src/spec/themes/rhombus-dark.ts');
const { m3Profile } = await import('../packages/tokens/src/spec/profiles/m3.ts');

const themes = {
  'rhombus-light': rhombusLight,
  'rhombus-dark': rhombusDark,
};

// What `color-scheme` each pack sets. Scrollbars, date pickers and other native
// controls go by it, as does light-dark().
const themeMode = { 'rhombus-light': 'light', 'rhombus-dark': 'dark' };

// Base-tier overrides per pack. Merged into the pack's own [data-theme] block
// (one block per pack: a second block with the same selector is legal CSS, but
// every block-keyed parser downstream would see only one of them).
const themeBase = {
  'rhombus-light': rhombusLightBase,
  'rhombus-dark': rhombusDarkBase,
};

// tsx strips types without checking them, so the Record<BaseTokenName, …>
// annotation alone cannot stop a missing default from shipping.
for (const name of BASE) {
  if (!(name in baseDefaults)) throw new Error(`spec/base.ts has no default for ${name}`);
}

// --- Helpers ---

function toKebab(str) {
  return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}

function flattenPrimitives(obj, prefix = '') {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    const cssKey = prefix ? `${prefix}-${toKebab(key)}` : toKebab(key);
    if (typeof value === 'object' && value !== null) {
      Object.assign(result, flattenPrimitives(value, cssKey));
    } else {
      result[cssKey] = value;
    }
  }
  return result;
}

// --- Generate primitives.css ---

const flatPrimitives = flattenPrimitives(primitives);

// Density levels are scoped re-declarations of names ALREADY in :root, emitted
// through the same flattenPrimitives so the two can never drift — there is no
// second name list. `default` is the :root block itself; no
// [data-density='default'] block is emitted.
//
// `:root[data-density='x']` (specificity 0,2,0) rather than `[data-density='x']`
// (0,1,0), so a level block beats the base :root block regardless of the order
// the stylesheets happen to load in.
const densityCSS = Object.entries(densityLevels)
  .map(([level, scale]) => {
    const flat = flattenPrimitives(scale);
    return [
      `\n:root[data-density='${level}'] {\n`,
      ...Object.entries(flat).map(([k, v]) => `  --${k}: ${v};\n`),
      '}\n',
    ].join('');
  })
  .join('');

// Base-tier defaults (types.ts BASE). `:where()` keeps the block at specificity
// 0, so every pack's [data-theme="…"] block (0,1,0) overrides it whatever the
// stylesheet order. Matching every [data-theme] element as well as :root makes
// derived defaults re-resolve inside a scoped theme subtree. Emitted with the
// primitives so bring-your-own-pack consumers (primitives.css + their pack) get
// every base name too.
const baseCSS = [
  `\n:where(:root, [data-theme]) {\n`,
  ...BASE.map((name) => `  ${name}: ${baseDefaults[name]};\n`),
  '}\n',
].join('');

// Profile blocks. `provideRhombusProfile('m3')` sets data-profile="m3" on <html>.
// The root block also matches every [data-theme] under it, because the base
// block re-declares each slot's classic default on every [data-theme] element.
// It names no pack, so it rides with the base tier in the primitives artefacts:
// a bring-your-own-pack consumer gets the profile too. The profile × theme
// blocks retint the neutrals of the RhombusKit packs, at the root or on a
// scoped subtree, so they ship in the theme artefacts only. (0,2,0)/(0,3,0)
// outrank the packs' (0,1,0), so stylesheet order doesn't matter.
function declBlock(selector, values) {
  const lines = Object.entries(values)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n');
  return `${selector} {\n${lines}\n}`;
}

const profileRootBlock = declBlock(
  ":root[data-profile='m3'], :root[data-profile='m3'] [data-theme]",
  m3Profile.root
);
const profileThemeBlocks = Object.entries(m3Profile.themes).map(([packName, values]) =>
  declBlock(
    `:root[data-profile='m3'][data-theme='${packName}'], :root[data-profile='m3'] [data-theme='${packName}']`,
    values
  )
);

const primitivesCSS = [
  BANNER,
  ':root {\n',
  ...Object.entries(flatPrimitives).map(([k, v]) => `  --${k}: ${v};\n`),
  '}\n',
  baseCSS,
  densityCSS,
  '\n',
  profileRootBlock,
  '\n',
].join('');

writeFileSync(resolve(generatedDir, 'primitives.css'), primitivesCSS);

// --- Generate contract.css (all semantic names set to initial — docs aid) ---

const contractCSS = [
  BANNER,
  '/* Semantic token contract. Values are intentionally `initial`.\n',
  '   Import a theme pack to supply real values. */\n\n',
  ':root {\n',
  ...CONTRACT.map(name => `  ${name}: initial;\n`),
  '}\n',
].join('');

writeFileSync(resolve(generatedDir, 'contract.css'), contractCSS);

// --- Generate theme-rhombus.css (batteries-included: primitives + both theme blocks) ---

/** One pack block: its color-scheme, CONTRACT values, then the pack's base-tier overrides. */
function packBlock(packName, values) {
  return declBlock(`[data-theme="${packName}"]`, {
    'color-scheme': themeMode[packName],
    ...values,
    ...themeBase[packName],
  });
}

const themeBlocks = Object.entries(themes)
  .map(([packName, values]) => packBlock(packName, values))
  .join('\n\n');

// The profile × theme blocks follow the packs (see profileRootBlock above).
const themeCSS = [
  BANNER,
  primitivesCSS,
  '\n',
  themeBlocks,
  '\n\n',
  profileThemeBlocks.join('\n\n'),
  '\n',
].join('');

writeFileSync(resolve(generatedDir, 'theme-rhombus.css'), themeCSS);

// --- Generate _primitives.scss ---

// NOTE: `densityCSS` is appended here too, not only to primitives.css. The SCSS
// entry point is what consumers actually pull in (`@use '@rhombuskit/tokens/scss'`),
// so emitting the level blocks into the .css alone leaves density inert for every
// real app — default resolves correctly and nothing else does. Both outputs are
// built from the same `densityCSS` string so they cannot diverge again.
const primitivesSCSS = [
  BANNER,
  '// Import via: @use \'@rhombuskit/tokens/scss/primitives\';\n\n',
  ':root {\n',
  ...Object.entries(flatPrimitives).map(([k, v]) => `  --${k}: ${v};\n`),
  '}\n',
  baseCSS,
  densityCSS,
  '\n',
  profileRootBlock,
  '\n',
].join('');

writeFileSync(resolve(generatedDir, '_primitives.scss'), primitivesSCSS);

// --- Generate _contract.scss ---

const contractSCSS = [
  BANNER,
  '// Semantic token contract mixin.\n',
  '// Usage: @include rhombus-contract($values-map);\n\n',
  "@use 'sass:map';\n\n",
  '@mixin rhombus-contract($values) {\n',
  ...CONTRACT.map(name => {
    const key = name.replace(/^--/, '');
    return `  ${name}: map.get($values, '${key}');\n`;
  }),
  '}\n',
].join('');

writeFileSync(resolve(generatedDir, '_contract.scss'), contractSCSS);

// --- Generate _theme-rhombus.scss ---

const themeSCSS = [
  BANNER,
  '@use \'sass:map\';\n\n',
  ...Object.entries(themes).map(([packName, values]) => `${packBlock(packName, values)}\n`),
  ...profileThemeBlocks.map((block) => `${block}\n`),
].join('\n');

writeFileSync(resolve(generatedDir, '_theme-rhombus.scss'), themeSCSS);

// --- Generate index.scss ---

// Paths are relative to dist/scss/ (the consumed location), where all partials
// end up as siblings via tools/copy-token-assets.mjs.
const indexSCSS = [
  BANNER,
  "@forward 'primitives';\n",
  "@forward 'theme-rhombus';\n",
  "@use 'reset';\n",
  "@use 'focus';\n",
  "@use 'typography';\n",
].join('');

writeFileSync(resolve(generatedDir, 'index.scss'), indexSCSS);

// --- Generate tokens.ts ---

// tokens.primitives holds the DEFAULT density values (the five names arrive via
// the densityDefaults spread in the primitives barrel), but only the default
// column. The /density docs page needs the compact/comfortable columns too, so
// emit a second `density` map — the flattened level scales, keyed the same bare
// kebab way as `primitives`, so the page derives its 3-column table straight
// from generated data (§5.4) rather than hand-authoring the scoped values.
const densityTS = Object.fromEntries(
  Object.entries(densityLevels).map(([level, scale]) => [level, flattenPrimitives(scale)])
);

// A profile block's type: keyed by exactly the names it sets, so reading a name
// the profile doesn't set is a compile error. Values stay `string`: tuning one
// is not an API change, but adding or dropping a name is.
function profileBlockType(values, indent) {
  const keys = Object.keys(values).map((k) => `${indent}  | '${k}'`);
  return `Record<\n${keys.join('\n')},\n${indent}  string\n${indent}>`;
}

const tokensTS = [
  BANNER,
  "import type { BaseTokenName, SemanticTokenName } from '../types';\n\n",
  `export const tokens = {\n`,
  `  primitives: ${JSON.stringify(flatPrimitives, null, 2)} as const,\n`,
  `  density: ${JSON.stringify(densityTS, null, 2)} as const,\n`,
  `  themes: {\n`,
  ...Object.entries(themes).map(([packName, values]) =>
    `    '${packName}': ${JSON.stringify(values, null, 4)} as Record<SemanticTokenName, string>,\n`
  ),
  `  },\n`,
  // Base tier: the defaults every consumer gets, and each RhombusKit pack's
  // overrides on top of them.
  `  base: {\n`,
  `    defaults: ${JSON.stringify(baseDefaults, null, 4)} as Record<BaseTokenName, string>,\n`,
  `    themes: {\n`,
  ...Object.entries(themeBase).map(([packName, values]) =>
    `      '${packName}': ${JSON.stringify(values, null, 6)} as Partial<Record<BaseTokenName, string>>,\n`
  ),
  `    },\n`,
  `  },\n`,
  // Profiles: the blocks data-profile switches on (see profileRootBlock above).
  `  profiles: {\n`,
  `    m3: {\n`,
  `      root: ${JSON.stringify(m3Profile.root, null, 8).replace(/\n}$/, '\n      }')} as ${profileBlockType(m3Profile.root, '      ')},\n`,
  `      themes: {\n`,
  ...Object.entries(m3Profile.themes).map(([packName, values]) =>
    `        '${packName}': ${JSON.stringify(values, null, 10).replace(/\n}$/, '\n        }')} as ${profileBlockType(values, '        ')},\n`
  ),
  `      },\n`,
  `    },\n`,
  `  },\n`,
  `} as const;\n\n`,
  `export type { SemanticTokenName } from '../types';\n`,
].join('');

writeFileSync(resolve(generatedDir, 'tokens.ts'), tokensTS);

console.log('✓ Generated tokens in packages/tokens/src/generated/');
