import { tokens } from '@rhombuskit/tokens';

/**
 * Token values as this site renders them. M3 gives the RhombusKit packs its own greys
 * and error red, and motion its own curves and durations, so a page that prints a value
 * beside a live sample has to read it from here.
 */
const M3_ROOT: Record<string, string> = tokens.profiles.m3.root;
const M3_THEMES: Record<'rhombus-light' | 'rhombus-dark', Record<string, string>> =
  tokens.profiles.m3.themes;

const inM3 = (theme: 'rhombus-light' | 'rhombus-dark'): Record<string, string> =>
  Object.fromEntries(
    Object.entries(tokens.themes[theme]).map(([name, value]) => [
      name,
      M3_THEMES[theme][name] ?? value,
    ]),
  );

/** The light pack, by CONTRACT name (`--bg`). */
export const LIGHT = inM3('rhombus-light');

/** The dark pack, by CONTRACT name. */
export const DARK = inM3('rhombus-dark');

/** The primitives, by name without the dashes (`motion-duration-fast`). */
export const PRIMITIVES: Record<string, string> = Object.fromEntries(
  Object.entries(tokens.primitives).map(([name, value]) => [name, M3_ROOT[`--${name}`] ?? value]),
);
