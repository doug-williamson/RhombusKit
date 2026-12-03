import type { BaseTokenName } from '../../types';
import type { m3Scheme } from './scheme.generated';

type Scheme = (typeof m3Scheme)['light' | 'dark'];

/** Generated scheme key → base-tier role name, for the 24 BASE colour roles. */
const ROLE_NAMES = {
  primaryContainer: '--primary-container',
  onPrimaryContainer: '--on-primary-container',
  secondary: '--secondary',
  onSecondary: '--on-secondary',
  secondaryContainer: '--secondary-container',
  onSecondaryContainer: '--on-secondary-container',
  tertiary: '--tertiary',
  onTertiary: '--on-tertiary',
  tertiaryContainer: '--tertiary-container',
  onTertiaryContainer: '--on-tertiary-container',
  errorContainer: '--error-container',
  onErrorContainer: '--on-error-container',
  surfaceContainerLowest: '--surface-container-lowest',
  surfaceContainerLow: '--surface-container-low',
  surfaceContainer: '--surface-container',
  surfaceContainerHigh: '--surface-container-high',
  surfaceContainerHighest: '--surface-container-highest',
  surfaceDim: '--surface-dim',
  surfaceBright: '--surface-bright',
  onSurfaceVariant: '--on-surface-variant',
  outlineVariant: '--outline-variant',
  inverseSurface: '--inverse-surface',
  inverseOnSurface: '--inverse-on-surface',
  inversePrimary: '--inverse-primary',
} as const satisfies Partial<Record<keyof Scheme, BaseTokenName>>;

/** The 24 M3 colour roles of one generated scheme, keyed by token name. */
export function m3Roles(scheme: Scheme): Partial<Record<BaseTokenName, string>> {
  return Object.fromEntries(
    Object.entries(ROLE_NAMES).map(([key, name]) => [name, scheme[key as keyof typeof ROLE_NAMES]]),
  );
}
