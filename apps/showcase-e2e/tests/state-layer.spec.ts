import { test, expect, type Locator, type Page } from '@playwright/test';
import { LOOKS, setLook } from '../support/looks';
import { installPageTools, type Rgba } from '../support/page-tools';

/**
 * Hover state layers: the content colour at the state-layer opacity.
 *
 * Material paints a hovered menu item or option with
 * `--mat-<component>-hover-state-layer-color`, a finished colour that already
 * carries the hover opacity (`color-mix(on-surface 8%, transparent)` by
 * default). RhombusKit used to set it to an opaque surface step one notch from
 * the panel's own surface, so hover read as nearly invisible. A list item
 * instead paints a `::before` layer in the token colour at the state-layer
 * opacity, so its token takes the plain content colour.
 *
 * Plan: hover → read the item's computed background → compare with the
 * expected mix resolved in the same page.
 */

/** Resolve a CSS value to its computed form in `page`. */
async function resolve(page: Page, prop: string, value: string): Promise<string> {
  return page.evaluate(
    ([p, v]) => {
      const el = document.createElement('div');
      el.style.setProperty(p, v);
      document.body.appendChild(el);
      const out = getComputedStyle(el).getPropertyValue(p);
      el.remove();
      return out;
    },
    [prop, value] as [string, string],
  );
}

const css = (loc: Locator, prop: string, pseudo?: string) =>
  loc.evaluate(
    (el, [p, ps]) => getComputedStyle(el, ps ?? null).getPropertyValue(p),
    [prop, pseudo] as [string, string | undefined],
  );

/** Material's hover layer: on-surface at the hover state-layer opacity. */
const HOVER_LAYER =
  'color-mix(in srgb, var(--mat-sys-on-surface) calc(var(--mat-sys-hover-state-layer-opacity) * 100%), transparent)';

test.describe('hover state layers', () => {
  test.use({ colorScheme: 'light' });

  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('rhombuskit:theme-preference', 'rhombus-light'));
  });

  test('menu item hover is the content colour at the hover opacity', async ({ page }) => {
    await page.goto('/components/menu?tab=examples', { waitUntil: 'networkidle' });
    await page.locator('rhombus-menu button').first().click();
    const item = page.locator('.mat-mdc-menu-panel [role="menuitem"]:not([disabled])').first();
    await item.waitFor({ state: 'visible' });
    await item.hover();

    expect(await css(item, 'background-color')).toBe(await resolve(page, 'background-color', HOVER_LAYER));
  });

  test('a danger menu item hovers in the error colour, like a danger list row', async ({ page }) => {
    await page.goto('/components/menu?tab=examples', { waitUntil: 'networkidle' });
    // The page's own example (the header's Guides menu is a rhombus-menu too).
    await page.getByRole('button', { name: 'Document actions' }).first().click();
    const danger = page.locator('.rhombus-menu__item--danger').first();
    await danger.waitFor({ state: 'visible' });
    await danger.hover();

    expect(await css(danger, 'background-color')).toBe(
      await resolve(
        page,
        'background-color',
        'color-mix(in srgb, var(--error) calc(var(--mat-sys-hover-state-layer-opacity) * 100%), transparent)',
      ),
    );
  });

  test('select option hover is the content colour at the hover opacity', async ({ page }) => {
    await page.goto('/components/select?tab=examples', { waitUntil: 'networkidle' });
    await page.locator('rhombus-select .mat-mdc-select-trigger').first().click();
    const option = page.locator('.rhombus-select-panel [role="option"]:not([aria-disabled="true"])').last();
    await option.waitFor({ state: 'visible' });
    await option.hover();

    expect(await css(option, 'background-color')).toBe(await resolve(page, 'background-color', HOVER_LAYER));
  });

  test('autocomplete option hover is the content colour at the hover opacity', async ({ page }) => {
    await page.goto('/components/autocomplete?tab=examples', { waitUntil: 'networkidle' });
    const input = page.locator('rhombus-autocomplete input').first();
    await input.click();
    await input.pressSequentially('a');
    const option = page.locator('.mat-mdc-autocomplete-panel [role="option"]').last();
    await option.waitFor({ state: 'visible' });
    await option.hover();

    expect(await css(option, 'background-color')).toBe(await resolve(page, 'background-color', HOVER_LAYER));
  });

  test('a danger selection-list row hovers in the error colour', async ({ page }) => {
    await page.goto('/components/selection-list?tab=examples', { waitUntil: 'networkidle' });
    const danger = page.locator('.rhombus-selection-list__danger').first();
    await danger.hover();

    expect(await css(danger, 'background-color', '::before')).toBe(
      await resolve(page, 'background-color', 'var(--error)'),
    );
  });
});

const M3_LOOKS = LOOKS.filter(({ profile }) => profile === 'm3');

/** How far the colour behind something is from its own at rest, as contrast, while it is hovered and then pressed. */
async function tints(page: Page, target: Locator, ground: (at: Locator) => Promise<Rgba>) {
  await page.mouse.move(0, 0);
  const rest = await ground(target);
  const change = async () => {
    const now = await ground(target);
    return page.evaluate(([a, b]) => window.pageTools.ratio(a, b), [rest, now] as const);
  };
  await target.hover();
  const hover = await change();
  await page.mouse.down();
  const press = await change();
  // Let go somewhere else, or it would be a click.
  await page.mouse.move(0, 0);
  await page.mouse.up();
  return { hover, press };
}

test.describe('buttons', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  /** The colour behind a button's label, with the layers Material draws over it. */
  const ground = (button: Locator) =>
    button.evaluate((el) => {
      const { rgba, over, backdrop } = window.pageTools;
      const hover = getComputedStyle(el.querySelector('.mat-mdc-button-persistent-ripple')!, '::before');
      const layers = [hover, ...[...el.querySelectorAll('.mat-ripple-element')].map((wave) => getComputedStyle(wave))];
      return layers.reduce((under, layer) => {
        const [r, g, b, a] = rgba(layer.backgroundColor);
        return over([r, g, b, a * +layer.opacity], under);
      }, backdrop(el)!);
    });

  // Classic is frozen until it goes: a danger button turns pale, and a ghost one gets a fill.
  test('in classic a danger or ghost one still swaps its fill', async ({ page }) => {
    await page.goto('/components/button?tab=examples', { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
    await setLook(page, LOOKS[2]);
    for (const [variant, fill] of [['danger', '--error-bg'], ['ghost', '--surface-1']]) {
      const button = page.locator(`[data-cell="${variant}/filled"]`).getByRole('button');
      await button.hover();
      const expected = await button.evaluate((el, name) => {
        const probe = document.createElement('i');
        probe.style.backgroundColor = `var(${name})`;
        el.after(probe);
        const { backgroundColor } = getComputedStyle(probe);
        probe.remove();
        return backgroundColor;
      }, fill);
      await expect(button, variant).toHaveCSS('background-color', expected);
    }
  });

  for (const look of M3_LOOKS) {
    test(`under ${look.name} each one shows a hover, then a press, and keeps its colour`, async ({ page }) => {
      await page.addInitScript(installPageTools);
      await page.goto('/components/button?tab=examples', { waitUntil: 'networkidle' });
      await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
      await setLook(page, look);

      const cells = page.locator('[data-cell]:has(button:enabled)');
      await expect(cells).toHaveCount(20);
      for (const cell of await cells.all()) {
        const name = await cell.getAttribute('data-cell');
        const { hover, press } = await tints(page, cell.getByRole('button'), ground);
        // A tint you can see, and no more than a tint: M3 never swaps the fill.
        expect.soft(hover, `${name}: hover`).toBeGreaterThan(1.1);
        expect.soft(press, `${name}: press`).toBeGreaterThan(hover + 0.03);
        expect.soft(press, `${name}: press`).toBeLessThan(1.5);
      }
    });
  }
});

test.describe('a nav list', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  const open = async (page: Page, look: (typeof LOOKS)[number]) => {
    await page.addInitScript(installPageTools);
    await page.goto('/components/nav-list?tab=examples', { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
    await setLook(page, look);
  };

  for (const look of M3_LOOKS) {
    test(`under ${look.name} what you point at takes a tint of its own colour, and a stronger one as you press`, async ({
      page,
    }) => {
      await open(page, look);
      const list = (name: string) => page.getByRole('navigation', { name, exact: true });
      const parts = {
        row: list('Docs').getByRole('link').first(),
        arrow: list('Docs').getByRole('button').first(),
        heading: list('Collapsible').getByRole('button').first(),
        'row of a page list': list('Links').getByRole('link').first(),
      };
      for (const [name, part] of Object.entries(parts)) {
        const expectTint = async (state: 'hover' | 'pressed') => {
          const own = await css(part, 'color');
          const tint = `color-mix(in srgb, ${own} calc(var(--state-${state}-opacity) * 100%), transparent)`;
          expect.soft(await css(part, 'background-color'), `${name}, ${state}`).toBe(
            await resolve(page, 'background-color', tint),
          );
        };
        await part.hover();
        await expectTint('hover');
        await page.mouse.down();
        await expectTint('pressed');
        // Let go somewhere else, or it would be a click.
        await page.mouse.move(0, 0);
        await page.mouse.up();
      }
    });

    test(`under ${look.name} a page list's row shows a hover, then a press, and its icon stays quieter than its label`, async ({
      page,
    }) => {
      await open(page, look);
      const row = page.getByRole('navigation', { name: 'Links' }).getByRole('link').first();
      const colours = () =>
        row.evaluate((el) =>
          ['.rhombus-nav-list__icon', '.rhombus-nav-list__label'].map((s) => getComputedStyle(el.querySelector(s)!).color),
        );
      const rest = await colours();
      expect(rest[0]).not.toBe(rest[1]);
      const { hover, press } = await tints(page, row, (at) => at.evaluate((el) => window.pageTools.backdrop(el)!));
      expect(hover).toBeGreaterThan(1.1);
      expect(press).toBeGreaterThan(hover + 0.03);
      expect(press).toBeLessThan(1.5);
      await row.hover();
      expect(await colours()).toEqual(rest);
    });
  }
});
