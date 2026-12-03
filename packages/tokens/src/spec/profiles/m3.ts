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
 * The neutral retint: CONTRACT's neutral names take the M3 surface and outline
 * roles of the same generated scheme, so every component that reads them picks
 * up the tonal neutrals without a slot of its own.
 */
function retint(scheme: Scheme): ProfileBlock {
  return {
    '--bg': scheme.surface,
    '--surface-0': scheme.surfaceContainerLow,
    '--surface-1': scheme.surfaceContainer,
    '--surface-2': scheme.surfaceContainerHigh,
    '--surface-3': scheme.surfaceContainerHighest,
    '--border': scheme.outlineVariant,
    '--border-strong': scheme.outline,
    '--text-primary': scheme.onSurface,
    '--text-secondary': scheme.onSurfaceVariant,
  };
}

/**
 * The m3 profile, switched on by `data-profile="m3"` on `<html>`.
 *
 * - `root`: every slot's m3 value and M3 motion. Emitted at
 *   `:root[data-profile='m3'], :root[data-profile='m3'] [data-theme]`, so it
 *   also beats the base block's classic defaults on nested theme scopes.
 * - `themes`: per RhombusKit pack, the neutral retint plus the primary pair.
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
    },
  },
};
