import { BASE, CONTRACT } from './types';
import type { BaseTokenName, SemanticTokenName } from './types';
import { baseDefaults } from './spec/base';
import { rhombusLight, rhombusLightBase } from './spec/themes/rhombus-light';
import { rhombusDark, rhombusDarkBase } from './spec/themes/rhombus-dark';

const NAMES: string[] = [...CONTRACT];

const THEME_PACKS: Record<string, Record<SemanticTokenName, string>> = {
  light: rhombusLight,
  dark: rhombusDark,
};

describe('token CONTRACT', () => {
  it('has no duplicate token names', () => {
    expect(new Set(NAMES).size).toBe(NAMES.length);
  });

  it('every token name is a kebab-case CSS custom property', () => {
    for (const name of NAMES) {
      expect(name).toMatch(/^--[a-z][a-z0-9-]*$/);
    }
  });

  it('includes the full toast severity family', () => {
    for (const variant of ['info', 'success', 'warning', 'error'] as const) {
      expect(NAMES).toContain(`--toast-${variant}-bg`);
      expect(NAMES).toContain(`--toast-${variant}-text`);
    }
  });

  for (const [name, pack] of Object.entries(THEME_PACKS)) {
    describe(`${name} theme pack`, () => {
      it('defines a value for exactly the CONTRACT tokens (no missing, no extra)', () => {
        expect(Object.keys(pack).sort()).toEqual(NAMES.slice().sort());
      });

      it('has no empty values', () => {
        for (const value of Object.values(pack)) {
          expect(value.trim()).not.toBe('');
        }
      });
    });
  }
});

describe('token BASE tier', () => {
  const BASE_NAMES: string[] = [...BASE];
  const PACK_BASE: Record<string, Partial<Record<BaseTokenName, string>>> = {
    light: rhombusLightBase,
    dark: rhombusDarkBase,
  };

  it('has no duplicate names and shares none with CONTRACT', () => {
    expect(new Set(BASE_NAMES).size).toBe(BASE_NAMES.length);
    expect(BASE_NAMES.filter((n) => NAMES.includes(n))).toEqual([]);
  });

  it('every name is a kebab-case CSS custom property', () => {
    for (const name of BASE_NAMES) {
      expect(name).toMatch(/^--[a-z][a-z0-9-]*$/);
    }
  });

  it('base defaults define exactly the BASE names, none empty', () => {
    expect(Object.keys(baseDefaults).sort()).toEqual(BASE_NAMES.slice().sort());
    for (const value of Object.values(baseDefaults)) {
      expect(value.trim()).not.toBe('');
    }
  });

  for (const [name, overrides] of Object.entries(PACK_BASE)) {
    it(`${name} pack overrides only BASE names, none empty`, () => {
      for (const [key, value] of Object.entries(overrides)) {
        expect(BASE_NAMES).toContain(key);
        expect((value ?? '').trim()).not.toBe('');
      }
    });
  }
});
