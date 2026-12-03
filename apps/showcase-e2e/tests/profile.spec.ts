import { test, expect, type Locator, type Page } from '@playwright/test';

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

/** Seed the stored theme and (optionally) the showcase's stored m3 profile before any script runs. */
async function seed(page: Page, theme: 'rhombus-light' | 'rhombus-dark', profile?: 'm3') {
  await page.addInitScript(
    ([t, p]) => {
      localStorage.setItem('rhombuskit:theme-preference', t);
      if (p) localStorage.setItem('rhombuskit:profile', p);
    },
    [theme, profile] as [string, string | undefined],
  );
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
    await seed(page, 'rhombus-light', 'm3');
    await page.goto('/components/dialog', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');

    const button = page.getByRole('button', { name: 'Move items…' }).first();
    const radius = await css(button, 'border-top-left-radius');
    expect(radius).toBe(await resolve(page, 'border-top-left-radius', 'var(--radius-full)'));
    // Not vacuous: classic's corner is a different step.
    expect(radius).not.toBe(await resolve(page, 'border-top-left-radius', 'var(--radius-sm)'));
  });

  test('an outlined field has the 4px corner', async ({ page }) => {
    await seed(page, 'rhombus-light', 'm3');
    await page.goto('/components/input', { waitUntil: 'networkidle' });

    const outline = page.locator('rhombus-input .mdc-notched-outline__leading').first();
    await outline.waitFor({ state: 'attached' });
    expect(await css(outline, 'border-top-left-radius')).toBe('4px');
    expect(await resolve(page, 'border-top-left-radius', 'var(--radius-xs)')).toBe('4px');
  });

  test('the dialog title is headline-small (24px / 32px / 400)', async ({ page }) => {
    await seed(page, 'rhombus-light', 'm3');
    await page.goto('/components/dialog', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Move items…' }).first().click();

    const title = page.locator('h2.rhombus-dialog__title');
    await title.waitFor({ state: 'visible' });
    expect(await css(title, 'font-size')).toBe('24px');
    expect(await css(title, 'line-height')).toBe('32px');
    expect(await css(title, 'font-weight')).toBe('400');
  });

  test('a dark-theme tooltip is the inverse surface', async ({ page }) => {
    await seed(page, 'rhombus-dark', 'm3');
    await page.goto('/components/tooltip', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'rhombus-dark');
    await page.getByRole('button', { name: 'Archive' }).first().hover();

    const surface = page.locator('.mat-mdc-tooltip-surface').first();
    await surface.waitFor({ state: 'visible' });
    const bg = await css(surface, 'background-color');
    expect(bg).toBe(await resolve(page, 'background-color', 'var(--inverse-surface)'));
    expect(bg).not.toBe(await resolve(page, 'background-color', 'var(--tooltip-bg)'));
  });

  test('a hovered menu item shows a visible state layer', async ({ page }) => {
    await seed(page, 'rhombus-light', 'm3');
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

test.describe('runtime profile switch', () => {
  test('the header control switches the profile without a reload and persists it', async ({ page }) => {
    await seed(page, 'rhombus-light');
    await page.goto('/foundations', { waitUntil: 'networkidle' });
    const html = page.locator('html');
    await expect(html).not.toHaveAttribute('data-profile', /.*/);

    const classicBg = await rootValue(page, '--bg');
    const classicShape = await rootValue(page, '--mat-button-filled-container-shape');
    // A marker that only survives if the page is NOT reloaded.
    await page.evaluate(() => ((window as unknown as { __noReload: boolean }).__noReload = true));

    const control = page.locator('.showcase-shell__profile');
    await control.locator('button', { hasText: 'M3' }).click();

    await expect(html).toHaveAttribute('data-profile', 'm3');
    expect(await page.evaluate(() => (window as unknown as { __noReload?: boolean }).__noReload)).toBe(true);
    // The bridge follows the slot, and the RhombusKit pack is retinted.
    expect(await rootValue(page, '--mat-button-filled-container-shape')).not.toBe(classicShape);
    expect(await rootValue(page, '--mat-button-filled-container-shape')).toBe(
      await rootValue(page, '--radius-full'),
    );
    expect(await rootValue(page, '--bg')).not.toBe(classicBg);
    expect(await page.evaluate(() => localStorage.getItem('rhombuskit:profile'))).toBe('m3');

    // The pre-paint script restores the stored profile on reload, and the
    // service (seeded from storage) agrees with it.
    await page.reload({ waitUntil: 'networkidle' });
    await expect(html).toHaveAttribute('data-profile', 'm3');
    await expect(control.locator('.mat-button-toggle-checked')).toHaveText(/M3/);

    // Back to classic: the attribute and the stored preference both go.
    await control.locator('button', { hasText: 'Classic' }).click();
    await expect(html).not.toHaveAttribute('data-profile', /.*/);
    expect(await rootValue(page, '--bg')).toBe(classicBg);
    expect(await page.evaluate(() => localStorage.getItem('rhombuskit:profile'))).toBeNull();
  });

  test('the pre-paint script restores a stored m3 before the app boots', async ({ page }) => {
    await seed(page, 'rhombus-light', 'm3');
    // Block every script file, so only the inline pre-paint script in the
    // prerendered HTML can set the attribute (the app would set it too, later).
    await page.route(/\.m?js(\?|$)/, (route) => route.abort());
    await page.goto('/foundations', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');

    // Control: the same load with that inline script stripped stays classic, so
    // the assertion above observes the script and nothing else.
    await page.route('**/foundations', async (route) => {
      const res = await route.fetch();
      const body = (await res.text()).replace(/<script>[^<]*rhombuskit:profile[^<]*<\/script>/, '');
      await route.fulfill({ response: res, body });
    });
    await page.goto('/foundations', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).not.toHaveAttribute('data-profile', /.*/);
  });

  test('prerendered HTML carries no data-profile', async ({ page }) => {
    for (const path of ['/', '/foundations', '/components/button']) {
      const tag = await servedHtmlTag(page, path);
      expect(tag, path).toContain('data-theme=');
      expect(tag, path).not.toContain('data-profile');
    }
  });
});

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
