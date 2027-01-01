import { test } from '@playwright/test';
import { OVERLAYS } from '../../showcase-e2e/support/overlays';
import { compare, open } from './capture';

/**
 * Every menu, dialog, sheet, picker and toast, open. They render outside the page,
 * so pages.spec.ts never sees them. The page behind is made transparent, which
 * keeps a change to the page from showing up here too.
 */
for (const overlay of OVERLAYS) {
  test(`${overlay.name}-open`, async ({ page }) => {
    await compare(page, `${overlay.name}-open`, async (origin) => {
      if (!(await open(page, origin, `${overlay.path}?tab=examples`))) return null;
      await overlay.open(page);
      return () =>
        page.screenshot({
          animations: 'disabled',
          caret: 'hide',
          style: 'app-root { opacity: 0 !important; }',
        });
    });
  });
}
