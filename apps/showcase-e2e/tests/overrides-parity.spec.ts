import { test, expect, type Page, type Locator } from '@playwright/test';

/**
 * Overrides parity — styles the visual-regression suite could not see at the time.
 *
 * W0 of the M3 work replaces direct `.mdc-*` / `.mat-mdc-*` selectors with
 * `mat.*-overrides()` mixins, with zero rendered change. VR then only saw the
 * Examples tab at rest, so overlay panels and disabled status options never
 * appeared in it. This spec pins each of those outcomes as a computed
 * style, compared against the token that produces it
 * (resolved in the page, so it holds in both themes).
 *
 * It records what ships TODAY, defects included, so a migration that changes any
 * of it fails. Two of today's values are known defects (W0 inventory): the
 * autocomplete panel never receives `rhombus-autocomplete-panel` (mat-autocomplete
 * has no panelClass input), so it renders Material's surface-container / corner-
 * extra-small instead of the intended --surface-0 / --radius-md; and the status
 * option's label stays at Material's 0.38 disabled opacity.
 */

/** Resolve a CSS value (e.g. `var(--surface-0)`) to its computed form. */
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

async function css(loc: Locator, prop: string, pseudo?: string): Promise<string> {
  return loc.evaluate(
    (el, [p, ps]) => getComputedStyle(el, ps ?? null).getPropertyValue(p),
    [prop, pseudo] as [string, string | undefined],
  );
}

test.describe('overrides parity', () => {
  test('autocomplete panel and status option', async ({ page }) => {
    await page.goto('/components/autocomplete?tab=examples', { waitUntil: 'networkidle' });
    const input = page.locator('rhombus-autocomplete input').first();
    await input.click();
    await input.pressSequentially('a');
    const panel = page.locator('.mat-mdc-autocomplete-panel').first();
    await panel.waitFor({ state: 'visible' });

    expect(await css(panel, 'background-color')).toBe(
      await resolve(page, 'background-color', 'var(--surface-1)'),
    );
    expect(await css(panel, 'border-bottom-left-radius')).toBe(
      await resolve(page, 'border-bottom-left-radius', 'var(--radius-xs)'),
    );

    await input.fill('zzzz');
    const status = page.locator('.rhombus-autocomplete__status').first();
    await status.waitFor({ state: 'visible' });
    const secondary = await resolve(page, 'color', 'var(--text-secondary)');
    expect(await css(status, 'font-style')).toBe('italic');
    expect(await css(status, 'opacity')).toBe('1');
    const text = status.locator('.mdc-list-item__primary-text');
    expect(await css(text, 'color')).toBe(secondary);
    expect(await css(text, 'opacity')).toBe('0.38');
  });

  test('select panel', async ({ page }) => {
    await page.goto('/components/select?tab=examples', { waitUntil: 'networkidle' });
    await page.locator('rhombus-select .mat-mdc-select-trigger').first().click();
    const panel = page.locator('.rhombus-select-panel').first();
    await panel.waitFor({ state: 'visible' });
    expect(await css(panel, 'background-color')).toBe(
      await resolve(page, 'background-color', 'var(--surface-0)'),
    );
  });

  test('selection list colours, font and danger row', async ({ page }) => {
    await page.goto('/components/selection-list?tab=examples', { waitUntil: 'networkidle' });
    const list = page.locator('.rhombus-selection-list').first();
    await list.waitFor({ state: 'visible' });

    expect(await css(list, 'font-family')).toBe(
      await resolve(page, 'font-family', 'var(--font-sans)'),
    );

    const options = list.locator('.mat-mdc-list-option');
    // Toppings: 'cheese' is preselected; 'mushroom' (index 1) is unselected.
    const plain = options.nth(1);
    expect(await css(plain.locator('.mdc-list-item__primary-text'), 'color')).toBe(
      await resolve(page, 'color', 'var(--text-primary)'),
    );
    expect(await css(plain.locator('.rhombus-selection-list__description'), 'color')).toBe(
      await resolve(page, 'color', 'var(--text-secondary)'),
    );

    const danger = page.locator('.rhombus-selection-list__danger').first();
    expect(await css(danger.locator('.mdc-list-item__primary-text'), 'color')).toBe(
      await resolve(page, 'color', 'var(--error)'),
    );
  });
});
