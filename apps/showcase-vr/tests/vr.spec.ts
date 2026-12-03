import { test, expect, type Page } from '@playwright/test';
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

/**
 * Vertical overflow left in the document or the showcase's own app shell
 * (its content scroller `mat-sidenav-content.rhombus-app-shell__content`, plus
 * the shell body in case a layout moves scrolling there). Only the FIRST match
 * of each, which is the page shell: the app-shell page nests demo shells in
 * fixed-height frames that scroll by design and never fit.
 */
function overflow(page: Page): Promise<number> {
  return page.evaluate(() => {
    const scrollers = [
      document.scrollingElement,
      document.querySelector('.rhombus-app-shell__content'),
      document.querySelector('.rhombus-app-shell__body'),
    ];
    return Math.max(0, ...scrollers.map((el) => (el ? el.scrollHeight - el.clientHeight : 0)));
  });
}

/**
 * Grow the viewport height until nothing scrolls, so `fullPage` captures the
 * whole Examples tab. The width (and so every breakpoint) is unchanged; a
 * few passes absorb layout that reflows as the shell gets taller.
 */
async function fitViewportToContent(page: Page): Promise<void> {
  for (let pass = 0; pass < 4; pass++) {
    const extra = await overflow(page);
    if (extra <= 0) return;
    const { width, height } = page.viewportSize()!;
    await page.setViewportSize({ width, height: height + extra });
    await page.evaluate(() => new Promise(requestAnimationFrame));
  }
}

for (const slug of componentSlugs()) {
  test(slug, async ({ page }) => {
    await page.goto(`/components/${slug}?tab=examples`, {
      waitUntil: 'networkidle',
    });
    await expect(page.locator('html')).toHaveAttribute('data-theme', /.+/);
    // m3-* projects seed the stored profile; prove the pre-paint script applied
    // it, so an m3 baseline can never silently be a classic capture.
    if (test.info().project.name.startsWith('m3-')) {
      await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
    } else {
      await expect(page.locator('html')).not.toHaveAttribute('data-profile', /.*/);
    }
    await page.locator('.showcase-page').first().waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
    // `fullPage` only extends the capture past the DOCUMENT's scroll height.
    // The showcase scrolls inside the app shell's body, so nothing below the
    // first screen would be captured unless that container stops scrolling.
    await fitViewportToContent(page);
    expect(await overflow(page), 'page content must fit the capture').toBe(0);
    await expect(page).toHaveScreenshot(`${slug}.png`, { fullPage: true });
  });
}
