import { test, expect, Locator, Page } from '@playwright/test';

/**
 * The showcase header below the shell's drawer breakpoint (959px). Five header
 * controls used to need ~455px, so at phone widths the brand drew underneath the
 * Guides pill. Below 960px the header now holds only the brand, a search icon and
 * one combined theme menu; the guides move into the drawer as a collapsed section.
 * Desktop keeps the full header.
 */

type Box = { x: number; y: number; width: number; height: number };

async function box(locator: Locator): Promise<Box> {
  const b = await locator.boundingBox();
  expect(b).not.toBeNull();
  return b!;
}

const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const toolbar = (page: Page): Locator => page.locator('.rhombus-app-shell__toolbar');
const guidesNav = (page: Page): Locator => page.getByRole('navigation', { name: 'Guides' });

for (const width of [320, 390]) {
  test.describe(`header at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 } });

    test.beforeEach(async ({ page }) => {
      await page.goto('/components/button', { waitUntil: 'networkidle' });
    });

    test('holds only the menu toggle, search and one theme menu', async ({ page }) => {
      const names = await toolbar(page)
        .getByRole('button')
        .evaluateAll((els) => els.map((el) => el.getAttribute('aria-label') ?? el.textContent?.trim()));
      expect(names).toEqual([
        'Toggle navigation',
        'Search documentation',
        expect.stringMatching(/Open theme menu\.$/),
      ]);
      await expect(page.locator('.showcase-shell__guides')).toBeHidden();
      await expect(page.locator('rhombus-mode-menu')).toBeHidden();
      await expect(page.locator('rhombus-palette-picker')).toBeHidden();
    });

    test('the brand is whole and sits clear of every header control', async ({ page }) => {
      const brand = page.locator('.showcase-shell__brand');
      expect(await brand.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      const brandBox = await box(brand);
      const buttons = toolbar(page).getByRole('button');
      for (let i = 0; i < (await buttons.count()); i++) {
        const control = buttons.nth(i);
        expect(overlaps(brandBox, await box(control)), await control.getAttribute('aria-label') ?? '').toBe(false);
      }
      // Nothing spills past the right edge either.
      const last = await box(buttons.last());
      expect(last.x + last.width).toBeLessThanOrEqual(width);
    });
  });
}

test.describe('drawer and theme menu on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test.beforeEach(async ({ page }) => {
    await page.goto('/components/button', { waitUntil: 'networkidle' });
  });

  test('the drawer carries the guides as a collapsed section that navigates', async ({ page }) => {
    await page.getByRole('button', { name: 'Toggle navigation' }).click();
    const toggle = guidesNav(page).getByRole('button', { name: 'Guides' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(guidesNav(page).getByRole('link')).toHaveCount(11);

    await guidesNav(page).getByRole('link', { name: 'Theming' }).click();
    await expect(page).toHaveURL(/\/theming\/?$/);
    // closeOnNavigate dismisses the overlay drawer.
    await expect(guidesNav(page)).toBeHidden();
  });

  test('on a guide page the drawer opens with Guides expanded and the page marked', async ({ page }) => {
    await page.goto('/theming', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Toggle navigation' }).click();
    await expect(guidesNav(page).getByRole('button', { name: 'Guides' })).toHaveAttribute('aria-expanded', 'true');
    await expect(guidesNav(page).getByRole('link', { name: 'Theming' })).toHaveAttribute('aria-current', 'page');
  });

  test('one theme menu offers the modes and the palettes', async ({ page }) => {
    await toolbar(page).getByRole('button', { name: /Open theme menu\.$/ }).click();
    for (const mode of ['Light', 'Dark', 'System']) {
      await expect(page.getByRole('menuitemradio', { name: mode })).toBeVisible();
    }
    await expect(page.getByRole('group', { name: 'Palette' }).getByRole('menuitemradio')).not.toHaveCount(0);
  });
});

test.describe('header on desktop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('keeps the Guides menu and the split mode and palette pickers', async ({ page }) => {
    await page.goto('/components/button', { waitUntil: 'networkidle' });
    await expect(page.locator('.showcase-shell__guides')).toBeVisible();
    await expect(toolbar(page).getByRole('button', { name: /Open mode menu\.$/ })).toBeVisible();
    await expect(toolbar(page).getByRole('button', { name: /Open palette menu\.$/ })).toBeVisible();
    await expect(toolbar(page).getByRole('button', { name: /Open theme menu\.$/ })).toHaveCount(0);
    await expect(guidesNav(page)).toBeHidden();
  });
});
