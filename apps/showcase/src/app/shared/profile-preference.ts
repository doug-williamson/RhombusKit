import type { RhombusProfile } from '@rhombuskit/core';

/**
 * The showcase's persisted visual profile. Kept in step with the one-line
 * pre-paint script in index.html, which restores `data-profile` before first
 * paint (prerendered HTML always carries the classic profile).
 */
export const PROFILE_STORAGE_KEY = 'rhombuskit:profile';

/** The stored profile, or `'classic'` on the server, when unset, or when storage throws. */
export function readStoredProfile(): RhombusProfile {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(PROFILE_STORAGE_KEY) === 'm3'
      ? 'm3'
      : 'classic';
  } catch {
    return 'classic';
  }
}

/** Persist the profile; a storage failure (private mode, quota) only loses persistence. */
export function writeStoredProfile(profile: RhombusProfile): void {
  try {
    if (profile === 'm3') localStorage.setItem(PROFILE_STORAGE_KEY, 'm3');
    else localStorage.removeItem(PROFILE_STORAGE_KEY);
  } catch {
    // Ignore: the profile still applies for this page view.
  }
}
