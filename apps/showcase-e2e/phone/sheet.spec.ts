import { expect, test, type Page } from '@playwright/test';
import { openSheet } from '../support/phone-app';

/** A bottom sheet on a phone. Side sheets and dialogs: tests/footer-actions.spec.ts. */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(({ page }) => page.goto('/'));

const buttons = (page: Page) =>
  page.locator('.rhombus-sheet__footer button').evaluateAll((all) =>
    all.map((button) => {
      const { left, top, right, bottom } = button.getBoundingClientRect();
      return { left, top, right, bottom };
    }),
  );
/** Where the footer's content ends, at 390px wide. */
const END = 390 - 24;

test('its buttons stand 8px apart, and wrap when they run out of room', async ({ page }) => {
  await openSheet(page);
  const [cancel, save] = await buttons(page);
  expect(save.left - cancel.right).toBe(8);
  expect(save.right).toBe(END);
  // The row is as wide as the footer, so an app can stretch its buttons.
  expect((await page.locator('[rhombusSheetActions]').boundingBox())!.width).toBe(END - 24);

  await page.locator('[rhombusSheetActions]').evaluate((row) => {
    for (const label of row.querySelectorAll('.mdc-button__label')) label.textContent += ' and go back to the list';
    row.append(row.firstElementChild!.cloneNode(true));
  });
  const [first, second, third] = await buttons(page);
  expect([first.right, second.right, third.right]).toEqual([END, END, END]);
  expect([second.top - first.bottom, third.top - second.bottom]).toEqual([8, 8]);
});

test('an app stacks them its own way with one rule, even one that loads first', async ({ page }) => {
  // The kit's own rules arrive with the first sheet, after the app's.
  await page.addStyleTag({
    content: '[rhombusSheetActions] { flex-direction: column; align-items: flex-end; gap: 20px; }',
  });
  await openSheet(page);
  const [cancel, save] = await buttons(page);
  expect(save.top - cancel.bottom).toBe(20);
  expect([cancel.right, save.right]).toEqual([END, END]);
});

test('with no buttons there is no footer', async ({ page }) => {
  await openSheet(page);
  await page.locator('[rhombusSheetActions]').evaluate((row) => row.remove());
  await expect(page.locator('.rhombus-sheet__footer')).toBeHidden();
});

for (const bar of ['header', 'footer'] as const) {
  test(`nothing shows through its ${bar}`, async ({ page }) => {
    await openSheet(page);
    const photo = page.locator('rhombus-button', { hasText: 'Add a photo' });
    const behind = await photo.evaluate((button, name) => {
      const middle = (el: Element) => {
        const { top, bottom } = el.getBoundingClientRect();
        return (top + bottom) / 2;
      };
      const sheet = button.closest('.cdk-dialog-container')!;
      const offset = () => middle(button) - middle(sheet.querySelector(`.rhombus-sheet__${name}`)!);
      // Twice, since the header moves until the handle above it has scrolled away.
      sheet.scrollTop += offset();
      sheet.scrollTop += offset();
      return Math.abs(offset()) < 1;
    }, bar);
    expect(behind).toBe(true);

    // By eye, since a tap lands on the bar either way.
    const picture = async () => (await page.locator(`.rhombus-sheet__${bar}`).screenshot()).toString('base64');
    await photo.evaluate((button) => (button.style.visibility = 'hidden'));
    const empty = await picture();
    // Material lifts a button's label to 1, and a table's sticky cells to 10.
    for (const level of ['auto', '10']) {
      await photo.evaluate((button, z) => {
        button.style.cssText = `position: relative; z-index: ${z}`;
      }, level);
      expect((await picture()) === empty, `z-index: ${level}`).toBe(true);
    }
  });
}

test('what gets focus stops 8px clear of its header and footer, or more', async ({ page }) => {
  await openSheet(page);
  const room: number[] = [];
  // Twelve fields and a button, down and back up.
  for (const key of [...Array(13).fill('Tab'), ...Array(12).fill('Shift+Tab')]) {
    await page.keyboard.press(key);
    room.push(
      await page.locator('.rhombus-sheet__body :focus').evaluate((el) => {
        const box = (of: Element) => of.getBoundingClientRect();
        const bar = (name: string) => box(document.querySelector(`.rhombus-sheet__${name}`)!);
        const { top, bottom } = box(el.closest('.mat-mdc-text-field-wrapper') ?? el);
        return Math.min(top - bar('header').bottom, bar('footer').top - bottom);
      }),
    );
  }
  expect(Math.min(...room)).toBeGreaterThanOrEqual(8);
});

test('focus on a button in its footer leaves the body where it is', async ({ page }) => {
  await openSheet(page);
  await expect(page.getByRole('button', { name: 'Close' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Save' })).toBeFocused();
  expect(await page.locator('.cdk-dialog-container').evaluate((el) => el.scrollTop)).toBe(0);
});

test('a long title in one piece wraps', async ({ page }) => {
  await openSheet(page);
  await page.getByRole('heading', { name: 'Edit item' }).evaluate((title) => (title.textContent = 'W'.repeat(60)));
  expect(await page.locator('.cdk-dialog-container').evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  const close = (await page.getByRole('button', { name: 'Close' }).boundingBox())!;
  expect(close.x + close.width).toBe(END);
});

test('it closes at once when nothing may move, and slides out otherwise', async ({ page }) => {
  const close = () =>
    page.getByRole('button', { name: 'Close' }).evaluate((button: HTMLElement) => {
      const sheet = button.closest('.cdk-dialog-container')!;
      button.click();
      const slides = sheet.getAnimations().length > 0;
      return new Promise((done) => setTimeout(() => done({ slides, open: sheet.isConnected }), 50));
    });
  await openSheet(page);
  expect(await close()).toEqual({ slides: false, open: false });

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openSheet(page);
  expect(await close()).toEqual({ slides: true, open: true });
  await expect(page.locator('rhombus-sheet')).toHaveCount(0);
});
