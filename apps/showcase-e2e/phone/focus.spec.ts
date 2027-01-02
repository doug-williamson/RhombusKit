import { expect, test, type Page } from '@playwright/test';
import { tabThrough, walk } from '../support/focus-ring';
import { installPageTools } from '../support/page-tools';
import { openSheet, openTab } from '../support/phone-app';

/** Keyboard focus in an app built from the kit, and what a finger leaves behind. */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(installPageTools);
  await page.goto('/');
});

for (const tab of ['Buttons', 'Fields', 'Lists', 'Overlays', 'More'] as const) {
  test(`${tab}: every stop has a ring`, async ({ page }) => {
    await openTab(page, tab);
    expect(await tabThrough(page, 'app-root')).toEqual([]);
  });
}

test('the sheet: every stop has a ring, clear of the header and the footer', async ({ page }) => {
  await openSheet(page);
  expect(await tabThrough(page, 'rhombus-sheet')).toEqual([]);
  expect(await walk(page, 'rhombus-sheet', 'Shift+Tab')).toEqual([]);

  // However tall the two get.
  await page.getByRole('heading', { name: 'Edit item' }).evaluate((el) => (el.textContent = 'A longer title '.repeat(6)));
  await page.addStyleTag({ content: '[rhombusSheetActions] { display: grid; gap: 40px; }' });
  expect(await walk(page, 'rhombus-sheet', 'Tab')).toEqual([]);
  expect(await walk(page, 'rhombus-sheet', 'Shift+Tab')).toEqual([]);
});

/** Everything that shows a ring right now. A focused text field keeps its outline, which is fine. */
const rings = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('*')]
      .filter((el) => {
        const own = getComputedStyle(el);
        const material = getComputedStyle(el, '::before');
        return (
          (own.outlineStyle !== 'none' && own.opacity !== '0') ||
          (el.matches('.mat-focus-indicator') && material.content !== 'none' && material.display !== 'none')
        );
      })
      .map((el) => el.closest('[class]')?.className),
  );

test('a tap leaves no ring behind', async ({ page }) => {
  const tap = async (...[role, options]: Parameters<Page['getByRole']>) => {
    await page.getByRole(role, options).first().tap();
    // Material marks some controls as focused a moment late.
    await page.waitForTimeout(150);
    expect(await rings(page), `after tapping ${options?.name}`).toEqual([]);
  };
  await tap('button', { name: 'Filled' });
  await tap('button', { name: 'Favorite' });
  await tap('button', { name: 'Add' });
  await openTab(page, 'Fields');
  await tap('radio', { name: 'Week' });
  await tap('switch', { name: 'Notify me' });
  await tap('checkbox', { name: 'Gift wrap' });
  await tap('radio', { name: 'Store' });
  await tap('slider', { name: 'Volume' });
  await tap('option', { name: 'Blue' });
  await tap('combobox', { name: 'Size' });
  await tap('option', { name: 'Medium' });
  await tap('combobox', { name: 'City' });
  await tap('option', { name: 'London' });
  await openTab(page, 'Lists');
  await tap('option', { name: 'Airport' });
  await tap('button', { name: 'More actions' });
});

test('a long chip label is cut off inside its chip', async ({ page }) => {
  await openTab(page, 'Fields');
  const label = page.getByText('A color with a very long name');
  expect(await label.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await expect(label).toHaveCSS('overflow', 'hidden');
});
