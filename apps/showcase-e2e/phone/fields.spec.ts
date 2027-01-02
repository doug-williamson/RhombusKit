import { expect, test, type Locator, type Page } from '@playwright/test';
import { openTab } from '../support/phone-app';

/** What is inside a text field, and where a finger reaches it. */
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  // Or a place read right after a change is still the old one.
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
  await openTab(page, 'Fields');
});

const box = async (at: Locator) => (await at.boundingBox())!;
const middle = ({ y, height }: { y: number; height: number }) => y + height / 2;
/** How far apart two parts on one line are. Up to half a pixel is the font's: its letters can be an odd number tall. */
const apart = (a: { y: number; height: number }, b: { y: number; height: number }) => Math.abs(middle(a) - middle(b));

/** A field, its text, and something the app put in it. */
async function measure(page: Page, label: string, part: string) {
  const text = page.getByLabel(label, { exact: true });
  const field = page.locator('.mat-mdc-text-field-wrapper').filter({ has: text });
  return { text: await box(text), field: await box(field), part: await box(field.locator(part)) };
}

/** Angular draws a moment after an event, so this waits until it has drawn the focus, and its end. */
async function typeAndLeave(page: Page, input: Locator, text: string) {
  const field = page.locator('mat-form-field').filter({ has: input });
  await input.fill(text);
  await expect(field).toHaveClass(/mat-focused/);
  await input.blur();
  await expect(field).not.toHaveClass(/mat-focused/);
}

test('an icon before the text stands 12px from the edge, and the text 16px from the icon', async ({ page }) => {
  const plain = await measure(page, 'Name', 'input');
  expect(plain.text.x - plain.field.x).toBe(16);

  const { field, part: icon, text } = await measure(page, 'Search', 'svg');
  expect(field.height).toBe(56);
  expect(icon.x - field.x).toBe(12);
  expect(text.x - (icon.x + icon.width)).toBe(16);
  expect(middle(icon)).toBeCloseTo(middle(field), 0);
});

test('a button after the text has its icon 12px from the edge', async ({ page }) => {
  const { field, part: icon, text } = await measure(page, 'Code', 'svg');
  expect(field.height).toBe(56);
  expect(field.x + field.width - (icon.x + icon.width)).toBe(12);
  expect(middle(icon)).toBeCloseTo(middle(field), 0);
  const button = await box(page.getByRole('button', { name: 'Clear code' }));
  expect(text.x + text.width).toBeLessThanOrEqual(button.x);
});

test('a unit stands on the same line as the number, before it or after it', async ({ page }) => {
  const price = await measure(page, 'Price', 'text="$"');
  expect(price.field.height).toBe(56);
  expect(price.part.x + price.part.width).toBe(price.text.x);
  expect(apart(price.part, price.text)).toBeLessThan(1);

  const discount = await measure(page, 'Discount', 'text="%"');
  expect(discount.field.height).toBe(56);
  expect(discount.part.x).toBe(discount.text.x + discount.text.width);
  expect(apart(discount.part, discount.text)).toBeLessThan(1);

  // An empty field's label would stand in the place of its text, so right beside the unit.
  await typeAndLeave(page, page.getByLabel('Price', { exact: true }), '');
  const label = await box(page.locator('label').filter({ hasText: 'Price' }));
  expect(label.y + label.height).toBeLessThanOrEqual(price.part.y);
});

test('a field with no label shows its placeholder, and keeps its outline whole', async ({ page }) => {
  const input = page.locator('input[placeholder="No label"]');
  const field = page.locator('mat-form-field').filter({ has: input });
  const look = () =>
    input.evaluate((el) => {
      const notch = el.closest('mat-form-field')!.querySelector('.mdc-notched-outline__notch');
      return {
        placeholder: getComputedStyle(el, '::placeholder').opacity,
        gap: notch ? notch.getBoundingClientRect().width : 0,
      };
    });
  await expect(field.locator('label')).toHaveCount(0);
  expect(await look()).toEqual({ placeholder: '1', gap: 0 });
  await typeAndLeave(page, input, 'Milk');
  expect((await look()).gap).toBe(0);
});

test('each number button has 48px to itself', async ({ page }) => {
  const number = page.getByLabel('Quantity', { exact: true });
  const field = page.locator('mat-form-field').filter({ has: number });
  for (const [name, step] of [['Decrement', -1], ['Increment', 1]] as const) {
    const button = field.getByRole('button', { name });
    // Two quick taps are two steps, not a zoom.
    await expect(button).toHaveCSS('touch-action', 'manipulation');
    const { x, y, width, height } = await box(button);
    expect([width, height]).toEqual([40, 40]);
    const [cx, cy, out] = [x + width / 2, y + height / 2, 23];
    for (const [dx, dy] of [[-out, 0], [out, 0], [0, -out], [0, out]]) {
      await number.fill('5');
      // A mouse, since Chromium moves a tap to the nearest button.
      await page.mouse.click(cx + dx, cy + dy);
      await expect(number, `${name} at ${dx}, ${dy}`).toHaveValue(String(5 + step));
    }
  }
});
