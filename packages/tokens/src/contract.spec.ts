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

describe('M3 colour roles (base tier)', () => {
  const ROLES = [
    '--primary-container', '--on-primary-container',
    '--secondary', '--on-secondary', '--secondary-container', '--on-secondary-container',
    '--tertiary', '--on-tertiary', '--tertiary-container', '--on-tertiary-container',
    '--error-container', '--on-error-container',
    '--surface-container-lowest', '--surface-container-low', '--surface-container',
    '--surface-container-high', '--surface-container-highest',
    '--surface-dim', '--surface-bright', '--on-surface-variant', '--outline-variant',
    '--inverse-surface', '--inverse-on-surface', '--inverse-primary', '--scrim',
  ];

  it('BASE carries all 25 roles', () => {
    expect(ROLES).toHaveLength(25);
    for (const role of ROLES) expect([...BASE] as string[]).toContain(role);
  });

  for (const [name, pack] of Object.entries({ light: rhombusLightBase, dark: rhombusDarkBase })) {
    it(`the ${name} pack defines every role explicitly (no derived fallback)`, () => {
      for (const role of ROLES) expect(Object.keys(pack)).toContain(role);
    });
  }

  /** WCAG relative-luminance contrast of two #rrggbb colours. */
  function contrast(a: string, b: string): number {
    const lum = (hex: string) => {
      const [r, g, bl] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    };
    const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  }

  // Ruling R13: the m3 bottom-nav indicator is a --secondary pill on a
  // --surface-container bar, so the pill must read as a non-text UI component
  // (WCAG 1.4.11, 3:1) in both packs.
  for (const [name, pack] of Object.entries({ light: rhombusLightBase, dark: rhombusDarkBase })) {
    it(`${name}: --secondary clears 3:1 on --surface-container`, () => {
      const secondary = pack['--secondary' as BaseTokenName] as string;
      const container = pack['--surface-container' as BaseTokenName] as string;
      expect(secondary).toMatch(/^#[0-9a-f]{6}$/);
      expect(contrast(secondary, container)).toBeGreaterThanOrEqual(3);
    });
  }
});
