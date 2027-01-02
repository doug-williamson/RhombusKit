import type { BaseTokenName, SemanticTokenName } from '../../types';
import { violet } from '../primitives';
import { m3Scheme } from '../m3/scheme.generated';
import { slotM3 } from '../slots';

/** A profile block: base-tier slots, CONTRACT names (the retint) or motion primitives. */
export type ProfileBlock = Partial<Record<BaseTokenName | SemanticTokenName | `--motion-${string}`, string>>;

type Scheme = (typeof m3Scheme)['light' | 'dark'];

/**
 * M3 motion. Easing curves take M3's values; `--motion-ease-emphasized` takes
 * the emphasized-decelerate curve (M3's enter curve), and the legacy
 * `decelerate` / `accelerate` names follow the standard ones. Durations round
 * to the nearest M3 step.
 */
const m3Motion = {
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
} satisfies ProfileBlock;

/**
 * The retint: CONTRACT's neutral names, and the error pair, take the role that plays
 * the same part in the generated M3 scheme, so every component that reads them picks
 * it up without a slot of its own. A neutral left out keeps classic's cold slate,
 * which contract.spec.ts catches. Brand and status tints stay the pack's.
 */
function retint(scheme: Scheme): ProfileBlock {
  return {
    '--bg': scheme.surface,
    '--bg-subtle': scheme.surfaceContainerLow,
    '--surface-0': scheme.surfaceContainerLow,
    '--surface-1': scheme.surfaceContainer,
    '--surface-2': scheme.surfaceContainerHigh,
    '--surface-3': scheme.surfaceContainerHighest,
    '--border': scheme.outlineVariant,
    '--border-strong': scheme.outline,
    '--text-primary': scheme.onSurface,
    '--text-secondary': scheme.onSurfaceVariant,
    // M3 has no third, fainter text colour. Light's outline misses 4.5:1 everywhere.
    '--text-muted': scheme.onSurfaceVariant,
    '--text-disabled': `color-mix(in srgb, ${scheme.onSurface} 38%, transparent)`,
    '--code-comment': scheme.onSurfaceVariant,
    '--code-punctuation': scheme.onSurfaceVariant,

    '--error': scheme.error,
    '--rhombus-sys-on-error': scheme.onError,

    '--switch-track-off': scheme.surfaceContainerHighest,
    '--tooltip-bg': scheme.inverseSurface,
    '--tooltip-text': scheme.inverseOnSurface,
    '--toast-info-bg': scheme.surfaceContainerHigh,
    '--toast-info-text': scheme.onSurface,
    '--status-archived-bg': scheme.surfaceContainerHigh,
    '--status-archived-text': scheme.onSurfaceVariant,

    // Ink doesn't follow the theme, so both take it from the same scheme.
    '--ink-surface': m3Scheme.light.onSurface,
    '--ink-on-surface': m3Scheme.light.inverseOnSurface,
  };
}

/**
 * The m3 profile, switched on by `data-profile="m3"` on `<html>`.
 *
 * - `root`: every slot's m3 value and M3 motion. Emitted at
 *   `:root[data-profile='m3'], :root[data-profile='m3'] [data-theme]`, so it
 *   also beats the base block's classic defaults on nested theme scopes.
 * - `themes`: per RhombusKit pack, the retint plus the primary pair.
 *   Primary stays brand violet: light keeps the button and its label token (a
 *   consumer who retints both keeps a legible filled button);
 *   dark uses `--text-accent` (violet-400) with violet-950, because violet-600
 *   fails as text and as a track on dark containers.
 */
export const m3Profile: { root: ProfileBlock; themes: Record<'rhombus-light' | 'rhombus-dark', ProfileBlock> } = {
  root: { ...slotM3, ...m3Motion },
  themes: {
    'rhombus-light': {
      ...retint(m3Scheme.light),
      '--rhombus-sys-primary': 'var(--btn-primary-bg)',
      '--rhombus-sys-on-primary': 'var(--btn-primary-text)',
    },
    'rhombus-dark': {
      ...retint(m3Scheme.dark),
      '--rhombus-sys-primary': 'var(--text-accent)',
      '--rhombus-sys-on-primary': violet[950],
      // Light's is a violet. Dark's is as neutral as its --text-primary.
      '--nav-active-text': m3Scheme.dark.onSurface,
    },
  },
};
