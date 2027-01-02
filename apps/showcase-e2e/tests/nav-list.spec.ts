import { expect, test, type Locator, type Page } from '@playwright/test';
import { LOOKS, setLook } from '../support/looks';

/** How a nav list opens and closes, and the parts of a page list that phone/page-list.spec.ts has no room for. */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const [M3, , CLASSIC] = LOOKS;
const nav = (page: Page, name: string) => page.getByRole('navigation', { name, exact: true });

async function open(page: Page, query = '?tab=examples'): Promise<void> {
  await page.goto(`/components/nav-list${query}`, { waitUntil: 'networkidle' });
  // Or a place read right after a change is still the old one.
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
}

for (const look of [M3, CLASSIC]) {
  test(`under ${look.name} a closed group hides its rows, from the keyboard too`, async ({ page }) => {
    await open(page);
    await setLook(page, look);

    const groups = nav(page, 'Collapsible');
    const account = groups.getByRole('button', { name: 'Account' });
    await expect(groups.getByText('Old project')).toBeHidden();
    await expect(groups.getByText('Inputs')).toBeVisible();
    await account.click();
    await expect(groups.getByText('Inputs')).toBeHidden();
    await account.press('Tab');
    await expect(groups.getByRole('button', { name: 'Archived' })).toBeFocused();
    await account.click();
    await expect(groups.getByText('Inputs')).toBeVisible();

    const tree = nav(page, 'Docs');
    await expect(tree.getByText('Theming')).toBeVisible();
    await expect(tree.getByText('SeoMeta')).toBeHidden();
    await tree.getByRole('button', { name: 'Toggle Token Contracts' }).click();
    await expect(tree.getByText('SeoMeta')).toBeVisible();
  });
}

test('a sidebar is tighter when compact, and roomier when comfortable', async ({ page }) => {
  await open(page);
  const groups = nav(page, 'Collapsible');
  const [first, second] = [groups.getByRole('link').first(), groups.getByRole('link').nth(1)];
  for (const [density, row, heading, between, icon] of [
    ['compact', '6px 10px', '6px 10px 2px', 2, '8px'],
    ['comfortable', '10px 14px', '10px 14px 6px', 4, '12px'],
  ] as const) {
    await page.locator('html').evaluate((el, d) => el.setAttribute('data-density', d), density);
    await expect.soft(first, density).toHaveCSS('padding', row);
    await expect.soft(first, density).toHaveCSS('gap', icon);
    await expect.soft(groups.locator('.rhombus-nav-list__heading').first(), density).toHaveCSS('padding', heading);
    const [above, below] = [(await first.boundingBox())!, (await second.boundingBox())!];
    expect.soft(below.y - (above.y + above.height), density).toBe(between);
  }
});

test.describe('a page list', () => {
  /** The examples are sidebars. A page list is the same markup with one class more. */
  const asPageList = (list: Locator) => list.evaluate((el) => el.classList.add('rhombus-nav-list--list'));
  const box = async (at: Locator) => (await at.boundingBox())!;

  test.beforeEach(async ({ page }) => {
    await open(page);
    await setLook(page, M3);
  });

  test('has every arrow on one line, and the labels a level down under those above', async ({ page }) => {
    const tree = nav(page, 'Docs');
    await asPageList(tree);
    const { x, width } = await box(tree);
    for (const name of ['AppShell', 'Theming', 'Reference', 'Changelog']) {
      const row = tree.locator('.rhombus-nav-list__item', { has: page.getByText(name, { exact: true }) });
      const label = await box(row.locator('.rhombus-nav-list__label'));
      expect.soft((await box(row)).height, name).toBe(56);
      expect.soft(label.x - x, name).toBe(56);
    }
    const arrows = tree.locator('.rhombus-nav-list__chevron svg');
    await expect(arrows).toHaveCount(3);
    for (const arrow of await arrows.all()) {
      const at = await box(arrow);
      expect.soft(x + width - (at.x + at.width)).toBe(16);
    }
    // The button that opens a row which is also a link fills the end of it.
    const row = await box(tree.getByRole('link', { name: 'AppShell' }));
    const toggle = await box(tree.getByRole('button', { name: 'Toggle AppShell' }));
    expect(toggle).toMatchObject({ x: row.x + row.width, width: 56, height: 56 });
  });

  test('has a heading over the rows where they have no icon', async ({ page }) => {
    const list = nav(page, 'Components');
    await asPageList(list);
    const { x } = await box(list);
    for (const text of ['Primitives', 'Button']) {
      const at = await list.getByText(text, { exact: true }).evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect().left;
      });
      expect.soft(at - x, text).toBe(16);
    }
  });

  test('has 48px to touch on a heading that opens and closes its group', async ({ page }) => {
    const groups = nav(page, 'Collapsible');
    await asPageList(groups);
    const { x, width } = await box(groups);
    for (const name of ['Account', 'Archived']) {
      const heading = await box(groups.getByRole('button', { name }));
      expect.soft(heading, name).toMatchObject({ x, width, height: 48 });
      const text = await box(groups.getByRole('button', { name }).getByText(name));
      expect.soft(text.x - x, name).toBe(56);
      expect.soft(Math.abs(text.y + text.height / 2 - (heading.y + 24)), name).toBeLessThan(1);
      // Clear of the line above it, whose 1px the group's box starts with.
      const group = groups.locator('.rhombus-nav-list__section').filter({ hasText: name });
      expect.soft(heading.y - (await box(group)).y, name).toBe(1);
    }
  });

  test('has 48px rows when compact, and 64px ones when comfortable', async ({ page }) => {
    const groups = nav(page, 'Collapsible');
    await asPageList(groups);
    const row = groups.getByRole('link').first();
    for (const [density, height] of [['compact', 48], ['comfortable', 64]] as const) {
      await page.locator('html').evaluate((el, d) => el.setAttribute('data-density', d), density);
      const at = await box(row);
      expect.soft(at.height, density).toBe(height);
      expect.soft((await box(row.locator('svg'))).x - at.x, density).toBe(16);
      expect.soft((await box(groups.getByRole('link').nth(1))).y, density).toBe(at.y + height);
    }
  });

  test('fills the row you are on, in the colours a sidebar uses', async ({ page }) => {
    // Without a query, the page's own row is the one you are on.
    await open(page, '');
    await setLook(page, M3);
    const list = nav(page, 'Demo');
    const row = list.locator('[aria-current="page"]');
    const look = () =>
      row.evaluate((el) => {
        const { backgroundColor, color } = getComputedStyle(el);
        return { backgroundColor, color, icon: getComputedStyle(el.querySelector('svg')!).color };
      });
    const sidebar = await look();
    await asPageList(list);
    expect(await look()).toEqual(sidebar);
    await expect(row).toHaveCSS('border-radius', '0px');
    // The fill says it, so the words don't move.
    await expect(row).toHaveCSS('font-weight', '400');
  });
});
