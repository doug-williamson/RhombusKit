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
 * Set the app-wide visual profile once at bootstrap.
 *
 * ```ts
 * bootstrapApplication(App, {
 *   providers: [provideRhombusProfile('m3')],
 * });
 * ```
 *
 * `'m3'` writes `data-profile="m3"` on `<html>`, which switches on the Material 3
 * blocks that ship in the default `@rhombuskit/tokens` CSS: no extra import.
 * `'classic'` (or omitting the provider) writes nothing, so the app renders as
 * before. Switch at runtime through `RhombusProfileService.profile`.
 *
 * Register it in `bootstrapApplication`'s providers. In a route's providers it
 * is ignored (the profile is one attribute on `<html>`) and a dev-mode warning
 * fires. To preview the profile on part of a page, set `data-profile="m3"` on
 * `<html>` yourself; the blocks are keyed to the root.
 *
 * Material-backed components pick up the profile through the opt-in bridge
 * mixin (`@include rhombus.material-bridge()`), like density.
 */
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
