import { isPlatformBrowser } from '@angular/common';
import {
  APP_BOOTSTRAP_LISTENER,
  DOCUMENT,
  InjectionToken,
  PLATFORM_ID,
  inject,
  isDevMode,
  type Provider,
} from '@angular/core';
import { PROFILE_ATTRIBUTE } from './rhombus-profile.service';
import { RHOMBUS_PROFILE } from './rhombus-profile.tokens';

/** `provideRhombusIcons()` may be called more than once; the notice shows once an app. */
const NOTICE = new InjectionToken('RHOMBUS_CLASSIC_NOTICE', {
  providedIn: 'root',
  factory: () => ({ shown: false }),
});

/**
 * In dev mode, tells an app that never chose a look that the one it has, Classic, goes in
 * 2.0. Classic is what you get by saying nothing, so a `@deprecated` tag can't reach it.
 *
 * It hangs on `provideRhombusIcons()`, which `ng add` and the README give every app.
 * Naming either look is a choice, and silences it. A unit test bootstraps no app, so it
 * never shows there.
 */
export const CLASSIC_NOTICE: Provider = {
  provide: APP_BOOTSTRAP_LISTENER,
  multi: true,
  useFactory: () => {
    const notice = inject(NOTICE);
    const chosen = inject(RHOMBUS_PROFILE) !== null;
    const html = inject(DOCUMENT).documentElement;
    const inBrowser = isPlatformBrowser(inject(PLATFORM_ID));
    return () => {
      if (!isDevMode() || !inBrowser || chosen || notice.shown) return;
      if (html.hasAttribute(PROFILE_ATTRIBUTE)) return;
      notice.shown = true;
      console.warn(
        '[RhombusKit] This app has the Classic look, which is deprecated and goes in 2.0. ' +
          "Add provideRhombusProfile('m3') to your bootstrap providers to move to Material 3, " +
          "or provideRhombusProfile('classic') to keep Classic until then. See " +
          'https://github.com/doug-williamson/RhombusKit/blob/main/docs/theming.md#moving-from-classic'
      );
    };
  },
};
