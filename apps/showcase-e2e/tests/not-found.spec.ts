import { test, expect } from '@playwright/test';

/**
 * An address with no page. The build writes 404.html and the host sends it, so this also
 * covers the two parts a unit test can't see: that the file is there, and that it answers
 * 404 rather than 200, which is what keeps it out of search results.
 */
for (const path of ['/no-such-page', '/components/no-such-component']) {
  test(`${path} answers 404 and says so`, async ({ page }) => {
    const response = await page.goto(path, { waitUntil: 'networkidle' });
    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle('Page not found · RhombusKit');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');

    await page.getByRole('link', { name: 'Go to the home page' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.locator('.home')).toBeVisible();
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the page is already there, and its links work', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page).toHaveTitle('Page not found · RhombusKit');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
    await expect(page.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
    await page.getByRole('link', { name: 'Browse components' }).click();
    await expect(page).toHaveURL(/\/components\/button\/?$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Button');
  });
});
