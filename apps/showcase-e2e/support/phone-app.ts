import type { Page } from '@playwright/test';

/** Goes to one of the tabs in apps/phone's bottom bar. */
export const openTab = (page: Page, name: 'Buttons' | 'Fields' | 'Lists' | 'Overlays') =>
  page.getByRole('navigation').getByRole('button', { name }).tap();
