import { expect, test, type Locator, type Page } from '@playwright/test';
import { openTab } from '../support/phone-app';

/**
 * Icons in an app that loads no icon font. A font icon is really its name, set in
 * that font, so without it people read "chevron_right" where the arrow should be.
 */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(({ page }) => page.goto('/'));

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const openMenu = async (page: Page) => {
  await openTab(page, 'Lists');
  await button(page, 'More actions').tap();
};

/** Each place shows a drawing, and nothing on screen reads like an icon's name. */
async function expectDrawn(page: Page, ...places: Locator[]): Promise<void> {
  for (const place of places) await expect.soft(place.locator('svg').first()).toBeVisible();
  const names = await page.evaluate(() => {
    const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const found: string[] = [];
    while (words.nextNode()) {
      const el = words.currentNode.parentElement!;
      // One lower-case word on its own. The app's own text starts with a capital.
      const text = el.closest('pre') ? '' : el.innerText.trim();
      if (/^[a-z]\w*$/.test(text) && el.checkVisibility()) found.push(text);
    }
    return found;
  });
  expect(names).toEqual([]);
}

test('a button draws its icons', async ({ page }) => {
  await expectDrawn(page, button(page, 'Leading icon'), button(page, 'Trailing icon'));
});

test('a tag draws its remove icon', async ({ page }) => {
  await openTab(page, 'Fields');
  await expectDrawn(page, button(page, 'Remove Sale'));
});

test('an empty state draws its icon', async ({ page }) => {
  await openTab(page, 'Lists');
  await expectDrawn(page, page.locator('rhombus-empty-state'));
});

test('a code block draws its copy icon, and the tick after it', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-write']);
  await openTab(page, 'Lists');
  await expectDrawn(page, button(page, 'Copy code'));
  await button(page, 'Copy code').tap();
  await expectDrawn(page, button(page, 'Copied!'));
});

test('every kind of menu item draws its icon', async ({ page }) => {
  await openMenu(page);
  await expectDrawn(page, ...(await page.getByRole('menuitem').all()));
});

test("a button fits its own icon to its label, and leaves the app's alone", async ({ page }) => {
  const box = async (at: Locator) => (await at.boundingBox())!;
  const plain = await box(button(page, 'Filled'));
  for (const name of ['Leading icon', 'Trailing icon']) {
    expect((await box(button(page, name))).height, name).toBe(plain.height);
    expect((await box(button(page, name).locator('svg'))).width, name).toBe(17.5);
  }
  expect((await box(button(page, 'Edit').locator('svg'))).width).toBe(24);
});

test('a menu icon sits 12px before its label, quieter than it unless it is a danger', async ({ page }) => {
  await openMenu(page);
  const gap = (item: Locator) =>
    item.evaluate((el) => {
      const [icon, label] = ['rhombus-icon', '.mat-mdc-menu-item-text'].map((s) =>
        el.querySelector(s)!.getBoundingClientRect(),
      );
      return label.left - icon.right;
    });
  for (const item of await page.getByRole('menuitem').all()) expect(await gap(item)).toBe(12);

  const colours = async (name: string) => {
    const item = page.getByRole('menuitem', { name });
    const css = (at: Locator, property: string) =>
      at.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), property);
    return { icon: await css(item.locator('svg'), 'fill'), label: await css(item.getByText(name), 'color') };
  };
  const [plain, danger] = [await colours('Edit'), await colours('Delete')];
  expect(plain.icon).not.toBe(plain.label);
  expect(danger.icon).toBe(danger.label);
  expect(danger.icon).not.toBe(plain.icon);
});

/**
 * An app may still load the font and use names it has not registered. Those icons
 * must take the same space as the drawn ones.
 */
test('a font icon takes the same space as a drawn one', async ({ page }) => {
  // What such an app has on the page: the font's stylesheet and Material's rule.
  const content = '.material-icons { font-size: 24px; line-height: 1 } .mat-icon { width: 24px; height: 24px }';
  await page.addStyleTag({ content });
  // Measured from the place itself, since a menu is still moving into position at first.
  const layout = (place: Locator) =>
    place.evaluate((el) => {
      const from = el.getBoundingClientRect();
      const parts = el.querySelectorAll('rhombus-icon, rhombus-icon > *, span:not(rhombus-icon *), p');
      return [el, ...parts].map((e) => {
        const { x, y, width, height } = e.getBoundingClientRect();
        return { x: x - from.x, y: y - from.y, width, height };
      });
    });
  const same = async (place: Locator) => {
    const drawn = await layout(place);
    await place.locator('rhombus-icon').evaluate((icon) => {
      icon.innerHTML = '<mat-icon class="mat-icon material-icons">share</mat-icon>';
    });
    expect(await layout(place)).toEqual(drawn);
  };
  await same(button(page, 'Leading icon'));
  await openMenu(page);
  await same(page.getByRole('menuitem', { name: 'Edit' }));
  await page.keyboard.press('Escape');
  await same(page.locator('rhombus-empty-state'));
});
