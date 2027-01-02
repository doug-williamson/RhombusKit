import type { Page } from '@playwright/test';

export interface Look {
  name: string;
  theme: string;
  profile: 'm3' | null;
}

/** Both profiles, light and dark. */
export const LOOKS = [
  { name: 'm3-light', theme: 'rhombus-light', profile: 'm3' },
  { name: 'm3-dark', theme: 'rhombus-dark', profile: 'm3' },
  { name: 'classic-light', theme: 'rhombus-light', profile: null },
  { name: 'classic-dark', theme: 'rhombus-dark', profile: null },
] as const satisfies readonly Look[];

/** Switches in place, which saves a page load. */
export const setLook = (page: Page, look: Look): Promise<void> =>
  page.evaluate(({ theme, profile }) => {
    const html = document.documentElement;
    html.setAttribute('data-theme', theme);
    if (profile) html.setAttribute('data-profile', profile);
    else html.removeAttribute('data-profile');
  }, look);

/**
 * Switches to Classic, which the docs site never shows, for a test of it. Nothing may fade
 * into place, since what follows reads styles.
 */
export async function toClassic(page: Page): Promise<void> {
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
  await setLook(page, LOOKS[2]);
}
