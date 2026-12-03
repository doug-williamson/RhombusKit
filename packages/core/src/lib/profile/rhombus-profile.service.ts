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
 * Publishes the app-wide profile on `<html>`: `data-profile="m3"` for `'m3'`,
 * no attribute for `'classic'`.
 *
 * Constructed **eagerly** by `provideRhombusProfile()`'s environment
 * initializer, for the same reason as `RhombusDensityService`: a root service
 * nobody injects is never built. Components that vary by profile inject it and
 * read `profile()`, which also carries runtime switches.
 *
 * Writes through the injected document on the server too, so prerendered HTML
 * carries the bootstrap profile and hydration's identical write is a no-op.
 */
@Injectable({ providedIn: 'root' })
export class RhombusProfileService {
  /** The DOM to write to. Injected, never the `document` global (prerender). */
  private readonly document = inject(DOCUMENT);

  /** Live profile. Writable: set it to switch at runtime. */
  readonly profile: WritableSignal<RhombusProfile> = signal(inject(RHOMBUS_PROFILE));

  constructor() {
    // Synchronous first write, so a prerendered document does not depend on
    // effect scheduling; the effect carries only later changes.
    this.apply(this.profile());
    effect(() => this.apply(this.profile()));
  }

  private apply(profile: RhombusProfile): void {
    const root = this.document.documentElement;
    // Classic is the absence of the attribute: no profile block matches, and
    // the base-tier defaults apply unchanged.
    if (profile === 'classic') root.removeAttribute(PROFILE_ATTRIBUTE);
    else root.setAttribute(PROFILE_ATTRIBUTE, profile);
  }
}
