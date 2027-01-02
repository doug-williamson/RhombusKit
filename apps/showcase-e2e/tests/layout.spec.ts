import { expect, test } from '@playwright/test';

/** How much room parts of the kit take in an app's own layout, whatever the look. */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

/** Every element that fills its row, with its page where the two names differ. */
const ROWS = [
  'accordion-panel:accordion',
  'alert',
  'autocomplete',
  'bottom-nav',
  'breadcrumbs',
  'card',
  'code-block',
  'data-table',
  'date-picker',
  'date-range-picker',
  'empty-state',
  'input',
  'nav-list',
  'number-input',
  'page-header',
  'pagination',
  'progress-bar:progress',
  'radio-group:radio',
  'reorder-list',
  'select',
  'selection-list',
  'tag-input',
  'textarea',
].map((name) => name.split(':'));

// An inline element ignores the width and the margins an app gives it.
test('an element that fills its row is a block, and gone when it is hidden', async ({ page }) => {
  for (const [name, slug = name] of ROWS) {
    await page.goto(`/components/${slug}?tab=examples`);
    await expect(page.locator(`rhombus-${name}`).first()).toBeAttached();
    const display = await page.evaluate((tag) => {
      const el = document.createElement(tag);
      document.body.append(el);
      const shown = getComputedStyle(el).display;
      el.hidden = true;
      const hidden = getComputedStyle(el).display;
      el.remove();
      return { shown, hidden };
    }, `rhombus-${name}`);
    expect.soft(display, name).toEqual({ shown: 'block', hidden: 'none' });
  }
});

test('a carousel fills the row it is in, and leaves room for its margins', async ({ page }) => {
  await page.goto('/components/carousel?tab=examples', { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: '* { transition: none !important; }' });
  const widths = await page.locator('rhombus-carousel').first().evaluate((el) => {
    const parent = document.createElement('div');
    parent.style.cssText = 'position: absolute; width: 400px';
    document.body.append(parent);
    parent.append(el);
    const width = (display: string, margin: string) => {
      parent.style.display = display;
      el.style.margin = margin;
      return el.getBoundingClientRect().width;
    };
    return [width('flex', '0'), width('flex', '0 20px'), width('block', '0'), width('block', '0 20px')];
  });
  expect(widths).toEqual([400, 360, 400, 360]);
});

test('the arrow of a select is as big as Material draws it', async ({ page }) => {
  for (const slug of ['select', 'pagination', 'data-table']) {
    await page.goto(`/components/${slug}?tab=examples`);
    const arrow = page.locator('mat-select svg').first();
    await expect(arrow).toBeVisible();
    const { width, height } = (await arrow.boundingBox())!;
    expect.soft([width, height], slug).toEqual([24, 24]);
  }
});

test("the docs' own lists and inline code leave those of a component alone", async ({ page }) => {
  await page.goto('/components/nav-list');
  const list = page.getByRole('navigation', { name: 'Demo' });
  await expect(list.locator('.rhombus-nav-list__group').first()).toHaveCSS('padding', '0px');
  await expect(list.locator('.rhombus-nav-list__cell').first()).toHaveCSS('margin', '0px');
  await page.goto('/components/nav-list?tab=usage');
  await expect(page.locator('rhombus-code-block code').first()).toHaveCSS('border-width', '0px');
});
