// Unit test for the token generator's emitted CSS. Plain node code, run with
// tsx (it imports the TypeScript token specs) — see the `test:tokens` script.
// Kept out of the jest projects like its two siblings.
//   pnpm exec tsx tools/generate-tokens.test.mjs
//
// `generate-tokens.mjs` is a script with top-level writeFileSync side effects,
// so this asserts against the COMMITTED ARTEFACT rather than importing it. That
// is the stronger check anyway: it is the file `verify-tokens.mjs` reads and the
// file a consumer ships, and it fails if someone edits a spec without running
// the generator.
//
// Two independent assertions, per §9.1 row 1 of the density design spec. They
// were fused in an earlier draft into "all five primitives present AND :root is
// byte-identical to main's" — mutually exclusive, since main's :root contains
// none of the five, and it was a PR-1 exit criterion.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const css = readFileSync(
  resolve(root, 'packages/tokens/src/generated/primitives.css'),
  'utf8'
);
// The SCSS entry point is what consumers actually pull in
// (`@use '@rhombuskit/tokens/scss'` — see apps/showcase/src/styles.scss:5), so
// it must carry the level blocks too. Emitting them into primitives.css alone
// left density INERT in every real app: default resolved correctly and
// [data-density] did nothing, which no default-geometry gate can detect because
// nothing about default is wrong. Caught by probing a live page, not by a test —
// hence this assertion.
const scss = readFileSync(
  resolve(root, 'packages/tokens/src/generated/_primitives.scss'),
  'utf8'
);
// Same for the batteries-included theme pack, which embeds the primitives.
const themeCss = readFileSync(
  resolve(root, 'packages/tokens/src/generated/theme-rhombus.css'),
  'utf8'
);
const snapshot = JSON.parse(
  readFileSync(resolve(root, 'packages/tokens/primitives.snapshot.json'), 'utf8')
);

const DENSITY_NAMES = [
  '--control-height-sm',
  '--control-height-md',
  '--control-height-lg',
  '--field-height',
  '--row-height',
];

/** Parse `sel { --a: 1; }` blocks into selector → {name: value}. */
function blocks(source) {
  const out = {};
  const re = /([^{}]+)\{([^}]*)\}/g;
  let m;
  while ((m = re.exec(source))) {
    const sel = m[1].replace(/\/\*[\s\S]*?\*\//g, '').trim();
    if (!sel) continue;
    const decls = {};
    for (const line of m[2].split(';')) {
      const i = line.indexOf(':');
      if (i === -1) continue;
      const name = line.slice(0, i).trim();
      if (name.startsWith('--')) decls[name] = line.slice(i + 1).trim();
    }
    out[sel] = decls;
  }
  return out;
}

const parsed = blocks(css);
const selectors = Object.keys(parsed);

// The base-tier defaults block (see A5). Specificity 0, so every [data-theme]
// pack overrides it, and it re-resolves inside a scoped [data-theme] subtree.
const BASE_SEL = ':where(:root, [data-theme])';
const densitySelectors = selectors.filter((s) => s.startsWith(':root[data-density='));

// ---------------------------------------------------------------------------
// A1 — structure and values.
// ---------------------------------------------------------------------------

assert.deepEqual(
  [...selectors].sort(),
  [
    ":root",
    ":root[data-density='comfortable']",
    ":root[data-density='compact']",
    ":root[data-profile='m3'], :root[data-profile='m3'] [data-theme]",
    BASE_SEL,
  ].sort(),
  'exactly five blocks: :root, the base-tier defaults, one per non-default level, and the m3 root (A6)'
);

// `:root[data-density='x']` (0,2,0) rather than `[data-density='x']` (0,1,0),
// so a level block beats the base `:root` block order-independently.
for (const sel of densitySelectors) {
  assert.ok(
    sel.startsWith(':root['),
    `level block must be :root-anchored for specificity, got: ${sel}`
  );
}

// 'default' IS the :root block. A [data-density='default'] block would shadow it
// with identical values — dead weight that also breaks the geometry gate's
// precondition reasoning.
assert.ok(
  !css.includes("data-density='default'") && !css.includes('data-density="default"'),
  'no [data-density=default] block may be emitted'
);

for (const sel of [':root', ...densitySelectors]) {
  for (const name of DENSITY_NAMES) {
    assert.ok(
      parsed[sel][name],
      `${sel} is missing ${name} — every level must define all five`
    );
  }
}

const expected = {
  ':root': {
    '--control-height-sm': '2rem',
    '--control-height-md': '2.5rem',
    '--control-height-lg': '3rem',
    '--field-height': '3.5rem',
    '--row-height': '3.25rem',
  },
  ":root[data-density='compact']": {
    '--control-height-sm': '1.75rem',
    '--control-height-md': '2.25rem',
    '--control-height-lg': '2.75rem',
    '--field-height': '3.25rem',
    '--row-height': '3rem',
  },
  ":root[data-density='comfortable']": {
    '--control-height-sm': '2.25rem',
    '--control-height-md': '3rem',
    '--control-height-lg': '3.5rem',
    '--field-height': '4rem',
    '--row-height': '3.75rem',
  },
};

for (const [sel, decls] of Object.entries(expected)) {
  for (const [name, value] of Object.entries(decls)) {
    assert.equal(parsed[sel][name], value, `${sel} { ${name} }`);
  }
}

// The type in spec/primitives.ts catches a wrong NAME; only a runtime check
// catches a wrong VALUE (e.g. fieldHeight: '3.5rem' under compact — right name,
// no compaction). Two backstops:

// (a) Every height clears the 1.5rem floor. --control-height-sm at compact is
//     the smallest box the system produces, and icon-only buttons zero their
//     min-width, so that value alone holds WCAG 2.2 SC 2.5.8 for them.
for (const sel of [':root', ...densitySelectors]) {
  const decls = parsed[sel];
  for (const name of DENSITY_NAMES) {
    const rem = Number.parseFloat(decls[name]);
    assert.ok(
      decls[name].endsWith('rem'),
      `${sel} { ${name} } must be authored in rem so it respects an enlarged base font size`
    );
    assert.ok(rem >= 1.5, `${sel} { ${name} } = ${decls[name]} is below the 1.5rem floor`);
  }
}

// (b) Each level is actually denser / looser than default on every name.
//     Catches a copy-paste that leaves a level un-compacted.
for (const name of DENSITY_NAMES) {
  const base = Number.parseFloat(parsed[':root'][name]);
  const compact = Number.parseFloat(parsed[":root[data-density='compact']"][name]);
  const comfy = Number.parseFloat(parsed[":root[data-density='comfortable']"][name]);
  assert.ok(compact < base, `compact ${name} (${compact}) must be < default (${base})`);
  assert.ok(comfy > base, `comfortable ${name} (${comfy}) must be > default (${base})`);
}

// ---------------------------------------------------------------------------
// A2 — the :root block is ADDITIVE-ONLY with respect to main.
// ---------------------------------------------------------------------------
// Checked against the committed snapshot (main's 17 published names) rather
// than a git checkout. Declaration ORDER is deliberately out of scope:
// flattenPrimitives ordering is an implementation detail, and the api-snapshot
// union-order trap from v1.11–v1.14 says never to chase a reordering.

// The 17 names published BEFORE the density scale, spelled out rather than read
// from primitives.snapshot.json. The snapshot is the thing this epic updates, so
// comparing against it would make the assertion pass trivially the moment
// `--update-snapshot` runs — it would state "the file agrees with itself".
// Published primitives are append-only forever, so this list is stable by
// construction: it may only ever be extended, never edited.
const PRE_DENSITY = [
  '--border-width',
  '--border-width-strong',
  '--motion-duration-base',
  '--motion-duration-fast',
  '--motion-duration-instant',
  '--motion-duration-slow',
  '--motion-ease-accelerate',
  '--motion-ease-decelerate',
  '--motion-ease-emphasized',
  '--motion-ease-standard',
  '--radius-full',
  '--radius-lg',
  '--radius-md',
  '--radius-none',
  '--radius-sm',
  '--radius-xl',
  '--radius-xs',
];

// Wave A — the M3 type ramp, the spacing scale, and the state-layer opacities.
// Same append-only contract as PRE_DENSITY above, and spelled out for the same
// reason: the role/step lists below are authored HERE, independently of
// packages/tokens/src/spec/primitives.ts and of primitives.snapshot.json, so a
// misspelled role in the spec fails this assertion instead of propagating into
// the snapshot the moment someone runs --update-snapshot. Derived from the lists
// rather than typed out 77 times, which keeps the independence without the wall
// of text; extending the lists is allowed, editing an existing entry is not.
const TYPE_ROLES = [
  'display-large', 'display-medium', 'display-small',
  'headline-large', 'headline-medium', 'headline-small',
  'title-large', 'title-medium', 'title-small',
  'body-large', 'body-medium', 'body-small',
  'label-large', 'label-medium', 'label-small',
];
const TYPE_PROPS = ['size', 'line-height', 'weight', 'tracking'];
const SPACE_STEPS = [0, 1, 2, 3, 4, 5, 6, 8, 10, 12, 16];

const WAVE_A_NAMES = [
  ...TYPE_ROLES.flatMap((role) => TYPE_PROPS.map((prop) => `--type-${role}-${prop}`)),
  // Only these two roles carry a prominent weight — Angular Material reads exactly
  // this pair and no others.
  '--type-label-large-weight-prominent',
  '--type-label-medium-weight-prominent',
  // M3's three named weight constants — system-level, not a property of any role.
  '--type-weight-regular',
  '--type-weight-medium',
  '--type-weight-bold',
  ...SPACE_STEPS.map((step) => `--space-${step}`),
  '--state-hover-opacity',
  '--state-focus-opacity',
  '--state-pressed-opacity',
  '--state-dragged-opacity',
];

// W1 — the M3 easing names. Same append-only contract; spelled out here.
const M3_MOTION = [
  '--motion-ease-standard-decelerate',
  '--motion-ease-standard-accelerate',
  '--motion-ease-emphasized-decelerate',
  '--motion-ease-emphasized-accelerate',
];

const rootNames = Object.keys(parsed[':root']);
const published = [
  ...new Set(
    rootNames.filter((n) =>
      /^--(radius-|type-|space-|state-|motion-|border-width|control-height-|field-height|row-height)/.test(n)
    )
  ),
].sort();

const missing = PRE_DENSITY.filter((n) => !rootNames.includes(n));
assert.deepEqual(missing, [], 'no previously published primitive may disappear from :root');

assert.deepEqual(
  published,
  [...PRE_DENSITY, ...DENSITY_NAMES, ...WAVE_A_NAMES, ...M3_MOTION].sort(),
  'the published surface is exactly the pre-density 17, the five density names, the 80 Wave A names and the 4 M3 easings'
);

// And the committed snapshot must agree, so a spec edit without a
// `--update-snapshot` is caught here as well as by verify-tokens.
assert.deepEqual(
  [...snapshot].sort(),
  published,
  'primitives.snapshot.json is stale — run `tsx tools/verify-tokens.mjs --update-snapshot`'
);

// ---------------------------------------------------------------------------
// A2b — Wave A VALUE invariants.
//
// Everything above asserts NAMES. The Wave A names are derived from role/step
// lists, so a transposed row in the spec's type table is a wrong value behind a
// right name and sails straight through. These are the shape invariants that
// catch that — same argument the density block below makes for control heights.
// ---------------------------------------------------------------------------
const rootDecls = parsed[':root'];
const remPx = (v) => (v.endsWith('rem') ? Number.parseFloat(v) * 16 : Number.parseFloat(v));

// The corner ramp is the M3 scale and is strictly monotonic by name. This is the
// assertion that stops the old sm(2px) < xs(4px) inversion from creeping back.
const RADIUS_RAMP = ['--radius-none', '--radius-xs', '--radius-sm', '--radius-md', '--radius-lg', '--radius-xl'];
assert.deepEqual(
  RADIUS_RAMP.map((n) => remPx(rootDecls[n])),
  [0, 4, 8, 12, 16, 28],
  'the radius ramp must be M3 0/4/8/12/16/28 — the bridge maps --mat-sys-corner-* onto it 1:1'
);
assert.equal(rootDecls['--radius-full'], '9999px', '--radius-full is a pill, not a rem value');

// Spacing: a real 4px grid, strictly ascending.
let prevSpace = -1;
for (const step of SPACE_STEPS) {
  const name = `--space-${step}`;
  const px = remPx(rootDecls[name]);
  assert.ok(Number.isInteger(px / 4), `${name} = ${rootDecls[name]} is off the 4px grid`);
  assert.ok(px > prevSpace, `${name} must exceed the previous step`);
  assert.equal(px, step * 4, `${name} must equal ${step} x 4px — the name IS the multiplier`);
  prevSpace = px;
}

// Type: sizes and line-heights authored in rem so they respect an enlarged root
// font size; weights bare 100-900; tracking rem or the unitless zero.
for (const role of TYPE_ROLES) {
  for (const prop of TYPE_PROPS) {
    const name = `--type-${role}-${prop}`;
    const v = rootDecls[name];
    assert.ok(v !== undefined, `${name} missing from :root`);
    if (prop === 'size' || prop === 'line-height') {
      assert.match(v, /^\d+(\.\d+)?rem$/, `${name} = ${v} must be authored in rem`);
    } else if (prop === 'weight') {
      assert.match(v, /^[1-9]00$/, `${name} = ${v} must be a bare 100-900 weight`);
    } else {
      assert.match(v, /^(0|-?\d+(\.\d+)?rem)$/, `${name} = ${v} must be rem or the unitless 0`);
    }
  }
  // A line-height below its own size clips glyphs — catches a transposed row.
  assert.ok(
    remPx(rootDecls[`--type-${role}-line-height`]) >= remPx(rootDecls[`--type-${role}-size`]),
    `--type-${role}-line-height must not be below --type-${role}-size`
  );
}

// The ramp descends: display-large is the biggest role, label-small the smallest.
assert.ok(
  remPx(rootDecls['--type-display-large-size']) > remPx(rootDecls['--type-body-large-size']),
  'display-large must outrank body-large'
);
assert.ok(
  remPx(rootDecls['--type-label-small-size']) < remPx(rootDecls['--type-body-medium-size']),
  'label-small must be the tail of the ramp'
);
// The one everybody gets wrong.
assert.equal(rootDecls['--type-title-large-weight'], '400', 'M3 title-large is weight 400, not 500');

// State layers: unitless 0-1, and the interaction ramp escalates.
for (const n of ['--state-hover-opacity', '--state-focus-opacity', '--state-pressed-opacity', '--state-dragged-opacity']) {
  assert.match(rootDecls[n], /^0\.\d+$/, `${n} = ${rootDecls[n]} must be a unitless 0-1 opacity`);
}
assert.ok(
  Number(rootDecls['--state-hover-opacity']) < Number(rootDecls['--state-pressed-opacity']),
  'hover must be a lighter touch than pressed'
);
// Deliberately Angular Material 21's value, not the M3 spec's 0.10. If Angular ever
// resyncs to 0.10 this fails, which is exactly when we want to be told.
assert.equal(rootDecls['--state-focus-opacity'], '0.12', 'matches Angular Material 21, not M3 spec 0.10');

// The scoped blocks re-declare names already in :root. verify-tokens.mjs scrapes
// primitives.css line-by-line and is block-unaware, so without a dedupe its
// --update-snapshot writes each density name three times. Guard the invariant
// the dedupe exists to protect.
const scraped = [...css.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]);
assert.ok(
  scraped.length > new Set(scraped).size,
  'sanity: scoped blocks are expected to repeat names, which is why verify-tokens must dedupe'
);

// ---------------------------------------------------------------------------
// A3 — every emitted artefact carries the level blocks, not just primitives.css.
// ---------------------------------------------------------------------------

for (const [label, source] of [
  ['_primitives.scss', scss],
  ['theme-rhombus.css', themeCss],
]) {
  const b = blocks(source);
  for (const level of ['compact', 'comfortable']) {
    const sel = `:root[data-density='${level}']`;
    assert.ok(
      b[sel],
      `${label} is missing the ${sel} block — density would be inert for consumers ` +
        `entering through this artefact, while default still resolves correctly`
    );
    for (const name of DENSITY_NAMES) {
      assert.equal(
        b[sel][name],
        expected[sel][name],
        `${label} ${sel} { ${name} } must match primitives.css`
      );
    }
  }
}

// ---------------------------------------------------------------------------
// A4 — tokens.density, the generated data the /density page derives from (§5.4).
// ---------------------------------------------------------------------------
// The docs table is built from `tokens.primitives` (default column + the five
// names) plus `tokens.density.{compact,comfortable}` — NOT hand-authored. So the
// generated const must carry the same five names per level, with bare kebab keys
// (no `--`), matching the values emitted into primitives.css above. tokens.ts is
// a pure data module (no side effects), so importing the committed artefact is
// itself the check — the same "assert the shipped file" philosophy as the rest.
const { tokens } = await import('../packages/tokens/src/generated/tokens.ts');

const DENSITY_KEYS = DENSITY_NAMES.map((n) => n.slice(2)); // strip '--'

assert.ok(tokens.density, 'tokens.density must exist for the /density page derivation (§5.4)');
for (const level of ['compact', 'comfortable']) {
  assert.ok(tokens.density[level], `tokens.density.${level} is missing`);
  assert.deepEqual(
    Object.keys(tokens.density[level]).sort(),
    [...DENSITY_KEYS].sort(),
    `tokens.density.${level} must carry exactly the five density names as bare kebab keys`
  );
  for (const key of DENSITY_KEYS) {
    assert.equal(
      tokens.density[level][key],
      expected[`:root[data-density='${level}']`][`--${key}`],
      `tokens.density.${level}.${key} must equal the emitted primitives.css value`
    );
  }
}
// The default column the page reads from tokens.primitives must agree too.
for (const key of DENSITY_KEYS) {
  assert.equal(
    tokens.primitives[key],
    expected[':root'][`--${key}`],
    `tokens.primitives.${key} must equal the default primitives.css value`
  );
}

// ---------------------------------------------------------------------------
// A5 — the base tier.
// ---------------------------------------------------------------------------
// CONTRACT names are the THEME tier: every pack must define every one, so adding
// a name is a breaking change for third-party packs. BASE names are the second
// tier: the generator defaults every one in a specificity-0
// `:where(:root, [data-theme])` block, and a pack MAY override any subset. That
// is what lets later waves add M3 colour roles and slot tokens without a major.
const { CONTRACT, BASE } = await import('../packages/tokens/src/types.ts');
const { baseDefaults } = await import('../packages/tokens/src/spec/base.ts');
const { rhombusLightBase } = await import('../packages/tokens/src/spec/themes/rhombus-light.ts');
const { rhombusDarkBase } = await import('../packages/tokens/src/spec/themes/rhombus-dark.ts');
const packBase = { 'rhombus-light': rhombusLightBase, 'rhombus-dark': rhombusDarkBase };

// Same prefixes verify-tokens.mjs freezes as published primitives. A BASE name
// under one of them would be scraped into primitives.snapshot.json as well.
const PUBLISHED_PREFIXES = ['--radius-', '--type-', '--space-', '--state-', '--motion-duration-', '--motion-ease-', '--border-width', '--control-height-', '--field-height', '--row-height'];

assert.ok(BASE.length > 0, 'BASE must name at least one token');
assert.equal(new Set(BASE).size, BASE.length, 'BASE has duplicate names');
for (const name of BASE) {
  assert.match(name, /^--[a-z][a-z0-9-]*$/, `${name} must be a kebab-case custom property`);
  assert.ok(!CONTRACT.includes(name), `${name} is in both tiers`);
  assert.ok(
    !PUBLISHED_PREFIXES.some((p) => name.startsWith(p)),
    `${name} sits under a published-primitive prefix`
  );
}

// `@use 'sass:map';` precedes the first pack block; drop it so the block parser
// doesn't fold it into that block's selector.
const scssTheme = readFileSync(
  resolve(root, 'packages/tokens/src/generated/_theme-rhombus.scss'),
  'utf8'
).replace(/^@use [^;]*;/gm, '');
const contractCss = readFileSync(
  resolve(root, 'packages/tokens/src/generated/contract.css'),
  'utf8'
);

// Every artefact a consumer can enter through carries the same base block:
// primitives.css (bring-your-own-pack), _primitives.scss (the SCSS entry), and
// theme-rhombus.css (which embeds primitives.css).
for (const [label, source] of [
  ['primitives.css', css],
  ['_primitives.scss', scss],
  ['theme-rhombus.css', themeCss],
]) {
  const b = blocks(source);
  assert.ok(b[BASE_SEL], `${label} is missing the ${BASE_SEL} base-tier block`);
  assert.deepEqual(
    Object.keys(b[BASE_SEL]).sort(),
    [...BASE].sort(),
    `${label}: the base block must define exactly the BASE names`
  );
  for (const name of BASE) {
    assert.equal(b[BASE_SEL][name], baseDefaults[name], `${label} base { ${name} }`);
  }
  // Order: primitives :root, then base defaults, then density levels, then packs.
  const at = (sel) => source.indexOf(`\n${sel} {`);
  const order = [':root', BASE_SEL, ":root[data-density='compact']"];
  if (label === 'theme-rhombus.css') order.push('[data-theme="rhombus-light"]');
  const positions = order.map(at);
  assert.ok(positions.every((p) => p >= 0), `${label}: missing one of ${order.join(', ')}`);
  assert.deepEqual(
    [...positions].sort((x, y) => x - y),
    positions,
    `${label}: blocks must appear in the order ${order.join(' → ')}`
  );
}

// A pack's base overrides land in the SAME block as its CONTRACT values (a second
// block with the same selector would shadow the first in this test's parser and
// read as a missing override), in both theme artefacts.
for (const [label, source] of [
  ['theme-rhombus.css', themeCss],
  ['_theme-rhombus.scss', scssTheme],
]) {
  const b = blocks(source);
  for (const [pack, overrides] of Object.entries(packBase)) {
    const sel = `[data-theme="${pack}"]`;
    assert.ok(b[sel], `${label}: missing ${sel}`);
    for (const name of Object.keys(b[sel])) {
      assert.ok(
        CONTRACT.includes(name) || BASE.includes(name),
        `${label} ${sel} defines ${name}, which is in neither tier`
      );
    }
    for (const [name, value] of Object.entries(overrides)) {
      assert.equal(b[sel][name], value, `${label} ${sel} { ${name} } (pack base override)`);
    }
    assert.equal(
      (source.match(new RegExp(`\\[data-theme="${pack}"\\]\\s*\\{`, 'g')) ?? []).length,
      1,
      `${label}: exactly one ${sel} block`
    );
    // Native controls and scrollbars go by color-scheme, so each pack names its own.
    const body = source.slice(source.indexOf(`${sel} {`), source.indexOf('}', source.indexOf(`${sel} {`)));
    assert.match(
      body,
      pack.endsWith('-dark') ? /^ {2}color-scheme: dark;$/m : /^ {2}color-scheme: light;$/m,
      `${label} ${sel} must set color-scheme`
    );
  }
}

// contract.css documents the THEME tier only: base names are optional for packs.
const contractNames = [...contractCss.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]);
assert.deepEqual(contractNames.sort(), [...CONTRACT].sort(), 'contract.css must list exactly CONTRACT');

// tokens.base mirrors the spec for docs pages that derive from generated data.
assert.deepEqual(tokens.base?.defaults, baseDefaults, 'tokens.base.defaults must equal spec/base.ts');
for (const [pack, overrides] of Object.entries(packBase)) {
  assert.deepEqual(tokens.base?.themes?.[pack], overrides, `tokens.base.themes['${pack}']`);
}

// ---------------------------------------------------------------------------
// A6 — the m3 profile.
// ---------------------------------------------------------------------------
// `provideRhombusProfile('m3')` sets data-profile="m3" on <html>; the default
// theme CSS carries the blocks it switches on, the way density does. The root
// block also matches every [data-theme] under an m3 root, because the base block
// re-declares every slot's classic default on each [data-theme] element.
// (0,2,0)/(0,3,0) beat the packs' (0,1,0), so stylesheet order doesn't matter.
const { m3Profile } = await import('../packages/tokens/src/spec/profiles/m3.ts');
const { slotM3 } = await import('../packages/tokens/src/spec/slots.ts');
const { m3Scheme } = await import('../packages/tokens/src/spec/m3/scheme.generated.ts');

const PROFILE_SEL = ":root[data-profile='m3'], :root[data-profile='m3'] [data-theme]";
const profileThemeSel = (pack) =>
  `:root[data-profile='m3'][data-theme='${pack}'], :root[data-profile='m3'] [data-theme='${pack}']`;
const PACKS = ['rhombus-light', 'rhombus-dark'];
const KNOWN = new Set([...CONTRACT, ...BASE, ...published]);

// Spelled out here, independently of the spec, so a typo there fails.
const M3_MOTION_VALUES = {
  '--motion-ease-standard': 'cubic-bezier(0.2, 0, 0, 1)',
  '--motion-ease-standard-decelerate': 'cubic-bezier(0, 0, 0, 1)',
  '--motion-ease-standard-accelerate': 'cubic-bezier(0.3, 0, 1, 1)',
  '--motion-ease-decelerate': 'cubic-bezier(0, 0, 0, 1)',
  '--motion-ease-accelerate': 'cubic-bezier(0.3, 0, 1, 1)',
  '--motion-ease-emphasized': 'cubic-bezier(0.05, 0.7, 0.1, 1)',
  '--motion-ease-emphasized-decelerate': 'cubic-bezier(0.05, 0.7, 0.1, 1)',
  '--motion-ease-emphasized-accelerate': 'cubic-bezier(0.3, 0, 0.8, 0.15)',
  '--motion-duration-fast': '100ms',
  '--motion-duration-base': '150ms',
  '--motion-duration-slow': '250ms',
};
const RETINT = {
  '--bg': 'surface',
  '--bg-subtle': 'surfaceContainerLow',
  '--surface-0': 'surfaceContainerLow',
  '--surface-1': 'surfaceContainer',
  '--surface-2': 'surfaceContainerHigh',
  '--surface-3': 'surfaceContainerHighest',
  '--border': 'outlineVariant',
  '--border-strong': 'outline',
  '--text-primary': 'onSurface',
  '--text-secondary': 'onSurfaceVariant',
  '--text-muted': 'onSurfaceVariant',
  '--code-comment': 'onSurfaceVariant',
  '--code-punctuation': 'onSurfaceVariant',
  '--error': 'error',
  '--rhombus-sys-on-error': 'onError',
  '--switch-track-off': 'surfaceContainerHighest',
  '--tooltip-bg': 'inverseSurface',
  '--tooltip-text': 'inverseOnSurface',
  '--toast-info-bg': 'surfaceContainerHigh',
  '--toast-info-text': 'onSurface',
  '--status-archived-bg': 'surfaceContainerHigh',
  '--status-archived-text': 'onSurfaceVariant',
};
// Values that aren't simply one of the scheme's roles.
const PER_PACK = {
  // on-primary follows the pack's own label token, so a consumer who retints
  // --btn-primary-bg and its --btn-primary-text keeps a legible filled button.
  'rhombus-light': {
    '--rhombus-sys-primary': 'var(--btn-primary-bg)',
    '--rhombus-sys-on-primary': 'var(--btn-primary-text)',
    '--text-disabled': 'color-mix(in srgb, #1d1b20 38%, transparent)',
  },
  'rhombus-dark': {
    '--rhombus-sys-primary': 'var(--text-accent)',
    '--rhombus-sys-on-primary': '#2e1065',
    '--text-disabled': 'color-mix(in srgb, #e7e0e8 38%, transparent)',
    '--nav-active-text': '#e7e0e8',
  },
};
// Ink doesn't follow the theme, so it's the same in both.
const INK = { '--ink-surface': '#1d1b20', '--ink-on-surface': '#f5eff7' };

// The root block names no pack, so it rides with the base tier in the
// primitives artefacts: a bring-your-own-pack consumer (primitives + own pack)
// gets the profile too. theme-rhombus.css embeds primitives.css; the SCSS entry
// forwards _primitives.scss, so _theme-rhombus.scss must not repeat it.
for (const [label, source] of [
  ['primitives.css', css],
  ['_primitives.scss', scss],
  ['theme-rhombus.css', themeCss],
]) {
  const root = blocks(source)[PROFILE_SEL];
  assert.ok(root, `${label} is missing the ${PROFILE_SEL} block`);
  for (const [name, value] of Object.entries(slotM3)) {
    assert.equal(root[name], value, `${label} m3 { ${name} } (slot m3 value)`);
  }
  for (const [name, value] of Object.entries(M3_MOTION_VALUES)) {
    assert.equal(root[name], value, `${label} m3 { ${name} }`);
  }
  for (const name of ['--rhombus-sys-primary', '--rhombus-sys-on-primary']) {
    assert.ok(!(name in root), `${label}: ${name} differs per theme, so only the profile × theme blocks set it`);
  }
  for (const name of Object.keys(root)) {
    assert.ok(KNOWN.has(name), `${label} ${PROFILE_SEL} defines ${name}, which is in neither tier`);
  }
  assert.equal(source.split(`\n${PROFILE_SEL} {`).length - 1, 1, `${label}: exactly one m3 root block`);
}
assert.ok(!scssTheme.includes(`\n${PROFILE_SEL} {`), '_theme-rhombus.scss must not repeat the root block');
// The profile × theme blocks name the RhombusKit packs: theme artefacts only.
for (const [label, source] of [
  ['primitives.css', css],
  ['_primitives.scss', scss],
]) {
  assert.ok(!source.includes("[data-theme='rhombus-"), `${label} must not carry profile × theme blocks`);
}

for (const [label, source] of [
  ['theme-rhombus.css', themeCss],
  ['_theme-rhombus.scss', scssTheme],
]) {
  const b = blocks(source);
  for (const pack of PACKS) {
    const sel = profileThemeSel(pack);
    const scheme = m3Scheme[pack === 'rhombus-light' ? 'light' : 'dark'];
    assert.ok(b[sel], `${label} is missing ${sel}`);
    const expectedTheme = {
      ...Object.fromEntries(Object.entries(RETINT).map(([name, role]) => [name, scheme[role]])),
      ...PER_PACK[pack],
      ...INK,
    };
    assert.deepEqual(b[sel], expectedTheme, `${label} ${sel}: the retint, the primary pair and ink`);
  }
  // Every profile name is a known token: a misspelt slot would otherwise ship
  // as an inert custom property.
  for (const sel of PACKS.map(profileThemeSel)) {
    for (const name of Object.keys(b[sel])) {
      assert.ok(KNOWN.has(name), `${label} ${sel} defines ${name}, which is in neither tier`);
    }
  }
  if (label === 'theme-rhombus.css') {
    const order = [
      ':root',
      BASE_SEL,
      ":root[data-density='compact']",
      PROFILE_SEL,
      '[data-theme="rhombus-light"]',
      '[data-theme="rhombus-dark"]',
      profileThemeSel('rhombus-light'),
      profileThemeSel('rhombus-dark'),
    ];
    const positions = order.map((sel) => source.indexOf(`\n${sel} {`));
    assert.ok(positions.every((p) => p >= 0), `${label}: missing one of ${order.join(', ')}`);
    assert.deepEqual([...positions].sort((x, y) => x - y), positions, `${label}: order ${order.join(' → ')}`);
  }
}
assert.deepEqual(tokens.profiles?.m3, m3Profile, 'tokens.profiles.m3 must equal spec/profiles/m3.ts');

console.log(
  `generate-tokens: OK — 5 blocks × 3 artefacts, ${BASE.length} base names, ${DENSITY_NAMES.length} density names, ` +
    `${new Set(published).size} published primitives, tokens.density × 2 levels`
);
