import {
  DOCUMENT,
  Injectable,
  effect,
  inject,
  signal,
  type WritableSignal,
} from '@angular/core';
import { RHOMBUS_PROFILE } from './rhombus-profile.tokens';
import type { RhombusProfile } from './profile.types';

/** The attribute the profile is published on. Public so tests and docs share one spelling. */
export const PROFILE_ATTRIBUTE = 'data-profile';

/**
 * Switches an app between Material 3 and Classic while it runs: set `profile`.
 *
 * It publishes the profile on `<html>`: `data-profile="m3"` for `'m3'`, no
 * attribute for `'classic'`.
 *
 * Constructed **eagerly** by `provideRhombusProfile()`'s environment
 * initializer, for the same reason as `RhombusDensityService`: a root service
 * nobody injects is never built. Components that vary by profile inject it and
 * read `profile()`, which also carries runtime switches.
 *
 * Without the provider those components build it instead. It then adopts the
 * page's own `data-profile` (set by hand or by a pre-paint script) and writes
 * nothing until `profile` is set to a different value.
 *
 * Writes through the injected document on the server too, so prerendered HTML
 * carries the bootstrap profile and hydration's identical write is a no-op.
 *
 * @deprecated 2.0 removes Classic, so there will be nothing to switch. Use
 * `provideRhombusProfile('m3')`.
 */
@Injectable({ providedIn: 'root' })
export class RhombusProfileService {
  /** The DOM to write to. Injected, never the `document` global (prerender). */
  private readonly document = inject(DOCUMENT);

  /** The bootstrap profile; `null` when no provider ran. */
  private readonly provided = inject(RHOMBUS_PROFILE);

  /** Live profile. Writable: set it to switch at runtime. */
  readonly profile: WritableSignal<RhombusProfile> = signal(this.provided ?? this.readPage());

  constructor() {
    // Synchronous first write, so a prerendered document does not depend on
    // effect scheduling; the effect carries only later changes. Unprovided,
    // the page already shows the adopted value, so there is nothing to write.
    if (this.provided !== null) this.apply(this.profile());
    let applied = this.profile();
    effect(() => {
      const profile = this.profile();
      if (profile === applied) return;
      applied = profile;
      this.apply(profile);
    });
  }

  private readPage(): RhombusProfile {
    const value = this.document.documentElement.getAttribute(PROFILE_ATTRIBUTE);
    return value === 'm3' ? 'm3' : 'classic';
  }

  private apply(profile: RhombusProfile): void {
    const root = this.document.documentElement;
    // Classic is the absence of the attribute: no profile block matches, and
    // the base-tier defaults apply unchanged.
    if (profile === 'classic') root.removeAttribute(PROFILE_ATTRIBUTE);
    else root.setAttribute(PROFILE_ATTRIBUTE, profile);
  }
}
