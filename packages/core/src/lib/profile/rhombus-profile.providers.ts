import {
  inject,
  isDevMode,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  type EnvironmentProviders,
} from '@angular/core';
import { RHOMBUS_PROFILE } from './rhombus-profile.tokens';
import { RhombusProfileService } from './rhombus-profile.service';
import type { RhombusProfile } from './profile.types';

/**
 * Give the app the Material 3 look. Call it once, at bootstrap; `ng add` does it for you.
 *
 * ```ts
 * bootstrapApplication(App, {
 *   providers: [provideRhombusProfile('m3')],
 * });
 * ```
 *
 * It writes `data-profile="m3"` on `<html>`, which switches on the Material 3 blocks that
 * ship in the default `@rhombuskit/tokens` CSS: no extra import. Without it, an app has
 * Classic, the look RhombusKit started with. Classic goes in 2.0: M3 is then the only
 * look, and `ng update` removes this call.
 *
 * Register it in `bootstrapApplication`'s providers. In a route's providers it
 * is ignored (the profile is one attribute on `<html>`) and a dev-mode warning
 * fires. The profile is page-wide: its blocks are keyed to `data-profile` on
 * `<html>`, so it cannot apply to part of a page.
 *
 * Material-backed components pick up the profile through the opt-in bridge
 * mixin (`@include rhombus.material-bridge()`), like density.
 */
export function provideRhombusProfile(profile: 'm3'): EnvironmentProviders;
/**
 * Keep the Classic look, or start from a choice you stored.
 *
 * @deprecated 2.0 removes Classic. Pass `'m3'`.
 */
export function provideRhombusProfile(profile: RhombusProfile): EnvironmentProviders;
export function provideRhombusProfile(profile: RhombusProfile): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: RHOMBUS_PROFILE, useValue: profile },
    // Root services are built lazily: without this initializer nothing injects
    // the service and the attribute is never written. It runs when the
    // environment injector is created, on the server too.
    provideEnvironmentInitializer(() => {
      const service = inject(RhombusProfileService);
      if (isDevMode() && inject(RHOMBUS_PROFILE) !== service.profile()) {
        // The token resolved in the injector the provider was registered in;
        // the service was seeded from the root injector. A mismatch is the
        // silently-ignored child-injector registration.
        console.warn(
          '[RhombusKit] provideRhombusProfile() was registered in a child ' +
            'injector (a route, or a lazily-created environment injector) ' +
            'and has been ignored. Register it at bootstrap.'
        );
      }
    }),
  ]);
}
