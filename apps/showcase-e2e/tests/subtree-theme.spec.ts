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

  // Scrollbars, date pickers and other native controls go by color-scheme. Without one
  // they stay light in a dark app.
  for (const [name, dark, light] of [
    ['a RhombusKit pack', 'rhombus-dark', 'rhombus-light'],
    ['a community pack', 'community-teal-dark', 'community-teal-light'],
  ]) {
    test(`native controls follow the nearest theme: ${name}`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('rhombuskit:theme-preference', t), dark);
      await page.goto('/components/divider?tab=examples', { waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('data-theme', dark);

      const example = page.locator('section.showcase-section').first();
      const scheme = () => example.evaluate((el) => getComputedStyle(el).colorScheme);
      expect(await scheme()).toBe('dark');
      await example.evaluate((el, t) => el.setAttribute('data-theme', t), light);
      expect(await scheme()).toBe('light');
    });
  }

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
    // The slot itself, resolved in the subtree: a base default declared only at
    // <html> would hand the subtree the page theme's border.
    expect(await resolveIn(example, 'color', 'var(--rhombus-divider-color)')).toBe(subtreeBorder);
  });

  test('bottom nav takes the subtree theme, not the page theme', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rhombuskit:theme-preference', 'rhombus-light'));
    await page.goto('/components/bottom-nav?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'rhombus-light');

    const example = page
      .locator('section.showcase-section', { has: page.locator('.rhombus-bottom-nav[data-indicator="pill"]') })
      .first();
    const nav = example.locator('.rhombus-bottom-nav');
    const pill = nav.locator('.rhombus-bottom-nav__item--active .rhombus-bottom-nav__icon');
    const colours = async () => [
      await nav.evaluate((el) => getComputedStyle(el).backgroundColor),
      await pill.evaluate((el) => getComputedStyle(el).backgroundColor),
    ];
    const expected = async () => [
      await resolveIn(example, 'background-color', 'var(--surface-container)'),
      await resolveIn(example, 'background-color', 'var(--secondary)'),
    ];

    const pageColours = await expected();
    expect(await colours()).toEqual(pageColours);

    await example.evaluate((el) => el.setAttribute('data-theme', 'rhombus-dark'));
    const subtreeColours = await expected();
    expect(subtreeColours).not.toEqual(pageColours);
    expect(await colours()).toEqual(subtreeColours);
  });

  test('an error alert takes the subtree theme, not the page theme', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rhombuskit:theme-preference', 'rhombus-light'));
    await page.goto('/components/alert?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'rhombus-light');

    const example = page.locator('section.showcase-section', { has: page.locator('.rhombus-alert--error') }).first();
    const alert = example.locator('.rhombus-alert--error').first();
    const colours = async () => [
      await alert.evaluate((el) => getComputedStyle(el).backgroundColor),
      await alert.evaluate((el) => getComputedStyle(el).color),
    ];
    const expected = async () => [
      await resolveIn(example, 'background-color', 'var(--error-container)'),
      await resolveIn(example, 'color', 'var(--on-error-container)'),
    ];

    const pageColours = await expected();
    expect(await colours()).toEqual(pageColours);

    await example.evaluate((el) => el.setAttribute('data-theme', 'rhombus-dark'));
    const subtreeColours = await expected();
    expect(subtreeColours).not.toEqual(pageColours);
    expect(await colours()).toEqual(subtreeColours);
  });
});
