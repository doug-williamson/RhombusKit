/**
 * App-wide visual profile.
 *
 * `'classic'` is RhombusKit's own look, and the default. `'m3'` restyles the
 * kit toward Material 3: slot tokens take their M3 values (button and field
 * shapes, dialog and card text, tooltip and menu colours), motion takes M3's
 * curves and durations, and the RhombusKit packs' neutrals and error red take
 * M3's tones. All of it is CSS in `@rhombuskit/tokens`, switched on by
 * `data-profile="m3"` on `<html>`.
 */
export type RhombusProfile = 'classic' | 'm3';
