import { test, expect, type Locator, type Page } from '@playwright/test';
import { m3Profile } from '../../../packages/tokens/src/spec/profiles/m3';
import { rhombusLight } from '../../../packages/tokens/src/spec/themes/rhombus-light';
import { LOOKS, setLook, toClassic } from '../support/looks';

/**
 * The m3 profile (`data-profile="m3"` on <html>), the docs site's only look.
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

/** Resolve a CSS value (e.g. `var(--radius-full)`) to its computed form for `prop`. */
function resolve(page: Page, prop: string, value: string): Promise<string> {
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

const css = (loc: Locator, prop: string) =>
  loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

/** Seed the stored theme before any script runs. */
async function seed(page: Page, theme: string) {
  await page.addInitScript((t) => localStorage.setItem('rhombuskit:theme-preference', t), theme);
}

/** The <html> start tag of a page as served (prerendered), before any script runs. */
async function servedHtmlTag(page: Page, path: string): Promise<string> {
  const res = await page.request.get(path);
  expect(res.ok()).toBe(true);
  const tag = (await res.text()).match(/<html[^>]*>/);
  expect(tag, 'the served page has an <html> start tag').not.toBeNull();
  return tag![0];
}

test.describe('m3 profile rendering', () => {
  test('a filled button takes the full corner radius', async ({ page }) => {
    await seed(page, 'rhombus-light');
    await page.goto('/components/dialog', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');

    const button = page.getByRole('button', { name: 'Move items…' }).first();
    const radius = await css(button, 'border-top-left-radius');
    expect(radius).toBe(await resolve(page, 'border-top-left-radius', 'var(--radius-full)'));
    // Not vacuous: classic's corner is a different step.
    expect(radius).not.toBe(await resolve(page, 'border-top-left-radius', 'var(--radius-sm)'));
  });

  test('an outlined field has the 4px corner', async ({ page }) => {
    await seed(page, 'rhombus-light');
    await page.goto('/components/input', { waitUntil: 'networkidle' });

    const outline = page.locator('rhombus-input .mdc-notched-outline__leading').first();
    await outline.waitFor({ state: 'attached' });
    expect(await css(outline, 'border-top-left-radius')).toBe('4px');
    expect(await resolve(page, 'border-top-left-radius', 'var(--radius-xs)')).toBe('4px');
  });

  test('the dialog title is headline-small (24px / 32px / 400)', async ({ page }) => {
    await seed(page, 'rhombus-light');
    await page.goto('/components/dialog', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Move items…' }).first().click();

    const title = page.locator('h2.rhombus-dialog__title');
    await title.waitFor({ state: 'visible' });
    expect(await css(title, 'font-size')).toBe('24px');
    expect(await css(title, 'line-height')).toBe('32px');
    expect(await css(title, 'font-weight')).toBe('400');
  });

  test('a dark-theme tooltip is the inverse surface', async ({ page }) => {
    await seed(page, 'rhombus-dark');
    await page.goto('/components/tooltip', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'rhombus-dark');
    await page.getByRole('button', { name: 'Archive' }).first().hover();

    const surface = page.locator('.mat-mdc-tooltip-surface').first();
    await surface.waitFor({ state: 'visible' });
    expect(await css(surface, 'background-color')).toBe(
      await resolve(page, 'background-color', 'var(--inverse-surface)'),
    );
  });

  test('a hovered menu item shows a visible state layer', async ({ page }) => {
    await seed(page, 'rhombus-light');
    await page.goto('/components/menu?tab=examples', { waitUntil: 'networkidle' });
    await page.locator('rhombus-menu button').first().click();
    const panel = page.locator('.mat-mdc-menu-panel').first();
    const item = panel.locator('[role="menuitem"]:not([disabled])').first();
    await item.waitFor({ state: 'visible' });
    await item.hover();

    const hover = await css(item, 'background-color');
    expect(hover).toBe(
      await resolve(
        page,
        'background-color',
        'color-mix(in srgb, var(--mat-sys-on-surface) calc(var(--mat-sys-hover-state-layer-opacity) * 100%), transparent)',
      ),
    );
    expect(hover).not.toBe('rgba(0, 0, 0, 0)');
    expect(hover).not.toBe(await css(panel, 'background-color'));
  });
});

test.describe('the docs site', () => {
  test('is in M3 as served, before any script runs', async ({ page }) => {
    for (const path of ['/', '/foundations', '/components/button']) {
      const tag = await servedHtmlTag(page, path);
      expect(tag, path).toContain('data-theme=');
      expect(tag, path).toContain('data-profile="m3"');
    }
  });

  for (const theme of ['rhombus-light', 'rhombus-dark'] as const) {
    test(`never flashes another look on the way in (${theme})`, async ({ page }) => {
      await seed(page, theme);
      // Without its script files, the page is what a visitor sees first.
      await page.route(/\.m?js(\?|$)/, (route) => route.abort());
      await page.goto('/foundations', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      expect(await rootValue(page, '--bg')).toBe(m3Profile.themes[theme]['--bg']);
    });
  }
});

// Classic is what an app gets by not asking for M3, until 2.0 removes it.
test('without data-profile, a page is in Classic', async ({ page }) => {
  await seed(page, 'rhombus-light');
  await page.goto('/foundations', { waitUntil: 'networkidle' });
  const shape = () => rootValue(page, '--mat-button-filled-container-shape');
  expect(await shape()).toBe(await rootValue(page, '--radius-full'));

  await toClassic(page);
  // The pack's own colours, and the bridge follows the slot back.
  expect(await rootValue(page, '--bg')).toBe(rhombusLight['--bg']);
  expect(await shape()).toBe(await rootValue(page, '--radius-sm'));
});

test.describe('m3 profile tokens', () => {
  test('a community theme under m3 resolves every base-tier name', async ({ page }) => {
    const theme = 'community-teal-light';
    await seed(page, theme);
    await page.goto('/foundations', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

    const names = await baseNames(page);
    // Guard against a vacuous pass: the rule exists and carries the roles and slots.
    expect(names.length).toBeGreaterThanOrEqual(90);
    expect(names).toContain('--surface-container-high');
    expect(names).toContain('--rhombus-sys-tertiary');

    await setLook(page, { ...LOOKS[2], theme });
    const bgClassic = await rootValue(page, '--bg');
    const shapeClassic = await rootValue(page, '--rhombus-button-shape');

    await setLook(page, { ...LOOKS[0], theme });
    expect(await unresolved(page, names)).toEqual([]);

    // The profile's slots reach the community theme…
    expect(await rootValue(page, '--rhombus-button-shape')).not.toBe(shapeClassic);
    expect(await rootValue(page, '--rhombus-button-shape')).toBe(await rootValue(page, '--radius-full'));
    // …but the neutral retint is for the RhombusKit packs only.
    expect(await rootValue(page, '--bg')).toBe(bgClassic);
  });
});
