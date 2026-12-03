import { test, expect, type Locator } from '@playwright/test';

/**
 * Scoped themes — a `[data-theme]` subtree inside a page of another theme.
 *
 * docs/theming.md documents nesting a theme on any element. As core component
 * colours move onto base-tier slot tokens (`--rhombus-*`, M3 roles), a slot
 * whose default resolved only once at `<html>` would hand a dark subtree the
 * page's LIGHT colours. Base defaults are therefore re-declared on every
 * `[data-theme]` element (`:where(:root, [data-theme])`); this spec pins the
 * outcome on real components, in the page's other theme.
 */

/** Resolve a CSS value inside `scope`, so it inherits the subtree's tokens. */
async function resolveIn(scope: Locator, prop: string, value: string): Promise<string> {
  return scope.evaluate(
    (el, [p, v]) => {
      const probe = document.createElement('div');
      probe.style.setProperty(p, v);
      el.appendChild(probe);
      const out = getComputedStyle(probe).getPropertyValue(p);
      probe.remove();
      return out;
    },
    [prop, value] as [string, string],
  );
}

test.describe('scoped [data-theme] subtree', () => {
  test.use({ colorScheme: 'light' });

  test('divider takes the subtree theme, not the page theme', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rhombuskit:theme-preference', 'rhombus-light'));
    await page.goto('/components/divider?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'rhombus-light');

    const example = page
      .locator('section.showcase-section', { has: page.locator('.rhombus-divider') })
      .first();
    const divider = example.locator('.rhombus-divider[data-orientation="horizontal"]').first();
    const color = () =>
      divider.evaluate((el) => getComputedStyle(el).getPropertyValue('border-top-color'));

    const pageBorder = await resolveIn(example, 'color', 'var(--border)');
    expect(await color()).toBe(pageBorder);

    await example.evaluate((el) => el.setAttribute('data-theme', 'rhombus-dark'));
    const subtreeBorder = await resolveIn(example, 'color', 'var(--border)');
    // Guard against a vacuous pass: the two themes' borders must differ.
    expect(subtreeBorder).not.toBe(pageBorder);
    expect(await color()).toBe(subtreeBorder);
  });
});
