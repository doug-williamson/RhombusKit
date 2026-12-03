import { test, expect, type Locator, type Page } from '@playwright/test';

/**
 * Hover state layers: the content colour at the state-layer opacity.
 *
 * Material paints a hovered menu item or option with
 * `--mat-<component>-hover-state-layer-color`, a finished colour that already
 * carries the hover opacity (`color-mix(on-surface 8%, transparent)` by
 * default). RhombusKit used to set it to an opaque surface step one notch from
 * the panel's own surface, so hover read as nearly invisible. A list item
 * instead paints a `::before` layer in the token colour at the state-layer
 * opacity, so its token takes the plain content colour.
 *
 * Plan: hover → read the item's computed background → compare with the
 * expected mix resolved in the same page.
 */

/** Resolve a CSS value to its computed form in `page`. */
async function resolve(page: Page, prop: string, value: string): Promise<string> {
  return page.evaluate(
    ([p, v]) => {
      const el = document.createElement('div');
      el.style.setProperty(p, v);
      document.body.appendChild(el);
      const out = getComputedStyle(el).getPropertyValue(p);
      el.remove();
      return out;
    },
    [prop, value] as [string, string],
  );
}

const css = (loc: Locator, prop: string, pseudo?: string) =>
  loc.evaluate(
    (el, [p, ps]) => getComputedStyle(el, ps ?? null).getPropertyValue(p),
    [prop, pseudo] as [string, string | undefined],
  );

/** Material's hover layer: on-surface at the hover state-layer opacity. */
const HOVER_LAYER =
  'color-mix(in srgb, var(--mat-sys-on-surface) calc(var(--mat-sys-hover-state-layer-opacity) * 100%), transparent)';

test.describe('hover state layers', () => {
  test.use({ colorScheme: 'light' });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rhombuskit:theme-preference', 'rhombus-light'));
  });

  test('menu item hover is the content colour at the hover opacity', async ({ page }) => {
    await page.goto('/components/menu?tab=examples', { waitUntil: 'networkidle' });
    await page.locator('rhombus-menu button').first().click();
    const item = page.locator('.mat-mdc-menu-panel [role="menuitem"]:not([disabled])').first();
    await item.waitFor({ state: 'visible' });
    await item.hover();

    expect(await css(item, 'background-color')).toBe(await resolve(page, 'background-color', HOVER_LAYER));
  });

  test('a danger menu item hovers in the error colour, like a danger list row', async ({ page }) => {
    await page.goto('/components/menu?tab=examples', { waitUntil: 'networkidle' });
    // The page's own example (the header's Guides menu is a rhombus-menu too).
    await page.getByRole('button', { name: 'Document actions' }).first().click();
    const danger = page.locator('.rhombus-menu__item--danger').first();
    await danger.waitFor({ state: 'visible' });
    await danger.hover();

    expect(await css(danger, 'background-color')).toBe(
      await resolve(
        page,
        'background-color',
        'color-mix(in srgb, var(--error) calc(var(--mat-sys-hover-state-layer-opacity) * 100%), transparent)',
      ),
    );
  });

  test('select option hover is the content colour at the hover opacity', async ({ page }) => {
    await page.goto('/components/select?tab=examples', { waitUntil: 'networkidle' });
    await page.locator('rhombus-select .mat-mdc-select-trigger').first().click();
    const option = page.locator('.rhombus-select-panel [role="option"]:not([aria-disabled="true"])').last();
    await option.waitFor({ state: 'visible' });
    await option.hover();

    expect(await css(option, 'background-color')).toBe(await resolve(page, 'background-color', HOVER_LAYER));
  });

  test('autocomplete option hover is the content colour at the hover opacity', async ({ page }) => {
    await page.goto('/components/autocomplete?tab=examples', { waitUntil: 'networkidle' });
    const input = page.locator('rhombus-autocomplete input').first();
    await input.click();
    await input.pressSequentially('a');
    const option = page.locator('.mat-mdc-autocomplete-panel [role="option"]').last();
    await option.waitFor({ state: 'visible' });
    await option.hover();

    expect(await css(option, 'background-color')).toBe(await resolve(page, 'background-color', HOVER_LAYER));
  });

  test('a danger selection-list row hovers in the error colour', async ({ page }) => {
    await page.goto('/components/selection-list?tab=examples', { waitUntil: 'networkidle' });
    const danger = page.locator('.rhombus-selection-list__danger').first();
    await danger.hover();

    expect(await css(danger, 'background-color', '::before')).toBe(
      await resolve(page, 'background-color', 'var(--error)'),
    );
  });
});
