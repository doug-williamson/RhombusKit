import { expect, test, type Page } from '@playwright/test';
import { compare, open } from './capture';
import { componentPages } from './routes';

/**
 * Every component page, in `main` and in your working tree. Only the examples are
 * photographed: with the sidebar in shot, one nav-list change would flag every
 * page. The docs site's own chrome gets a single photo of its own.
 */

/**
 * Vertical overflow left in the document or the showcase's own app shell (its
 * content scroller, plus the shell body in case a layout moves scrolling there).
 * Only the FIRST match of each, which is the page shell: the app-shell page nests
 * demo shells in fixed-height frames that scroll by design and never fit.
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
 * Grow the viewport until nothing scrolls, because content below the fold of an
 * inner scroller is never painted. The width, and so every breakpoint, stays the
 * same; a few passes absorb layout that reflows as the shell gets taller.
 */
async function fitViewportToContent(page: Page): Promise<void> {
  for (let pass = 0; pass < 4; pass++) {
    const extra = await overflow(page);
    if (extra <= 0) return;
    const { width, height } = page.viewportSize()!;
    await page.setViewportSize({ width, height: height + extra });
    // The shell is sized in `dvh`, which follows a resize a few frames late.
    await expect.poll(() => overflow(page), { intervals: [50] }).toBeLessThan(extra);
  }
  expect(await overflow(page), 'page content must fit the photo').toBe(0);
}

for (const { name, path } of componentPages()) {
  test(name, async ({ page }) => {
    await compare(page, name, async (origin) => {
      if (!(await open(page, origin, `${path}?tab=examples`))) return null;
      const examples = page.locator('.mat-mdc-tab-body-active .component-page__tab');
      return async () => {
        await fitViewportToContent(page);
        return examples.screenshot({ animations: 'disabled', caret: 'hide' });
      };
    });
  });
}

test('docs-shell', async ({ page }) => {
  await compare(page, 'docs-shell', async (origin) => {
    if (!(await open(page, origin, 'components/divider?tab=overview'))) return null;
    return async () => {
      await fitViewportToContent(page);
      return page.screenshot({ animations: 'disabled', caret: 'hide' });
    };
  });
});
