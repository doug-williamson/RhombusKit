import { expect, type Page } from '@playwright/test';

/** Goes to one of the tabs in apps/phone's bottom bar. */
export const openTab = (page: Page, name: 'Buttons' | 'Fields' | 'Lists' | 'Overlays' | 'More') =>
  page.getByRole('navigation').getByRole('button', { name }).tap();

/** Opens its bottom sheet, and waits for it to stop moving. */
export async function openSheet(page: Page): Promise<void> {
  await openTab(page, 'Overlays');
  await page.getByRole('button', { name: 'Open sheet' }).tap();
  await expect(page.locator('.cdk-dialog-container')).toHaveCSS('transform', 'none');
}
