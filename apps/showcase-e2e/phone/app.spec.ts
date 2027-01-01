import { expect, test } from '@playwright/test';

test('runs on its own: nothing from another site, no icon font, no errors, no sideways scroll', async ({
  page,
  baseURL,
}) => {
  const wrong: string[] = [];
  page.on('request', (r) => r.url().startsWith(baseURL!) || wrong.push(r.url()));
  page.on('pageerror', (e) => wrong.push(e.message));
  page.on('console', (m) => m.type() === 'error' && wrong.push(m.text()));
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');

  const tabs = page.getByRole('navigation').getByRole('button');
  for (const tab of await tabs.all()) {
    await tab.tap();
    await expect(tab).toHaveAttribute('aria-current', 'page');
    const content = page.locator('.screen');
    expect(await content.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  }
  expect(await page.evaluate(() => document.fonts.size)).toBe(0);
  expect(wrong).toEqual([]);
});
