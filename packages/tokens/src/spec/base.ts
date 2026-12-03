import type { BaseTokenName } from '../types';
import { slotDefaults } from './slots';

/**
 * Base-tier defaults: one value for every `BASE` name.
 *
 * Emitted at `:where(:root, [data-theme])` (specificity 0), so any pack's
 * `[data-theme="…"]` block overrides them, and a default written in terms of
 * CONTRACT names resolves against the nearest theme scope. Third-party packs
 * get every base name for free; the RhombusKit packs override the ones whose
 * derived default isn't good enough (see `rhombusLightBase` / `rhombusDarkBase`).
 *
 * The colour-role fallbacks mix CONTRACT colours with `color-mix(in oklab, …)`
 * (Safari 16.2+, Chrome 111+, Firefox 113+). Only third-party packs reach them:
 * the RhombusKit packs define every role explicitly.
 */
export const baseDefaults: Record<BaseTokenName, string> = {
  // Containers: a tint of the pack's accent over its surface.
  '--primary-container': 'color-mix(in oklab, var(--btn-primary-bg) 24%, var(--surface-0))',
  '--on-primary-container': 'var(--text-primary)',
  // Secondary is neutral, as the material-preset bridge has always mapped it.
  '--secondary': 'var(--text-secondary)',
  '--on-secondary': 'var(--bg)',
  '--secondary-container': 'color-mix(in oklab, var(--text-accent) 18%, var(--surface-1))',
  '--on-secondary-container': 'var(--text-primary)',
  '--tertiary': 'var(--text-accent)',
  '--on-tertiary': 'var(--text-on-accent)',
  '--tertiary-container': 'color-mix(in oklab, var(--text-accent) 12%, var(--surface-1))',
  '--on-tertiary-container': 'var(--text-primary)',
  // The toast error pair, not --error on --error-bg: it is the error pair every
  // pack (community ones included) is AA-gated on; --error on --error-bg is not.
  '--error-container': 'var(--toast-error-bg)',
  '--on-error-container': 'var(--toast-error-text)',

  // The five-step container ladder maps onto the pack's five background steps.
  '--surface-container-lowest': 'var(--bg)',
  '--surface-container-low': 'var(--surface-0)',
  '--surface-container': 'var(--surface-1)',
  '--surface-container-high': 'var(--surface-2)',
  '--surface-container-highest': 'var(--surface-3)',
  '--surface-dim': 'var(--surface-2)',
  '--surface-bright': 'var(--surface-0)',
  '--on-surface-variant': 'var(--text-secondary)',
  '--outline-variant': 'color-mix(in oklab, var(--border) 60%, var(--surface-0))',

  // Inverse: the pack's text colour as a surface, its background as text.
  '--inverse-surface': 'var(--text-primary)',
  '--inverse-on-surface': 'var(--bg)',
  '--inverse-primary': 'var(--border-accent)',

  // Modal backdrop: M3's scrim is plain black; the alpha is baked in.
  '--scrim': 'rgb(0 0 0 / 32%)',

  // Slot tokens: their classic values (spec/slots.ts).
  ...slotDefaults,
};
