// Unit tests for tools/verify-styles.mjs. Plain node, zero deps:
//   node --test tools/verify-styles.test.mjs
// Each case builds a throwaway repo root in the OS temp dir and runs the guard
// against it via `--root`, so the intentionally-bad SCSS never lives in the tree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const GUARD = join(dirname(fileURLToPath(import.meta.url)), 'verify-styles.mjs');

/** Build a fixture root: `files` maps repo-relative paths to contents. */
function fixture(files, baseline = {}) {
  const root = mkdtempSync(join(tmpdir(), 'verify-styles-'));
  for (const [rel, body] of Object.entries(files)) {
    const abs = join(root, rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, body);
  }
  if (baseline !== null) {
    mkdirSync(join(root, 'tools'), { recursive: true });
    writeFileSync(join(root, 'tools', 'verify-styles.baseline.json'), JSON.stringify(baseline));
  }
  return root;
}

function run(root, ...args) {
  const r = spawnSync(process.execPath, [GUARD, '--root', root, ...args], { encoding: 'utf8' });
  rmSync(root, { recursive: true, force: true });
  return { code: r.status, out: r.stdout + r.stderr };
}

const SCSS = 'packages/core/src/lib/x/x.component.scss';

test('a .mdc-* selector fails strictly with file:line', () => {
  const r = run(fixture({ [SCSS]: '.rhombus-x {\n  .mdc-button { color: red; }\n}\n' }));
  assert.equal(r.code, 1);
  assert.match(r.out, /✗ \[strict\] packages\/core\/src\/lib\/x\/x\.component\.scss:2/);
  assert.match(r.out, /\.mdc-button/);
});

test('a .mat-mdc-* selector fails strictly', () => {
  const r = run(fixture({ [SCSS]: '.rhombus-x.mat-mdc-list { display: block; }\n' }));
  assert.equal(r.code, 1);
  assert.match(r.out, /\[strict\].*:1/);
});

test('::ng-deep fails strictly', () => {
  const r = run(fixture({ [SCSS]: ':host ::ng-deep .x { display: none; }\n' }));
  assert.equal(r.code, 1);
  assert.match(r.out, /\[strict\].*::ng-deep/);
});

test('a disable comment without a reason fails', () => {
  const r = run(
    fixture({ [SCSS]: '// verify-styles-disable-next-line\n.mdc-button { display: block; }\n' }),
  );
  assert.equal(r.code, 1);
  assert.match(r.out, /✗ \[disable-without-reason\] packages\/core\/src\/lib\/x\/x\.component\.scss:1/);
});

test('a disable comment with a reason exempts the next line', () => {
  const r = run(
    fixture({
      [SCSS]:
        '// verify-styles-disable-next-line no label-gap token\n.mdc-button__label { gap: 4px; }\n',
    }),
  );
  assert.equal(r.code, 0, r.out);
});

test('the block-comment disable form works too', () => {
  const r = run(
    fixture({ [SCSS]: '/* verify-styles-disable-next-line no token */\n.mdc-button { top: 1px; }\n' }),
  );
  assert.equal(r.code, 0, r.out);
});

test('a raw length over the baseline fails the ratchet', () => {
  const r = run(fixture({ [SCSS]: '.rhombus-x { padding: 13px; }\n' }));
  assert.equal(r.code, 1);
  assert.match(r.out, /✗ \[ratchet\] packages\/core\/src\/lib\/x\/x\.component\.scss: length 1 > baseline 0/);
  assert.match(r.out, /x\.component\.scss:1 .*13px/);
});

test('a colour literal over the baseline fails the ratchet', () => {
  const r = run(fixture({ [SCSS]: '.a { color: #fff; }\n.b { color: rgba(0, 0, 0, 0.5); }\n' }));
  assert.equal(r.code, 1);
  assert.match(r.out, /color 2 > baseline 0/);
});

test('a count below the baseline passes with a lower-the-baseline notice', () => {
  const r = run(
    fixture({ [SCSS]: '.rhombus-x { padding: 13px; }\n' }, { [SCSS]: { length: 3, color: 0 } }),
  );
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /lower the baseline/);
});

// A type role is a size and a line together. Without the line, text stands on the page's.
const SIZE = 'font-size: var(--type-body-large-size);';
const LINE = 'line-height: var(--type-body-large-line-height);';
for (const [name, scss] of [
  ['on its own', `.a { ${SIZE} }`],
  ['with a fallback', '.a { font-size: var(--type-body-large-size, 1rem); }'],
  ['with a line only on the rule around it', `.a { ${LINE} .b { ${SIZE} } }`],
  ['with a line only on the rule next to it', `.a { .b { ${SIZE} } .c { ${LINE} } }`],
  ['with a token that only ends in line-height', `.a { ${SIZE} --x-line-height: 1; }`],
  ['with a mixin that sets no line', `@mixin m { color: red; }\n.a { ${SIZE} @include m; }`],
]) {
  test(`a role's font-size ${name} fails the ratchet`, () => {
    const r = run(fixture({ [SCSS]: `${scss}\n` }));
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /type 1 > baseline 0/);
    assert.match(r.out, /x\.component\.scss:\d+ .*font-size/);
  });
}

for (const [name, scss] of [
  ['beside it', `.a { ${SIZE} ${LINE} }`],
  ['under m3 only', `.a { ${SIZE} :where(:root[data-profile='m3']) & { ${LINE} } }`],
  ['through a mixin of the same file', `@mixin -line($role) { & { ${LINE} } }\n.a { ${SIZE} @include -line(x); }`],
  ['after an interpolation', `.a:is(#{$b}) { ${SIZE} width: calc(#{$c} * 2); ${LINE} }`],
]) {
  test(`a role's font-size with its line ${name} passes`, () => {
    const r = run(fixture({ [SCSS]: `${scss}\n` }));
    assert.equal(r.code, 0, r.out);
  });
}

test('a size that is not a role, or that only feeds a token, needs no line', () => {
  const r = run(
    fixture({
      [SCSS]: '.a { font-size: 1.25em; }\n.b { --mat-x-size: var(--type-body-large-size); }\n',
    }),
  );
  assert.equal(r.code, 0, r.out);
});

test('zero values are not counted; negative values are', () => {
  const ok = run(fixture({ [SCSS]: '.a { margin: 0px; padding: 0rem 0.0rem; }\n' }));
  assert.equal(ok.code, 0, ok.out);
  const neg = run(fixture({ [SCSS]: '.a { margin: -2px; }\n' }));
  assert.equal(neg.code, 1);
  assert.match(neg.out, /length 1 > baseline 0/);
});

test('identifiers and interpolation that look like values are not counted', () => {
  const r = run(
    fixture({
      [SCSS]: '.a { width: var(--radius-2px-ish); content: "#{$x}"; @include foo.bar-4rem; }\n',
    }),
  );
  assert.equal(r.code, 0, r.out);
});

test('comments never count, and :// in a url is not a comment', () => {
  const r = run(
    fixture({
      [SCSS]:
        '/* .mdc-button 13px #fff\n   ::ng-deep */\n.a { color: var(--x); } // 14px .mdc-x\n' +
        '.b { background: url(https://example.com/i.svg); }\n',
    }),
  );
  assert.equal(r.code, 0, r.out);
  const url = run(fixture({ [SCSS]: '.b { background: url(https://example.com/i.svg) 3px; }\n' }));
  assert.equal(url.code, 1, 'text after :// is still code');
});

test('inline styles in a component .ts are scanned with real line numbers', () => {
  const ts =
    "import { Component } from '@angular/core';\n" +
    '@Component({\n' +
    "  selector: 'rhombus-x',\n" +
    '  styles: `\n' +
    '    .rhombus-x { display: block; }\n' +
    '    .rhombus-x .mdc-icon { display: none; }\n' +
    '  `,\n' +
    '})\n' +
    'export class X {}\n';
  const r = run(fixture({ 'packages/core/src/lib/x/x.component.ts': ts }));
  assert.equal(r.code, 1);
  assert.match(r.out, /\[strict\] packages\/core\/src\/lib\/x\/x\.component\.ts:6/);
});

test('inline styles arrays are scanned; spec files and non-style code are not', () => {
  const ts =
    "const px = '13px';\n" +
    '@Component({ styles: [`.a { top: 1px; }`, `.b { color: #000; }`] })\n' +
    'export class X {}\n';
  const r = run(fixture({ 'packages/core/src/lib/x/x.component.ts': ts }));
  assert.equal(r.code, 1);
  assert.match(r.out, /length 1 > baseline 0/);
  assert.match(r.out, /color 1 > baseline 0/);
  const spec = run(
    fixture({ 'packages/core/src/lib/x/x.component.spec.ts': '@Component({ styles: `.mdc-x {}` })\n' }),
  );
  assert.equal(spec.code, 0, spec.out);
});

// Inline styles the scanner cannot read as plain literals fail closed, instead of
// being skipped: a skipped literal is an unguarded one.
for (const [name, styles] of [
  ['a non-literal array item', "styles: [SHARED, `.mdc-x { padding: 7px }`]"],
  ['a comment inside the array', 'styles: [ // note\n  `.mdc-x {}`,\n]'],
  ['an interpolated template literal', "styles: `.a {} ${c ? `.mdc-nested{}` : ''} .mdc-tail{padding:9px}`"],
  ['a bare identifier', 'styles: SHARED_STYLES'],
]) {
  test(`unscannable inline styles fail closed: ${name}`, () => {
    const ts = `@Component({\n  ${styles},\n})\nexport class X {}\n`;
    const r = run(fixture({ 'packages/core/src/lib/x/x.component.ts': ts }));
    assert.equal(r.code, 1, r.out);
    assert.match(r.out, /\[unscannable-styles\] packages\/core\/src\/lib\/x\/x\.component\.ts:2/);
  });
}

test('plain literal inline styles (single or array) are not flagged unscannable', () => {
  const ts =
    "@Component({ styles: ['.a { display: block; }', \".b { display: none; }\", `.c {}`] })\n" +
    '@Component({ styles: `.d { display: block; }` })\n';
  const r = run(fixture({ 'packages/core/src/lib/x/x.component.ts': ts }));
  assert.equal(r.code, 0, r.out);
});

test('every violation is reported, not just the first', () => {
  const r = run(
    fixture({
      'packages/core/src/lib/a/a.scss': '.mdc-a {}\n',
      'packages/core/scss/_b.scss': '.mdc-b {}\n',
      'packages/material-preset/src/styles/_c.scss': '.c ::ng-deep {}\n',
    }),
  );
  assert.equal(r.code, 1);
  assert.match(r.out, /a\.scss:1/);
  assert.match(r.out, /_b\.scss:1/);
  assert.match(r.out, /_c\.scss:1/);
});

test('--update-baseline records current counts, then the guard passes', () => {
  const root = fixture({ [SCSS]: '.a { padding: 13px 2rem; color: #abcdef; }\n' }, null);
  const u = spawnSync(process.execPath, [GUARD, '--root', root, '--update-baseline'], {
    encoding: 'utf8',
  });
  assert.equal(u.status, 0, u.stdout + u.stderr);
  const baseline = JSON.parse(readFileSync(join(root, 'tools', 'verify-styles.baseline.json'), 'utf8'));
  assert.deepEqual(baseline, { [SCSS]: { length: 2, color: 1, type: 0 } });
  const r = run(root);
  assert.equal(r.code, 0, r.out);
});

test('--update-baseline refuses while strict violations exist', () => {
  const r = run(fixture({ [SCSS]: '.mdc-a { top: 1px; }\n' }, null), '--update-baseline');
  assert.equal(r.code, 1);
  assert.match(r.out, /\[strict\]/);
});

test('--report prints per-file counts and disabled lines', () => {
  const r = run(
    fixture(
      { [SCSS]: '.a { top: 1px; }\n// verify-styles-disable-next-line breakpoint literal\n@media (max-width: 600px) {}\n' },
      { [SCSS]: { length: 1, color: 0 } },
    ),
    '--report',
  );
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /x\.component\.scss\s+length 1\s+color 0/);
  assert.match(r.out, /x\.component\.scss:3 .*breakpoint literal/);
});
