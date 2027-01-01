import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { BUILT_IN_ICONS } from './icon-page.component';

// The kit keeps its list to itself, so this reads it from the source.
const REGISTRY = '../../../../../../packages/core/src/lib/icon/rhombus-icon-registry.ts';

describe('IconPageComponent', () => {
  it('lists every icon that is built into the kit', () => {
    const source = readFileSync(join(__dirname, REGISTRY), 'utf8');
    const builtIn = [...source.matchAll(/^ {2}(\w+): \{$/gm)].map(([, name]) => name);
    expect(BUILT_IN_ICONS).toEqual(builtIn.sort());
  });
});
