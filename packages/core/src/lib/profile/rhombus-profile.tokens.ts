import { InjectionToken } from '@angular/core';
import type { RhombusProfile } from './profile.types';

/**
 * The bootstrap profile, or `null` when `provideRhombusProfile()` was never
 * called.
 *
 * Caller-trusted, like `RHOMBUS_DENSITY`. Without the provider, components that
 * vary by profile still build the service; `null` tells it to adopt whatever
 * `data-profile` the page already carries and leave `<html>` untouched.
 */
export const RHOMBUS_PROFILE = new InjectionToken<RhombusProfile | null>('RHOMBUS_PROFILE', {
  providedIn: 'root',
  factory: () => null,
});
