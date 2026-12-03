import { test, expect } from '@playwright/test';

/**
 * Number-input steppers: 40px controls (M3's icon-button size) whose hit target
 * is 48px tall, using Material's own touch-target pattern (a centred layer taller
 * than the button). The steppers are out of the tab order (the input is the
 * spinbutton), so pointer size is their whole accessibility story.
 */
test.describe('number input steppers', () => {
  test('are 40px square', async ({ page }) => {
    await page.goto('/components/number-input?tab=examples', { waitUntil: 'networkidle' });
    for (const cls of ['dec', 'inc']) {
      const box = (await page.locator(`.rhombus-number-input__btn--${cls}`).first().boundingBox())!;
      expect([cls, box.width, box.height]).toEqual([cls, 40, 40]);
    }
  });

  test('a click just outside the visual edge, inside 48px, still steps', async ({ page }) => {
    await page.goto('/components/number-input?tab=examples', { waitUntil: 'networkidle' });
    const host = page
      .locator('rhombus-number-input')
      .filter({ has: page.locator('.rhombus-number-input__btn--inc:not(:disabled)') })
      .first();
    const input = host.locator('input');
    const inc = host.locator('.rhombus-number-input__btn--inc');
    const box = (await inc.boundingBox())!;
    const before = await input.inputValue();

    // 3px above the 40px button is inside the 48px target (4px each side).
    await page.mouse.click(box.x + box.width / 2, box.y - 3);
    await expect(input).not.toHaveValue(before);
  });
});
