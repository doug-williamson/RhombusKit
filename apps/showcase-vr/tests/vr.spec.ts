import { test, expect } from '@playwright/test';
import { componentSlugs } from './routes';

/**
 * Visual-regression baseline: the Examples tab of every component page,
 * full page, per theme and viewport (see the projects in
 * playwright.config.ts). `maxDiffPixels: 0` — any pixel change is a diff the
 * author must either fix or re-baseline in the commit that causes it.
 *
 * Local-only: baselines are machine- and platform-specific (`{platform}` in
 * the snapshot path), so this suite is not wired into CI.
 */
for (const slug of componentSlugs()) {
  test(slug, async ({ page }) => {
    await page.goto(`/components/${slug}?tab=examples`, {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('html')).toHaveAttribute('data-theme', /.+/);
    await page.locator('.showcase-page').first().waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(`${slug}.png`, { fullPage: true });
  });
}
