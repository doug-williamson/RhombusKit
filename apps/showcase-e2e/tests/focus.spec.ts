import { expect, test } from '@playwright/test';
import { focusRing, tabThrough, walk } from '../support/focus-ring';
import { OVERLAYS } from '../support/overlays';
import { installPageTools } from '../support/page-tools';
import { EXAMPLES, PAGES } from '../support/pages';

/**
 * Tabs through every component's examples, and everything that opens over them, in both
 * profiles, light and dark. Fails on any control whose focus ring a person could not see
 * (WCAG 2.4.7, 1.4.11).
 */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(({ page }) => page.addInitScript(installPageTools));

for (const path of PAGES) {
  test(path, async ({ page }) => {
    await page.goto(`${path}?tab=examples`, { waitUntil: 'networkidle' });
    expect(await tabThrough(page, EXAMPLES)).toEqual([]);
  });
}

const PANE = '.cdk-overlay-pane';
/** These two hold only text. */
const NO_STOPS = ['tooltip', 'popover'];

for (const { name, path, open } of OVERLAYS.filter((o) => !NO_STOPS.includes(o.name))) {
  test(`${name}, open`, async ({ page }) => {
    await page.goto(`/${path}?tab=examples`, { waitUntil: 'networkidle' });
    await open(page);
    // Lists and menus move with the arrow keys.
    const list = await page.locator(PANE).locator('mat-option, [mat-menu-item]').count();
    expect(await (list ? walk(page, PANE, 'ArrowDown') : tabThrough(page, PANE))).toEqual([]);
  });
}

/** Pressed here, a list opens with focus moved by script, which a browser can take for the keyboard. */
const LISTS = {
  'a page-size list': ['pagination', '.mat-mdc-paginator-touch-target'],
  'the page-size list of a table': ['data-table', '.mat-mdc-paginator-touch-target'],
  'a select, near its edge': ['select', 'mat-form-field'],
};

for (const [name, [component, trigger]] of Object.entries(LISTS)) {
  test(`${name}: a click leaves no ring, an arrow key brings it`, async ({ page }) => {
    await page.goto(`/components/${component}?tab=examples`, { waitUntil: 'networkidle' });
    await page.locator(EXAMPLES).locator(trigger).first().click({ position: { x: 24, y: 4 } });
    await expect(page.locator(PANE).locator('.mat-mdc-option-active')).toBeVisible();
    const problem = async () => (await page.evaluate(focusRing, PANE)).problem;
    expect(await problem()).toBe('it has no ring');
    await page.keyboard.press('ArrowDown');
    await expect.poll(problem).toBeNull();
  });
}

test('a tag and its remove button each have their own ring', async ({ page }) => {
  await page.goto('/components/tag-input?tab=examples', { waitUntil: 'networkidle' });
  const tag = page.locator(EXAMPLES).locator('.rhombus-chip').first();
  const remove = tag.getByRole('button');

  await tag.locator('[matChipRemove]').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(remove).not.toBeFocused();
  await expect(tag).toHaveCSS('outline-style', 'solid');

  await page.keyboard.press('ArrowRight');
  await expect(remove).toBeFocused();
  await expect(tag).toHaveCSS('outline-style', 'none');
  expect((await page.evaluate(focusRing, EXAMPLES)).problem).toBeNull();
});
