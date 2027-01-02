import { test, expect, Locator, Page } from '@playwright/test';

/**
 * @rhombuskit/core/labs primitives in a real browser, at a phone viewport: the
 * scroll-driven behaviour (sticky row, IntersectionObserver, scroll direction),
 * geometry and keyboard that jsdom cannot see. The demos sit in `.labs-frame`s:
 * phone-sized scroll containers that also pin a fixed FAB to their corner.
 */
test.use({ viewport: { width: 412, height: 915 } });

const frame = (page: Page, demo: string): Locator => page.locator(`.labs-frame[data-demo="${demo}"]`);
const scroller = (f: Locator): Locator => f.locator('.labs-frame__scroll');
const scrollTo = (f: Locator, top: number): Promise<void> =>
  scroller(f).evaluate((el, y) => el.scrollTo(0, y), top);

async function box(locator: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const b = await locator.boundingBox();
  expect(b).not.toBeNull();
  return b!;
}

/** A computed colour for `value`, resolved inside `scope` (theme + profile apply). */
async function resolve(scope: Locator, value: string): Promise<string> {
  return scope.evaluate((el, v) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = v;
    el.appendChild(probe);
    const out = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return out;
  }, value);
}

test.describe('top app bar', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/labs/top-app-bar?tab=examples', { waitUntil: 'networkidle' });
  });

  test('pins its row, and flips scrolled (and its fill) as content goes under it', async ({ page }) => {
    const f = frame(page, 'small');
    const bar = f.locator('rhombus-top-app-bar');
    const row = bar.locator('.rhombus-top-app-bar__row');
    await expect(bar).not.toHaveAttribute('data-scrolled');
    expect((await box(row)).height).toBe(64);

    await scrollTo(f, 240);
    await expect(bar).toHaveAttribute('data-scrolled', '');
    expect((await box(row)).y).toBe((await box(scroller(f))).y);
    await expect
      .poll(() => row.evaluate((el) => getComputedStyle(el).backgroundColor))
      .toBe(await resolve(f, 'var(--surface-container)'));

    await scrollTo(f, 0);
    await expect(bar).not.toHaveAttribute('data-scrolled');
  });

  test('content scrolled under the pinned row stays under it (paint and taps)', async ({ page }) => {
    const f = frame(page, 'small');
    const row = f.locator('.rhombus-top-app-bar__row');
    const action = f.getByRole('button', { name: 'Start workout' });
    const r = await box(row);
    const a = await box(action);
    // Put the button's centre on the row's centre line, then hit-test there.
    await scrollTo(f, Math.round(a.y + a.height / 2 - (r.y + r.height / 2)));
    const atRow = await box(row);
    const hit = await page.evaluate(
      ([x, y]) => !!document.elementFromPoint(x, y)?.closest('.rhombus-top-app-bar__row'),
      [a.x + a.width / 2, atRow.y + atRow.height / 2],
    );
    expect(hit).toBe(true);
  });

  test('medium and large are 112px and 152px at rest', async ({ page }) => {
    for (const [variant, height] of [['medium', 112], ['large', 152]] as const) {
      const bar = frame(page, variant).locator('rhombus-top-app-bar');
      const row = await box(bar.locator('.rhombus-top-app-bar__row'));
      const expanded = await box(bar.locator('.rhombus-top-app-bar__expanded'));
      expect(expanded.y + expanded.height - row.y, variant).toBe(height);
    }
  });

  test('large collapses under the row, and its title is in the a11y tree once', async ({ page }) => {
    const f = frame(page, 'large');
    const bar = f.locator('rhombus-top-app-bar');
    const compact = bar.locator('.rhombus-top-app-bar__compact-title');
    const countTitles = async () => ((await f.ariaSnapshot()).match(/Training log/g) ?? []).length;
    await expect(compact).toHaveCSS('opacity', '0');
    expect(await countTitles()).toBe(1);

    await scrollTo(f, 200);
    await expect(bar).toHaveAttribute('data-scrolled', '');
    const row = await box(bar.locator('.rhombus-top-app-bar__row'));
    const expanded = await box(bar.locator('.rhombus-top-app-bar__expanded'));
    expect(expanded.y + expanded.height).toBeLessThanOrEqual(row.y + row.height);
    await expect(compact).toHaveCSS('opacity', '1');
    expect(await countTitles()).toBe(1);
  });
});

test.describe('fab', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/labs/fab?tab=examples', { waitUntil: 'networkidle' });
  });

  test('collapses on scroll down and re-extends on scroll up, keeping its name', async ({ page }) => {
    const f = frame(page, 'collapse-example');
    const fab = f.locator('rhombus-fab');
    const button = fab.getByRole('button');
    await expect(button).toHaveAccessibleName('New workout');
    expect((await box(button)).width).toBeGreaterThan(56);

    await scrollTo(f, 320);
    await expect(fab).toHaveAttribute('data-collapsed', '');
    await expect.poll(async () => (await box(button)).width).toBe(56);
    await expect(button).toHaveAccessibleName('New workout');

    await scrollTo(f, 120);
    await expect(fab).not.toHaveAttribute('data-collapsed');
    expect((await box(button)).width).toBeGreaterThan(56);
  });

  test('sets its label as label-large, 14px on a 20px line', async ({ page }) => {
    const label = frame(page, 'collapse-example').locator('.rhombus-fab__label');
    await expect(label).toHaveCSS('font-size', '14px');
    await expect(label).toHaveCSS('line-height', '20px');
  });

  test('pins to the bottom-end corner of its containing block', async ({ page }) => {
    const f = frame(page, 'collapse-example');
    const outer = await box(f);
    const fab = await box(f.locator('rhombus-fab').getByRole('button'));
    // 16px (space 4) from the frame's inner bottom and end edges (1px border).
    expect(Math.round(outer.x + outer.width - (fab.x + fab.width))).toBe(17);
    expect(Math.round(outer.y + outer.height - (fab.y + fab.height))).toBe(17);
  });

  test('in a phone-frame app shell, stays in the column and clears the bottom nav', async ({ page }) => {
    const f = frame(page, 'shell');
    const column = await box(f.locator('rhombus-app-shell'));
    const nav = await box(f.locator('.rhombus-app-shell__bottom-nav'));
    const fab = await box(f.getByRole('button', { name: 'New workout (shell)' }));
    // The demo frame is wider than the phone column, as a desktop window is.
    expect((await box(f)).width - column.width).toBeGreaterThan(40);
    // 16px (space 4) inside the column's end edge (+1px when its border is outside).
    const fromEnd = Math.round(column.x + column.width - (fab.x + fab.width));
    expect(fromEnd).toBeGreaterThanOrEqual(16);
    expect(fromEnd).toBeLessThanOrEqual(17);
    expect(Math.round(nav.y - (fab.y + fab.height))).toBe(16);
  });

  test('sizes are 40, 56 and 96px', async ({ page }) => {
    for (const [size, px] of [['small', 40], ['default', 56], ['large', 96]] as const) {
      const button = page.getByRole('button', { name: `Add (${size} FAB)` });
      const b = await box(button);
      expect([b.width, b.height], size).toEqual([px, px]);
    }
  });
});

test.describe('search bar', () => {
  test('is a 56px pill that submits on Enter', async ({ page }) => {
    await page.goto('/labs/search-bar?tab=examples', { waitUntil: 'networkidle' });
    const bar = page.locator('rhombus-search-bar').first();
    expect((await box(bar)).height).toBe(56);
    const input = bar.getByRole('searchbox', { name: 'Search exercises' });
    await input.fill('goblet squat');
    await input.press('Enter');
    await expect(page.getByText('Last submitted: goblet squat')).toBeVisible();
  });

  test('a tap anywhere on the pill (edges, leading icon) focuses the input', async ({ page }) => {
    await page.goto('/labs/search-bar?tab=examples', { waitUntil: 'networkidle' });
    const bar = page.locator('rhombus-search-bar').first();
    const input = bar.getByRole('searchbox');
    const b = await box(bar);
    const icon = await box(bar.locator('.rhombus-search-bar__icon'));
    const taps: [string, number, number][] = [
      ['top edge', b.x + b.width / 2, b.y + 4],
      ['bottom edge', b.x + b.width / 2, b.y + b.height - 4],
      ['leading icon', icon.x + icon.width / 2, icon.y + icon.height / 2],
    ];
    for (const [where, x, y] of taps) {
      await input.evaluate((el) => (el as HTMLInputElement).blur());
      await page.mouse.click(x, y);
      await expect(input, where).toBeFocused();
    }
  });
});

test.describe('icon toggle', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/labs/icon-toggle?tab=examples', { waitUntil: 'networkidle' });
  });

  test('Space and Enter toggle it, reflected to aria-pressed', async ({ page }) => {
    const toggle = page.getByRole('button', { name: 'Mute', exact: true });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.focus();
    await page.keyboard.press('Space');
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  test('variants: standard and outlined have no container; outlined rings, then fills inverse', async ({
    page,
  }) => {
    const toggle = (variant: string, pressed: boolean): Locator =>
      page
        .locator(`rhombus-icon-toggle[data-variant="${variant}"]${pressed ? '[data-pressed]' : ':not([data-pressed])'}`)
        .first();
    const style = (l: Locator, prop: 'backgroundColor' | 'boxShadow' | 'color'): Promise<string> =>
      l.locator('button').evaluate((el, p) => getComputedStyle(el)[p], prop);
    const scope = page.locator('rhombus-icon-toggle').first();
    const none = await resolve(scope, 'transparent');

    for (const pressed of [false, true]) {
      await expect.poll(() => style(toggle('standard', pressed), 'backgroundColor')).toBe(none);
    }
    await expect.poll(() => style(toggle('standard', false), 'color')).toBe(await resolve(scope, 'var(--on-surface-variant)'));
    await expect.poll(() => style(toggle('standard', true), 'color')).toBe(await resolve(scope, 'var(--text-accent)'));

    await expect.poll(() => style(toggle('outlined', false), 'backgroundColor')).toBe(none);
    await expect
      .poll(() => style(toggle('outlined', false), 'boxShadow'))
      .toContain(await resolve(scope, 'var(--outline-variant)'));
    await expect
      .poll(() => style(toggle('outlined', true), 'backgroundColor'))
      .toBe(await resolve(scope, 'var(--inverse-surface)'));
    await expect.poll(() => style(toggle('outlined', true), 'color')).toBe(await resolve(scope, 'var(--inverse-on-surface)'));
  });

  test('is 40px (md) and 56px (lg), with a touch target of at least 48px', async ({ page }) => {
    const md = page.getByRole('button', { name: 'Mute', exact: true });
    const lg = page.getByRole('button', { name: 'Mute all' });
    const m = await box(md);
    expect([m.width, m.height]).toEqual([40, 40]);
    expect((await box(lg)).width).toBe(56);

    // A tap 23px from the centre (inside a 48px target) still lands on the toggle.
    const hits = await md.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const cx = r.x + r.width / 2;
      const cy = r.y + r.height / 2;
      return [[cx + 23, cy], [cx - 23, cy], [cx, cy + 23], [cx, cy - 23]].map(([x, y]) => {
        const hit = document.elementFromPoint(x, y);
        return !!hit && el.closest('rhombus-icon-toggle')!.contains(hit);
      });
    });
    expect(hits).toEqual([true, true, true, true]);
  });
});
