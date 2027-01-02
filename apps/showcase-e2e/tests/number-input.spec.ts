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

/** Two round icon buttons inside the field, where classic has one box with a divider. */
test.describe('number input steppers under m3', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rhombuskit:profile', 'm3'));
    await page.goto('/components/number-input?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
  });

  test('are round, with no box around them and no line between them', async ({ page }) => {
    const host = page.locator('rhombus-number-input').first();
    for (const part of ['spinner', 'btn--dec', 'btn--inc']) {
      await expect(host.locator(`.rhombus-number-input__${part}`), part).toHaveCSS('border-width', '0px');
    }
    const box = async (selector: string) => (await host.locator(selector).boundingBox())!;
    const field = await box('.mat-mdc-text-field-wrapper');
    const [dec, inc] = [await box('.rhombus-number-input__btn--dec'), await box('.rhombus-number-input__btn--inc')];
    for (const { width, height } of [dec, inc]) expect([width, height]).toEqual([40, 40]);
    await expect(host.locator('.rhombus-number-input__btn--inc')).toHaveCSS('border-radius', '9999px');
    // Each has a 48px target, so those meet between the two and end with the field.
    expect(inc.x - (dec.x + dec.width)).toBe(8);
    expect(field.x + field.width - (inc.x + inc.width)).toBe(4);
    expect(field.height).toBe(56);
    const sign = await box('.rhombus-number-input__btn--inc svg');
    expect([sign.width, sign.height]).toEqual([20, 20]);
  });

  test('one that is off is in the off colour, and not faded on top', async ({ page }) => {
    const button = page.locator('.rhombus-number-input__btn--inc:disabled').first();
    await expect(button).toHaveCSS('opacity', '1');
    const off = await page.evaluate(() => {
      const probe = document.createElement('i');
      probe.style.color = 'var(--text-disabled)';
      document.body.append(probe);
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    });
    await expect(button).toHaveCSS('color', off);
  });

  test('a hovered one is tinted in its own colour, and a pressed one more', async ({ page }) => {
    const button = page.locator('.rhombus-number-input__btn--inc').first();
    const tint = (state: string) =>
      button.evaluate((el, opacity) => {
        const probe = document.createElement('i');
        probe.style.color = getComputedStyle(el).color;
        probe.style.backgroundColor = `color-mix(in srgb, currentColor calc(var(${opacity}) * 100%), transparent)`;
        el.after(probe);
        const { backgroundColor } = getComputedStyle(probe);
        probe.remove();
        return backgroundColor;
      }, `--state-${state}-opacity`);
    await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await button.hover();
    await expect(button).toHaveCSS('background-color', await tint('hover'));
    await page.mouse.down();
    await expect(button).toHaveCSS('background-color', await tint('pressed'));
  });
});
