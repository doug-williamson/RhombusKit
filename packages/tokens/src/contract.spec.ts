import { BASE, CONTRACT } from './types';
import type { BaseTokenName, SemanticTokenName } from './types';
import { baseDefaults } from './spec/base';
import { slate } from './spec/primitives';
import { slotM3 } from './spec/slots';
import { m3Profile } from './spec/profiles/m3';
import { rhombusLight, rhombusLightBase } from './spec/themes/rhombus-light';
import { rhombusDark, rhombusDarkBase } from './spec/themes/rhombus-dark';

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

  // A pack with no M3 roles (every community theme) derives the error containers.
  // Tonal danger buttons and m3 error alerts set text on them, so they must fall
  // back to an error pair packs are AA-gated on: the toast pair, not --error on
  // --error-bg (4.41:1 in the community presets).
  it('derives the error containers from the AA-gated toast error pair', () => {
    expect(baseDefaults['--error-container']).toBe('var(--toast-error-bg)');
    expect(baseDefaults['--on-error-container']).toBe('var(--toast-error-text)');
  });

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

describe('slot tokens (base tier)', () => {
  // System slots: one per --mat-sys-* colour role the material-preset bridge
  // set before W1, defaulting to the bridge's right-hand side at that time, so
  // routing the bridge through them changes nothing in classic.
  const SYS_CLASSIC: Record<string, string> = {
    '--rhombus-sys-primary': 'var(--btn-primary-bg)',
    '--rhombus-sys-on-primary': 'var(--btn-primary-text)',
    '--rhombus-sys-primary-container': 'var(--surface-2)',
    '--rhombus-sys-on-primary-container': 'var(--text-primary)',
    '--rhombus-sys-secondary': 'var(--text-secondary)',
    '--rhombus-sys-on-secondary': 'var(--bg)',
    '--rhombus-sys-secondary-container': 'var(--surface-1)',
    '--rhombus-sys-on-secondary-container': 'var(--text-primary)',
    '--rhombus-sys-surface': 'var(--surface-0)',
    '--rhombus-sys-on-surface': 'var(--text-primary)',
    '--rhombus-sys-surface-variant': 'var(--surface-1)',
    '--rhombus-sys-on-surface-variant': 'var(--text-secondary)',
    '--rhombus-sys-background': 'var(--bg)',
    '--rhombus-sys-surface-container': 'var(--surface-1)',
    '--rhombus-sys-surface-container-high': 'var(--surface-2)',
    '--rhombus-sys-outline': 'var(--border)',
    '--rhombus-sys-outline-variant': 'var(--border)',
    '--rhombus-sys-error': 'var(--error)',
    '--rhombus-sys-error-container': 'var(--error-bg)',
    '--rhombus-sys-on-error': 'var(--bg)',
    '--rhombus-sys-on-error-container': 'var(--error)',
    '--rhombus-sys-shadow': 'var(--shadow-md)',
    '--rhombus-sys-secondary-fixed-dim': 'var(--focus-ring)',
    // M3-only roles (ruling R10): the bridge reads these under the m3 profile
    // only, so their default is the role itself.
    '--rhombus-sys-tertiary': 'var(--tertiary)',
    '--rhombus-sys-on-tertiary': 'var(--on-tertiary)',
    '--rhombus-sys-tertiary-container': 'var(--tertiary-container)',
    '--rhombus-sys-on-tertiary-container': 'var(--on-tertiary-container)',
    '--rhombus-sys-surface-container-lowest': 'var(--surface-container-lowest)',
    '--rhombus-sys-surface-container-low': 'var(--surface-container-low)',
    '--rhombus-sys-surface-container-highest': 'var(--surface-container-highest)',
    '--rhombus-sys-surface-dim': 'var(--surface-dim)',
    '--rhombus-sys-surface-bright': 'var(--surface-bright)',
    '--rhombus-sys-inverse-surface': 'var(--inverse-surface)',
    '--rhombus-sys-inverse-on-surface': 'var(--inverse-on-surface)',
    '--rhombus-sys-inverse-primary': 'var(--inverse-primary)',
    '--rhombus-sys-scrim': 'var(--scrim)',
    '--rhombus-sys-brand-family': 'var(--font-sans)',
    '--rhombus-sys-plain-family': 'var(--font-sans)',
  };

  // Component slots: classic = what rendered before W1 (bridge + component
  // SCSS); m3 = the profile value from the wave pack's table.
  const COMPONENT: Record<string, [classic: string, m3: string]> = {
    '--rhombus-button-shape': ['var(--radius-sm)', 'var(--radius-full)'],
    '--rhombus-icon-button-shape': ['var(--radius-sm)', 'var(--radius-full)'],
    '--rhombus-field-shape': ['var(--radius-sm)', 'var(--radius-xs)'],
    '--rhombus-field-outline-color': ['var(--border)', 'var(--border-strong)'],
    '--rhombus-field-hover-outline-color': ['var(--border-strong)', 'var(--text-primary)'],
    '--rhombus-chip-shape': ['var(--radius-full)', 'var(--radius-sm)'],
    '--rhombus-chip-selected-shape': ['var(--rhombus-chip-shape)', 'var(--radius-full)'],
    '--rhombus-chip-height': ['var(--control-height-sm)', 'var(--control-height-sm)'],
    '--rhombus-dialog-headline-size': ['1.125rem', 'var(--type-headline-small-size)'],
    '--rhombus-dialog-headline-line-height': ['var(--type-headline-small-line-height)', 'var(--type-headline-small-line-height)'],
    '--rhombus-dialog-headline-weight': ['600', 'var(--type-headline-small-weight)'],
    '--rhombus-dialog-headline-tracking': ['var(--type-headline-small-tracking)', 'var(--type-headline-small-tracking)'],
    '--rhombus-dialog-container-color': ['var(--surface-0)', 'var(--surface-container-high)'],
    '--rhombus-card-title-size': ['var(--type-title-medium-size)', 'var(--type-title-medium-size)'],
    '--rhombus-card-title-line-height': ['var(--type-title-medium-line-height)', 'var(--type-title-medium-line-height)'],
    '--rhombus-card-title-weight': ['600', 'var(--type-title-medium-weight)'],
    '--rhombus-card-title-tracking': ['var(--type-title-medium-tracking)', 'var(--type-title-medium-tracking)'],
    '--rhombus-card-elevated-container-color': ['var(--surface-0)', 'var(--surface-container-low)'],
    '--rhombus-card-filled-container-color': ['var(--surface-1)', 'var(--surface-container-highest)'],
    '--rhombus-card-outline-color': ['var(--border)', 'var(--outline-variant)'],
    '--rhombus-tab-label-weight': ['var(--type-body-medium-weight)', 'var(--type-title-small-weight)'],
    '--rhombus-segmented-height': ['var(--control-height-md)', 'var(--control-height-md)'],
    '--rhombus-segmented-selected-container-color': ['var(--nav-active-bg)', 'var(--secondary-container)'],
    '--rhombus-segmented-selected-label-color': ['var(--nav-active-text)', 'var(--on-secondary-container)'],
    '--rhombus-tooltip-container-color': ['var(--tooltip-bg)', 'var(--inverse-surface)'],
    '--rhombus-tooltip-label-color': ['var(--tooltip-text)', 'var(--inverse-on-surface)'],
    '--rhombus-menu-container-color': ['var(--surface-0)', 'var(--surface-container)'],
    '--rhombus-progress-track-color': ['var(--surface-2)', 'var(--secondary-container)'],
    '--rhombus-divider-color': ['var(--border)', 'var(--outline-variant)'],
    '--rhombus-button-hover-shadow': ['var(--shadow-sm)', 'none'],
    '--rhombus-button-disabled-opacity': ['0.4', '1'],
    '--rhombus-button-height-lg': ['var(--control-height-lg)', 'var(--field-height)'],
    '--rhombus-button-label-size-sm': ['0.8125rem', 'var(--type-label-large-size)'],
    '--rhombus-button-padding-block-lg': ['0.625rem', 'var(--space-2)'],
    '--rhombus-icon-button-color': ['var(--text-accent)', 'var(--on-surface-variant)'],
    '--rhombus-bottom-nav-height': ['2.75rem', '4rem'],
    '--rhombus-bottom-nav-container-color': ['var(--surface-1)', 'var(--surface-container)'],
    '--rhombus-bottom-nav-divider-width': ['var(--border-width)', '0'],
    '--rhombus-bottom-nav-item-gap': ['0.125rem', 'var(--space-1)'],
    '--rhombus-bottom-nav-item-padding-block': ['0.375rem', '0'],
    '--rhombus-bottom-nav-item-color': ['var(--text-secondary)', 'var(--on-surface-variant)'],
    '--rhombus-bottom-nav-active-color': ['var(--nav-active-text)', 'var(--secondary)'],
    '--rhombus-bottom-nav-indicator-color': ['var(--nav-active-bg)', 'var(--secondary)'],
    '--rhombus-bottom-nav-indicator-icon-color': ['var(--nav-active-text)', 'var(--on-secondary)'],
    '--rhombus-bottom-nav-indicator-padding-block': ['0.125rem', 'var(--space-1)'],
    '--rhombus-bottom-nav-indicator-padding-inline': ['0.875rem', 'var(--space-5)'],
    '--rhombus-bottom-nav-label-size': ['0.6875rem', 'var(--type-label-medium-size)'],
    '--rhombus-bottom-nav-label-line-height': ['1', 'var(--type-label-medium-line-height)'],
    '--rhombus-bottom-nav-label-weight': ['initial', 'var(--type-label-medium-weight)'],
    '--rhombus-bottom-nav-label-tracking': ['initial', 'var(--type-label-medium-tracking)'],
    '--rhombus-sheet-container-color': ['var(--surface-0)', 'var(--surface-container-low)'],
    '--rhombus-sheet-divider-width': ['var(--border-width)', '0'],
    '--rhombus-sheet-bottom-shape': ['0', 'var(--radius-xl)'],
    '--rhombus-sheet-bottom-max-width': ['100vw', '40rem'],
    '--rhombus-sheet-handle-display': ['none', 'block'],
    '--rhombus-sheet-handle-color': ['color-mix(in srgb, var(--text-secondary) 40%, transparent)', 'color-mix(in srgb, var(--on-surface-variant) 40%, transparent)'],
    '--rhombus-sheet-title-size': ['1.125rem', 'var(--type-title-large-size)'],
    '--rhombus-sheet-title-line-height': ['1.3', 'var(--type-title-large-line-height)'],
    '--rhombus-sheet-title-weight': ['600', 'var(--type-title-large-weight)'],
    '--rhombus-sheet-title-tracking': ['initial', 'var(--type-title-large-tracking)'],
    '--rhombus-sheet-actions-gap': ['var(--space-3)', 'var(--space-2)'],
    '--rhombus-page-header-divider-width': ['var(--border-width)', '0'],
    '--rhombus-page-header-margin-bottom': ['var(--space-10)', 'var(--space-4)'],
    '--rhombus-page-header-title-size': ['1.75rem', 'var(--type-headline-medium-size)'],
    '--rhombus-page-header-title-line-height': ['1.2', 'var(--type-headline-medium-line-height)'],
    '--rhombus-page-header-title-weight': ['600', 'var(--type-headline-medium-weight)'],
    '--rhombus-page-header-title-tracking': ['-0.025em', 'var(--type-headline-medium-tracking)'],
    '--rhombus-page-header-description-size': ['1rem', 'var(--type-body-large-size)'],
    '--rhombus-page-header-description-line-height': ['1.6', 'var(--type-body-large-line-height)'],
    '--rhombus-page-header-description-weight': ['initial', 'var(--type-body-large-weight)'],
    '--rhombus-page-header-description-tracking': ['initial', 'var(--type-body-large-tracking)'],
    '--rhombus-alert-shape': ['var(--radius-lg)', 'var(--radius-md)'],
    '--rhombus-alert-stripe-width': ['calc(var(--border-width) * 3)', '0'],
    '--rhombus-alert-error-container-color': ['var(--toast-error-bg)', 'var(--error-container)'],
    '--rhombus-alert-error-label-color': ['var(--toast-error-text)', 'var(--on-error-container)'],
    '--rhombus-alert-text-size': ['0.875rem', 'var(--type-body-medium-size)'],
    '--rhombus-alert-text-line-height': ['1.5', 'var(--type-body-medium-line-height)'],
    '--rhombus-alert-text-weight': ['initial', 'var(--type-body-medium-weight)'],
    '--rhombus-alert-text-tracking': ['initial', 'var(--type-body-medium-tracking)'],
    '--rhombus-alert-title-size': ['0.875rem', 'var(--type-title-small-size)'],
    '--rhombus-alert-title-line-height': ['1.5', 'var(--type-title-small-line-height)'],
    '--rhombus-alert-title-weight': ['600', 'var(--type-title-small-weight)'],
    '--rhombus-alert-title-tracking': ['initial', 'var(--type-title-small-tracking)'],
    '--rhombus-alert-title-spacing': ['0.15rem', 'var(--space-1)'],
    '--rhombus-segmented-shape': ['var(--radius-xl)', 'var(--radius-full)'],
    '--rhombus-segmented-label-color': ['var(--text-secondary)', 'var(--text-primary)'],
    '--rhombus-segmented-outline-color': ['var(--border)', 'var(--border-strong)'],
    '--rhombus-segmented-label-size-sm': ['0.8125rem', 'var(--type-label-large-size)'],
    '--rhombus-segmented-group-label-size': ['0.8125rem', 'var(--type-label-large-size)'],
    '--rhombus-segmented-group-label-spacing': ['0.375rem', 'var(--space-2)'],
    '--rhombus-segmented-icon-gap': ['0.375rem', 'var(--space-2)'],
    '--rhombus-tag-label-md-size': ['0.75rem', 'var(--type-label-medium-size)'],
    '--rhombus-tag-label-md-line-height': ['1', 'var(--type-label-medium-line-height)'],
    '--rhombus-tag-label-md-weight': ['600', 'var(--type-label-medium-weight)'],
    '--rhombus-tag-label-md-tracking': ['initial', 'var(--type-label-medium-tracking)'],
    '--rhombus-tag-label-sm-size': ['0.6875rem', 'var(--type-label-small-size)'],
    '--rhombus-tag-label-sm-line-height': ['1', 'var(--type-label-small-line-height)'],
    '--rhombus-tag-label-sm-weight': ['600', 'var(--type-label-small-weight)'],
    '--rhombus-tag-label-sm-tracking': ['initial', 'var(--type-label-small-tracking)'],
    '--rhombus-tag-padding-inline-md': ['0.625rem', 'var(--space-3)'],
    '--rhombus-tag-padding-block-sm': ['0.125rem', '0'],
    '--rhombus-nav-list-item-shape': ['var(--radius-md)', 'var(--radius-full)'],
    '--rhombus-nav-list-item-gap': ['0.625rem', 'var(--space-3)'],
    '--rhombus-nav-list-active-container-color': ['var(--nav-active-bg)', 'var(--secondary-container)'],
    '--rhombus-nav-list-active-label-color': ['var(--nav-active-text)', 'var(--on-secondary-container)'],
    '--rhombus-nav-list-active-weight': ['600', 'var(--type-label-large-weight)'],
    '--rhombus-nav-list-item-size': ['0.875rem', 'var(--type-label-large-size)'],
    '--rhombus-nav-list-item-line-height': ['1.25', 'var(--type-label-large-line-height)'],
    '--rhombus-nav-list-item-weight': ['initial', 'var(--type-label-large-weight)'],
    '--rhombus-nav-list-item-tracking': ['initial', 'var(--type-label-large-tracking)'],
    '--rhombus-nav-list-heading-size': ['0.6875rem', 'var(--type-title-small-size)'],
    '--rhombus-nav-list-heading-line-height': ['initial', 'var(--type-title-small-line-height)'],
    '--rhombus-nav-list-heading-weight': ['600', 'var(--type-title-small-weight)'],
    '--rhombus-nav-list-heading-tracking': ['0.08em', 'var(--type-title-small-tracking)'],
    '--rhombus-nav-list-heading-transform': ['uppercase', 'none'],
    '--rhombus-nav-list-heading-color': ['var(--text-secondary)', 'var(--text-accent)'],
    '--rhombus-nav-list-badge-size': ['0.6875rem', 'var(--type-label-small-size)'],
    '--rhombus-nav-list-badge-line-height': ['1', 'var(--type-label-small-line-height)'],
    '--rhombus-nav-list-badge-weight': ['600', 'var(--type-label-small-weight)'],
    '--rhombus-nav-list-badge-tracking': ['initial', 'var(--type-label-small-tracking)'],
    '--rhombus-segmented-group-label-line-height': ['initial', 'var(--type-label-large-line-height)'],
    '--rhombus-segmented-group-label-weight': ['500', 'var(--type-label-large-weight)'],
    '--rhombus-segmented-group-label-tracking': ['initial', 'var(--type-label-large-tracking)'],
    '--rhombus-menu-trigger-border-width': ['var(--border-width)', '0'],
    '--rhombus-menu-trigger-shape': ['var(--radius-lg)', 'var(--radius-full)'],
    '--rhombus-menu-trigger-icon-gap': ['0.375rem', 'var(--space-2)'],
    '--rhombus-menu-trigger-padding-block': ['0.4rem', 'calc((var(--control-height-md) - var(--type-label-large-line-height)) / 2)'],
    '--rhombus-menu-trigger-label-size': ['0.875rem', 'var(--type-label-large-size)'],
    '--rhombus-menu-trigger-label-line-height': ['initial', 'var(--type-label-large-line-height)'],
    '--rhombus-menu-trigger-label-weight': ['initial', 'var(--type-label-large-weight)'],
    '--rhombus-menu-trigger-label-tracking': ['initial', 'var(--type-label-large-tracking)'],
    '--rhombus-menu-icon-trigger-size': ['2.25rem', 'var(--control-height-md)'],
    '--rhombus-selection-list-label-size': ['0.8125rem', 'var(--type-title-small-size)'],
    '--rhombus-selection-list-label-line-height': ['initial', 'var(--type-title-small-line-height)'],
    '--rhombus-selection-list-label-weight': ['600', 'var(--type-title-small-weight)'],
    '--rhombus-selection-list-label-tracking': ['0.02em', 'var(--type-title-small-tracking)'],
    '--rhombus-selection-list-label-transform': ['uppercase', 'none'],
    '--rhombus-dialog-title-spacing': ['var(--space-3)', 'var(--space-4)'],
    '--rhombus-dialog-supporting-text-size': ['0.875rem', 'var(--type-body-medium-size)'],
    '--rhombus-dialog-supporting-text-line-height': ['1.6', 'var(--type-body-medium-line-height)'],
    '--rhombus-dialog-supporting-text-weight': ['initial', 'var(--type-body-medium-weight)'],
    '--rhombus-dialog-supporting-text-tracking': ['initial', 'var(--type-body-medium-tracking)'],
    '--rhombus-dialog-actions-gap': ['var(--space-3)', 'var(--space-2)'],
    '--rhombus-divider-label-size': ['0.8125rem', 'var(--type-label-medium-size)'],
    '--rhombus-divider-label-line-height': ['1', 'var(--type-label-medium-line-height)'],
    '--rhombus-divider-label-weight': ['500', 'var(--type-label-medium-weight)'],
    '--rhombus-divider-label-tracking': ['initial', 'var(--type-label-medium-tracking)'],
    '--rhombus-empty-state-icon-color': ['var(--text-disabled)', 'var(--on-surface-variant)'],
    '--rhombus-empty-state-heading-size': ['0.875rem', 'var(--type-title-small-size)'],
    '--rhombus-empty-state-heading-line-height': ['initial', 'var(--type-title-small-line-height)'],
    '--rhombus-empty-state-heading-weight': ['500', 'var(--type-title-small-weight)'],
    '--rhombus-empty-state-heading-tracking': ['initial', 'var(--type-title-small-tracking)'],
    '--rhombus-empty-state-body-size': ['0.8125rem', 'var(--type-body-medium-size)'],
    '--rhombus-empty-state-body-line-height': ['1.5', 'var(--type-body-medium-line-height)'],
    '--rhombus-empty-state-body-weight': ['initial', 'var(--type-body-medium-weight)'],
    '--rhombus-empty-state-body-tracking': ['initial', 'var(--type-body-medium-tracking)'],
    '--rhombus-breadcrumbs-text-size': ['0.875rem', 'var(--type-body-medium-size)'],
    '--rhombus-breadcrumbs-text-line-height': ['initial', 'var(--type-body-medium-line-height)'],
    '--rhombus-breadcrumbs-text-weight': ['initial', 'var(--type-body-medium-weight)'],
    '--rhombus-breadcrumbs-text-tracking': ['initial', 'var(--type-body-medium-tracking)'],
    '--rhombus-accordion-title-size': ['initial', 'var(--type-title-medium-size)'],
    '--rhombus-accordion-title-line-height': ['initial', 'var(--type-title-medium-line-height)'],
    '--rhombus-accordion-title-weight': ['600', 'var(--type-title-medium-weight)'],
    '--rhombus-accordion-title-tracking': ['initial', 'var(--type-title-medium-tracking)'],
    '--rhombus-accordion-description-size': ['0.8125rem', 'var(--type-body-medium-size)'],
    '--rhombus-accordion-description-line-height': ['initial', 'var(--type-body-medium-line-height)'],
    '--rhombus-accordion-description-weight': ['initial', 'var(--type-body-medium-weight)'],
    '--rhombus-accordion-description-tracking': ['initial', 'var(--type-body-medium-tracking)'],
    '--rhombus-accordion-content-size': ['initial', 'var(--type-body-large-size)'],
    '--rhombus-accordion-content-line-height': ['1.6', 'var(--type-body-large-line-height)'],
    '--rhombus-accordion-content-weight': ['initial', 'var(--type-body-large-weight)'],
    '--rhombus-accordion-content-tracking': ['initial', 'var(--type-body-large-tracking)'],
  };

  const SLOTS = BASE.filter((n) => n.startsWith('--rhombus-'));

  it('BASE carries exactly the 38 system and 172 component slots', () => {
    expect(Object.keys(SYS_CLASSIC)).toHaveLength(38);
    expect(Object.keys(COMPONENT)).toHaveLength(172);
    expect([...SLOTS].sort()).toEqual([...Object.keys(SYS_CLASSIC), ...Object.keys(COMPONENT)].sort());
  });

  it('every system slot defaults to the bridge value it replaces', () => {
    for (const [name, value] of Object.entries(SYS_CLASSIC)) {
      expect([name, baseDefaults[name as BaseTokenName]]).toEqual([name, value]);
    }
  });

  it('every component slot defaults to today and carries its m3 value', () => {
    for (const [name, [classic, m3]] of Object.entries(COMPONENT)) {
      expect([name, baseDefaults[name as BaseTokenName]]).toEqual([name, classic]);
      expect([name, slotM3[name as BaseTokenName]]).toEqual([name, m3]);
    }
  });
});

describe('m3 profile', () => {
  const PACKS = { 'rhombus-light': rhombusLight, 'rhombus-dark': rhombusDark } as const;
  const SURFACES = ['--bg', '--surface-0', '--surface-1', '--surface-2', '--surface-3'] as const;

  it('the root block carries every slot m3 value, and the primary pair only per theme', () => {
    for (const [name, value] of Object.entries(slotM3)) {
      expect([name, m3Profile.root[name as BaseTokenName]]).toEqual([name, value]);
    }
    expect(m3Profile.root).not.toHaveProperty('--rhombus-sys-primary');
    expect(m3Profile.root).not.toHaveProperty('--rhombus-sys-on-primary');
  });

  it('ink stays the same in light and dark', () => {
    const ink = (['rhombus-light', 'rhombus-dark'] as const).map((packName) => {
      const values: Record<string, string> = { ...PACKS[packName], ...m3Profile.themes[packName] };
      return [values['--ink-surface'], values['--ink-on-surface']];
    });
    expect(ink[0]).toEqual(ink[1]);
  });

  for (const [packName, pack] of Object.entries(PACKS)) {
    const block = m3Profile.themes[packName as keyof typeof PACKS] as Record<string, string>;
    const values: Record<string, string> = { ...baseDefaults, ...pack, ...m3Profile.root, ...block };
    // What a name comes to, in the order the blocks win: the profile, then the pack,
    // then the base default.
    const resolve = (name: string): string => {
      const value = values[name];
      const ref = /^var\((--[\w-]+)\)$/.exec(value);
      return ref ? resolve(ref[1]) : value;
    };

    /** The pairs that fall short, so a failure names them. */
    const tooFaint = (names: string[], surfaces: readonly string[], needed: number): string[] =>
      surfaces.flatMap((surface) =>
        names
          .map((name) => ({ name, ratio: contrast(resolve(name), resolve(surface)) }))
          .filter(({ ratio }) => ratio < needed)
          .map(({ name, ratio }) => `${name} on ${surface} is ${ratio.toFixed(2)}:1`),
      );

    it(`${packName}: text clears 4.5:1, and lines 3:1, on every surface`, () => {
      expect(tooFaint(['--text-primary', '--text-secondary', '--text-muted', '--error'], SURFACES, 4.5)).toEqual([]);
      expect(tooFaint(['--border-strong', '--focus-border'], SURFACES, 3)).toEqual([]);
    });

    it(`${packName}: text clears 4.5:1 on the container it belongs to`, () => {
      const pairs = [
        ['--tooltip-text', '--tooltip-bg'],
        ['--toast-info-text', '--toast-info-bg'],
        ['--status-archived-text', '--status-archived-bg'],
        ['--ink-on-surface', '--ink-surface'],
        ['--code-comment', '--surface-0'],
        ['--code-punctuation', '--surface-0'],
        ['--rhombus-sys-on-error', '--error'],
      ];
      expect(pairs.flatMap(([text, container]) => tooFaint([text], [container], 4.5))).toEqual([]);
    });

    // Slate is classic's neutral. A name the retint misses keeps it, and turns up as
    // a cold grey next to M3's warm ones.
    it(`${packName}: leaves none of classic's slate behind`, () => {
      const greys: string[] = Object.values(slate);
      expect(Object.keys(pack).filter((name) => greys.includes(resolve(name)))).toEqual([]);
    });

    it(`${packName}: on-primary clears 4.5:1 on primary, and primary clears 4.5:1 as text`, () => {
      const primary = resolve('--rhombus-sys-primary');
      expect(primary).toMatch(/^#[0-9a-f]{6}$/);
      expect(contrast(resolve('--rhombus-sys-on-primary'), primary)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(primary, resolve('--bg'))).toBeGreaterThanOrEqual(4.5);
    });
  }
});
