import { expect, test, type Page } from '@playwright/test';
import { openTab } from '../support/phone-app';

/** A nav list as a page of its own: `appearance="list"`, out to the edges of a phone. */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  // Or a place read right after a change is still the old one.
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
  await openTab(page, 'More');
});

const list = (page: Page) => page.locator('rhombus-nav-list');

/** Where everything is, group by group. */
const measure = (page: Page) =>
  list(page).evaluate((el) => {
    const box = (at: Element | Range) => {
      const { left, right, top, bottom } = at.getBoundingClientRect();
      return { left, right, top, bottom };
    };
    const words = (at: Element) => {
      const range = document.createRange();
      range.selectNodeContents(at);
      return box(range);
    };
    return [...el.querySelectorAll('.rhombus-nav-list__section')].map((group) => {
      const heading = group.querySelector('.rhombus-nav-list__heading')!;
      return {
        top: box(group).top,
        heading: { ...box(heading), left: words(heading).left },
        rows: [...group.querySelectorAll('a')].map((row) => ({
          ...box(row),
          icon: box(row.querySelector('.rhombus-nav-list__icon')!),
          label: words(row.querySelector('.rhombus-nav-list__label')!),
          arrow: box(row.querySelector('.rhombus-nav-list__trailing-icon')!),
        })),
      };
    });
  });

test('rows are 56px tall and touch the edges and each other, with nothing drawn around them', async ({ page }) => {
  for (const { rows } of await measure(page)) {
    for (const [i, row] of rows.entries()) {
      expect.soft([row.left, row.right]).toEqual([0, 390]);
      expect.soft(row.top).toBe(rows[i - 1]?.bottom ?? row.top);
    }
  }
  const [{ rows }] = await measure(page);
  expect(rows[0].bottom - rows[0].top).toBe(56);

  const row = list(page).getByRole('link').first();
  await expect(row).toHaveCSS('border-width', '0px');
  await expect(row).toHaveCSS('border-radius', '0px');
  await expect(row).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('headings stand over the labels, and one line comes between two groups', async ({ page }) => {
  const groups = await measure(page);
  expect(groups).toHaveLength(3);
  for (const [i, { top, heading, rows }] of groups.entries()) {
    for (const { icon, label, arrow } of rows) {
      expect.soft([icon.left, icon.right, label.left, arrow.right]).toEqual([16, 40, 56, 374]);
    }
    expect.soft(heading.left).toBe(56);
    expect.soft(rows[0].top - heading.bottom).toBe(0);
    if (i) {
      // 12px, the line, and 12px more.
      expect.soft(top - groups[i - 1].rows.at(-1)!.bottom).toBe(12);
      expect.soft(heading.top - top).toBe(13);
    }
  }
});

test('a long label takes a second line, and its row grows with it', async ({ page }) => {
  const row = list(page).getByRole('link').last();
  await expect(row).toContainText('Terms of use');
  expect((await row.boundingBox())!.height).toBe(64);
  const label = row.locator('.rhombus-nav-list__label');
  const cutOff = () => label.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(await cutOff()).toBe(0);
  // Even one with no space to break at, like an address.
  await label.evaluate((el) => (el.textContent = 'example'.repeat(12)));
  expect(await cutOff()).toBe(0);
  expect((await row.boundingBox())!.width).toBe(390);
});

test("the page's own margin moves what's in a row, and the row still reaches the edges", async ({ page }) => {
  await list(page).evaluate((el) => el.style.setProperty('--rhombus-nav-list-inset', '24px'));
  for (const { heading, rows } of await measure(page)) {
    expect.soft(heading.left).toBe(64);
    for (const { left, right, icon, label, arrow } of rows) {
      expect.soft([left, right]).toEqual([0, 390]);
      expect.soft([icon.left, label.left, arrow.right]).toEqual([24, 64, 366]);
    }
  }
});
