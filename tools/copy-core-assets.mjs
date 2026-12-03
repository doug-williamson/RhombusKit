#!/usr/bin/env node
// Copies the SCSS partials in packages/core/scss/ -> dist/packages/core/scss/.
// Two kinds: global styles for directive-based components that can't attach
// their own stylesheets via Angular's per-component encapsulation (consumers
// load them via `@use '@rhombuskit/core/scss';`), and the emit-nothing type and
// spacing helpers (`@use '@rhombuskit/core/scss/type' | '…/space';`).
// Mirrors tools/copy-token-assets.mjs and tools/copy-material-preset-assets.mjs.

import { cpSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const stylesSrc = resolve(root, 'packages/core/scss');
const stylesDest = resolve(root, 'dist/packages/core/scss');

mkdirSync(stylesDest, { recursive: true });

for (const file of readdirSync(stylesSrc)) {
  if (!file.endsWith('.scss')) continue;
  cpSync(resolve(stylesSrc, file), resolve(stylesDest, file));
}

console.log('✓ Copied core SCSS assets to dist/packages/core/scss/');
