import { InjectionToken } from '@angular/core';
import type { RhombusProfile } from './profile.types';

/**
 * The bootstrap profile.
 *
 * Caller-trusted, like `RHOMBUS_DENSITY`. The factory default means an app that
 * never calls `provideRhombusProfile()` resolves `'classic'`; nothing constructs
 * the service in that case, so `<html>` is left untouched.
 */
export const RHOMBUS_PROFILE = new InjectionToken<RhombusProfile>('RHOMBUS_PROFILE', {
  providedIn: 'root',
  factory: () => 'classic',
});
