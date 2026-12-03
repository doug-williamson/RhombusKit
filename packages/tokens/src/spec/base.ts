import type { BaseTokenName } from '../types';

/**
 * Base-tier defaults: one value for every `BASE` name.
 *
 * Emitted at `:where(:root, [data-theme])` (specificity 0), so any pack's
 * `[data-theme="…"]` block overrides them, and a default written in terms of
 * CONTRACT names resolves against the nearest theme scope. Third-party packs
 * get every base name for free; the RhombusKit packs override the ones whose
 * derived default isn't good enough (see `rhombusLightBase` / `rhombusDarkBase`).
 */
export const baseDefaults: Record<BaseTokenName, string> = {
  '--scrim': 'rgb(0 0 0 / 32%)',
};
