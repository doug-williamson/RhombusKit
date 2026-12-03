import { test, expect, type Page } from '@playwright/test';

/**
 * The m3 profile (`data-profile="m3"` on <html>).
 *
 * Third-party packs define CONTRACT names only. Under m3 the slots point at the
 * M3 colour roles, which such a pack gets from the base tier's derived
 * defaults, so every base-tier name must still resolve to a value there: a gap
 * in that chain would be a guaranteed-invalid custom property, which renders as
 * a transparent fill or an unset shape, and no screenshot of the RhombusKit
 * packs would show it.
 */

/** The base-tier names, read from the emitted `:where(:root, [data-theme])` rule. */
function baseNames(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSStyleRule && rule.selectorText === ':where(:root, [data-theme])') {
          return Array.from(rule.style).filter((name) => name.startsWith('--'));
        }
      }
    }
    return [];
  });
}

/** Every name in `names` whose computed value on <html> is empty (guaranteed-invalid). */
function unresolved(page: Page, names: string[]): Promise<string[]> {
  return page.evaluate(
    (list) => list.filter((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() === ''),
    names,
  );
}

const rootValue = (page: Page, name: string) =>
  page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);

test.describe('m3 profile tokens', () => {
  test('a community theme under m3 resolves every base-tier name', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rhombuskit:theme-preference', 'community-teal-light'));
    await page.goto('/foundations', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'community-teal-light');

    const names = await baseNames(page);
    // Guard against a vacuous pass: the rule exists and carries the roles and slots.
    expect(names.length).toBeGreaterThanOrEqual(90);
    expect(names).toContain('--surface-container-high');
    expect(names).toContain('--rhombus-sys-tertiary');

    const bgClassic = await rootValue(page, '--bg');
    const shapeClassic = await rootValue(page, '--rhombus-button-shape');

    await page.evaluate(() => document.documentElement.setAttribute('data-profile', 'm3'));
    expect(await unresolved(page, names)).toEqual([]);

    // The profile's slots reach the community theme…
    expect(await rootValue(page, '--rhombus-button-shape')).not.toBe(shapeClassic);
    expect(await rootValue(page, '--rhombus-button-shape')).toBe(await rootValue(page, '--radius-full'));
    // …but the neutral retint is for the RhombusKit packs only.
    expect(await rootValue(page, '--bg')).toBe(bgClassic);
  });
});
