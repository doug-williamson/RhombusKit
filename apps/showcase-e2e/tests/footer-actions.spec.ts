import { expect, test, type Page } from '@playwright/test';
import { LOOKS, setLook } from '../support/looks';

/** The buttons in the footer of a dialog and of a side sheet. A bottom sheet: phone/sheet.spec.ts. */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const DIALOG = { path: 'confirm-dialog', trigger: 'Delete post', row: '[rhombusDialogActions]' };
const SHEET = { path: 'sheet', trigger: 'Rename project…', row: '[rhombusSheetActions]' };

async function open(page: Page, { path, trigger, row }: typeof DIALOG): Promise<void> {
  await page.goto(`/components/${path}?tab=examples`, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: trigger, exact: true }).click();
  await expect(page.locator(row)).toBeVisible();
}

/** The space between the two buttons, and from the last one to the end of the footer's content. */
const spaces = (page: Page, { row }: typeof DIALOG) =>
  page.locator(row).evaluate((el) => {
    const [first, last] = [...el.querySelectorAll('button')].map((button) => button.getBoundingClientRect());
    const footer = el.parentElement!;
    const end = footer.getBoundingClientRect().right - parseFloat(getComputedStyle(footer).paddingRight);
    return { between: last.left - first.right, after: end - last.right };
  });

for (const [name, place] of Object.entries({ 'a dialog': DIALOG, 'a side sheet': SHEET })) {
  test(`${name} sets its buttons 12px apart, and 8px under m3`, async ({ page }) => {
    await open(page, place);
    for (const look of LOOKS) {
      await setLook(page, look);
      const between = look.profile === 'm3' ? 8 : 12;
      await expect.poll(() => spaces(page, place), look.name).toEqual({ between, after: 0 });
    }
  });
}

test("an app's own alignment on a dialog's footer still moves the buttons", async ({ page }) => {
  await open(page, DIALOG);
  await page.addStyleTag({ content: '.rhombus-dialog__actions { justify-content: center; }' });
  const centre = await page.locator(DIALOG.row).evaluate((el) => {
    const [first, last] = [...el.querySelectorAll('button')].map((button) => button.getBoundingClientRect());
    const footer = el.parentElement!.getBoundingClientRect();
    return (first.left + last.right) / 2 - (footer.left + footer.right) / 2;
  });
  expect(Math.abs(centre)).toBeLessThan(1);
});

test('a button that is the only action, with no element around it, keeps its size', async ({ page }) => {
  await open(page, DIALOG);
  const button = page.locator('.rhombus-dialog__actions').getByRole('button', { name: 'Delete' });
  const before = await button.boundingBox();
  // What `<rhombus-button rhombusDialogActions>` renders.
  await page.locator(DIALOG.row).evaluate((row) => {
    const only = row.lastElementChild!;
    only.setAttribute('rhombusDialogActions', '');
    row.replaceWith(only);
  });
  expect(await button.boundingBox()).toEqual(before);
  expect(await button.evaluate((el) => el.parentElement!.getBoundingClientRect().width)).toBe(before!.width);
});
