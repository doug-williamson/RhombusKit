import { test, expect } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 } });

// On a phone the comparison is wider than the page, and its box scrolls on its own.
test('the comparison table scrolls by keyboard', async ({ page }) => {
  await page.goto('/migrate', { waitUntil: 'networkidle' });
  const table = page.getByRole('region', { name: 'How RhombusKit compares' });
  const scrolled = () => table.evaluate((el) => el.scrollLeft);

  // Chromium makes any scrolling box a tab stop. Safari needs to be told.
  await expect(table).toHaveAttribute('tabindex', '0');
  await page.getByRole('checkbox', { name: 'Collections (CDK)' }).focus();
  await page.keyboard.press('Tab');
  await expect(table).toBeFocused();
  await expect(table).toHaveCSS('outline-style', 'solid');

  expect(await scrolled()).toBe(0);
  await page.keyboard.press('ArrowRight');
  await expect.poll(scrolled).toBeGreaterThan(0);
});
