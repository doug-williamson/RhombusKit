import { test, expect, type Locator, type Page } from '@playwright/test';
import { contrastRatio } from '../../../packages/theme-builder/src/color-math';
import { LOOKS, setLook, toClassic } from '../support/looks';

/**
 * Core components under the m3 profile (`data-profile="m3"`), which the docs site
 * starts in, one describe per family. Classic rendering is held by the visual
 * comparison (`pnpm vr`); these assertions pin what the m3 profile must change,
 * computed in a real browser. The few about Classic switch to it.
 */

/** Resolve a CSS value (e.g. `var(--field-height)`) to its computed form for `prop`. */
function resolve(page: Page, prop: string, value: string): Promise<string> {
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

const css = (loc: Locator, prop: string) =>
  loc.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);

/** Seed the stored theme before any script runs. */
async function seedTheme(page: Page, theme = 'rhombus-light') {
  await page.addInitScript((t) => localStorage.setItem('rhombuskit:theme-preference', t), theme);
}

test.describe('button appearances in classic', () => {
  test('tonal and elevated buttons take the classic button corner', async ({ page }) => {
    await page.goto('/components/button?tab=examples', { waitUntil: 'networkidle' });
    await toClassic(page);
    for (const cell of ['primary/tonal', 'primary/elevated']) {
      const button = page.locator(`[data-cell="${cell}"] button`);
      expect(await css(button, 'border-top-left-radius')).toBe(
        await resolve(page, 'border-top-left-radius', 'var(--radius-sm)'),
      );
    }
  });
});

test.describe('button under m3', () => {
  test.beforeEach(async ({ page }) => {
    await seedTheme(page);
    await page.goto('/components/button?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
  });

  test('a lg button is as tall as a text field', async ({ page }) => {
    const lg = page.getByRole('button', { name: 'Large', exact: true });
    const height = (await lg.boundingBox())!.height;
    expect(height).toBe(parseFloat(await resolve(page, 'height', 'var(--field-height)')));
    expect(height).toBe(56);
  });

  test('sm and md labels are label-large, and a lg one is title-medium', async ({ page }) => {
    for (const [name, role, height] of [
      ['Small', 'label-large', 32],
      ['Medium', 'label-large', 40],
      ['Large', 'title-medium', 56],
    ] as const) {
      const button = page.getByRole('button', { name, exact: true });
      await expectRole(page, button, role);
      expect((await button.boundingBox())!.height, name).toBe(height);
    }
  });

  test('hover adds no shadow', async ({ page }) => {
    const button = page.getByRole('button', { name: 'Primary', exact: true });
    await button.hover();
    expect(await css(button, 'box-shadow')).toBe('none');
  });

  test("a disabled filled button uses Material's disabled colours, not a fade", async ({ page }) => {
    const disabled = page.getByRole('button', { name: 'Disabled', exact: true });
    await expect(disabled).toBeDisabled();
    expect(await css(disabled, 'opacity')).toBe('1');
    expect(await css(disabled, 'background-color')).toBe(
      await resolve(page, 'background-color', 'color-mix(in srgb, var(--mat-sys-on-surface) 12%, transparent)'),
    );
  });

  test('tonal and elevated buttons take the full corner', async ({ page }) => {
    for (const cell of ['primary/tonal', 'primary/elevated']) {
      const button = page.locator(`[data-cell="${cell}"] button`);
      expect(await css(button, 'border-top-left-radius')).toBe(
        await resolve(page, 'border-top-left-radius', 'var(--radius-full)'),
      );
    }
  });

  test('a hovered elevated button keeps its elevation', async ({ page }) => {
    const elevated = page.locator('[data-cell="primary/elevated"] button');
    await elevated.hover();
    expect(await css(elevated, 'box-shadow')).not.toBe('none');
  });

  test("a danger button is M3's error pair, and so is a danger badge", async ({ page }) => {
    const pair = [
      await resolve(page, 'background-color', 'var(--error)'),
      await resolve(page, 'color', 'var(--rhombus-sys-on-error)'),
    ];
    const painted = async (loc: Locator) => [await css(loc, 'background-color'), await css(loc, 'color')];
    expect(await painted(page.locator('[data-cell="danger/filled"] button'))).toEqual(pair);

    await page.goto('/components/badge?tab=examples', { waitUntil: 'networkidle' });
    expect(await painted(page.locator('[data-variant="danger"] .mat-badge-content').first())).toEqual(pair);
  });

  test('a ghost icon button is fully rounded with an on-surface-variant glyph', async ({ page }) => {
    const edit = page.getByRole('button', { name: 'Edit', exact: true });
    expect(await css(edit, 'border-top-left-radius')).toBe(
      await resolve(page, 'border-top-left-radius', 'var(--radius-full)'),
    );
    expect(await css(edit.locator('mat-icon, rhombus-icon').first(), 'color')).toBe(
      await resolve(page, 'color', 'var(--on-surface-variant)'),
    );
  });

  test('an outlined or text icon button is on-surface-variant, hover and press included', async ({ page }) => {
    const neutral = await resolve(page, 'color', 'var(--on-surface-variant)');
    const pressed = await resolve(
      page,
      'background-color',
      'color-mix(in srgb, var(--on-surface-variant) calc(var(--state-pressed-opacity) * 100%), transparent)',
    );
    for (const name of ['Settings', 'Back to Card']) {
      const button = page.locator(`rhombus-button [aria-label="${name}"]`);
      await button.hover();
      await page.mouse.down();
      const hover = button.locator('.mat-mdc-button-persistent-ripple');
      expect([
        name,
        await css(button, 'color'),
        await hover.evaluate((el) => getComputedStyle(el, '::before').backgroundColor),
        await css(button.locator('.mat-ripple-element').first(), 'background-color'),
      ]).toEqual([name, neutral, neutral, pressed]);
      // Let go somewhere else, because one of the two is a link.
      await page.mouse.move(0, 0);
      await page.mouse.up();
    }
  });

  test('only an icon button with no fill, in no colour of its own, turns neutral', async ({ page }) => {
    const colours = () =>
      page
        .locator('[data-cell]:not([data-cell^="ghost/"]) button')
        .evaluateAll((buttons) =>
          buttons.map((b) => [b.parentElement!.dataset['cell'], getComputedStyle(b).color] as const),
        );
    const labels = new Map(await colours());
    // What [iconButton] adds.
    await page
      .locator('[data-cell] button')
      .evaluateAll((buttons) => buttons.forEach((b) => b.classList.add('rhombus-button--icon-button')));
    const changed = (await colours()).filter(([cell, colour]) => labels.get(cell) !== colour).map(([cell]) => cell);
    expect(changed).toEqual(['primary/outlined', 'primary/text']);
  });
});

test('an m3 field is outlined in the outline role, and in on-surface on hover', async ({ page }) => {
  await seedTheme(page);
  await page.goto('/components/input?tab=examples', { waitUntil: 'networkidle' });
  const field = page.locator('mat-form-field').first();
  const line = field.locator('.mdc-notched-outline__leading');
  await expect(line).toHaveCSS('border-top-color', await resolve(page, 'color', 'var(--border-strong)'));
  await field.hover();
  await expect(line).toHaveCSS('border-top-color', await resolve(page, 'color', 'var(--text-primary)'));
});

test.describe('bottom nav under m3', () => {
  test.beforeEach(async ({ page }) => {
    await seedTheme(page);
    await page.goto('/components/bottom-nav?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
  });

  const pillNav = (page: Page) => page.locator('.rhombus-bottom-nav[data-indicator="pill"]').first();
  const colorNav = (page: Page) => page.locator('.rhombus-bottom-nav[data-indicator="color"]').first();

  test('the bar is 64px on surface-container with no top hairline', async ({ page }) => {
    const nav = pillNav(page);
    expect(await css(nav, 'background-color')).toBe(
      await resolve(page, 'background-color', 'var(--surface-container)'),
    );
    expect(await css(nav, 'border-top-width')).toBe('0px');
    const item = nav.locator('.rhombus-bottom-nav__item').first();
    expect((await item.boundingBox())!.height).toBe(64);
  });

  test('the active indicator is a 64x32 secondary pill with an on-secondary icon', async ({ page }) => {
    const icon = pillNav(page).locator('.rhombus-bottom-nav__item--active .rhombus-bottom-nav__icon');
    const box = (await icon.boundingBox())!;
    expect([box.width, box.height]).toEqual([64, 32]);
    expect(await css(icon, 'background-color')).toBe(
      await resolve(page, 'background-color', 'var(--secondary)'),
    );
    expect(await css(icon, 'color')).toBe(await resolve(page, 'color', 'var(--on-secondary)'));
  });

  test('labels are label-medium: secondary when active, on-surface-variant otherwise', async ({ page }) => {
    const nav = pillNav(page);
    const active = nav.locator('.rhombus-bottom-nav__item--active .rhombus-bottom-nav__label');
    const inactive = nav.locator('.rhombus-bottom-nav__item:not(.rhombus-bottom-nav__item--active) .rhombus-bottom-nav__label').first();
    expect(await css(active, 'color')).toBe(await resolve(page, 'color', 'var(--secondary)'));
    expect(await css(inactive, 'color')).toBe(await resolve(page, 'color', 'var(--on-surface-variant)'));
    for (const [prop, role] of [
      ['font-size', 'size'],
      ['line-height', 'line-height'],
      ['font-weight', 'weight'],
      ['letter-spacing', 'tracking'],
    ] as const) {
      expect(await css(active, prop)).toBe(await resolve(page, prop, `var(--type-label-medium-${role})`));
    }
  });

  test('the icon sits 4px above its label', async ({ page }) => {
    const item = pillNav(page).locator('.rhombus-bottom-nav__item--active');
    const icon = (await item.locator('.rhombus-bottom-nav__icon').boundingBox())!;
    const label = (await item.locator('.rhombus-bottom-nav__label').boundingBox())!;
    expect(label.y - (icon.y + icon.height)).toBe(4);
  });

  test('picking a tab moves nothing in the bar, and a badge stays on its icon', async ({ page }) => {
    const items = pillNav(page).locator('.rhombus-bottom-nav__item');
    const places = () =>
      items.evaluateAll((all) =>
        all.map((item) =>
          [...item.querySelectorAll('svg, .mat-badge-content, .rhombus-bottom-nav__label')].map((part) => {
            const { left, top, right } = part.getBoundingClientRect();
            return { left, top, right };
          }),
        ),
      );
    const before = await places();
    for (let i = 1; i < before.length; i++) {
      await items.nth(i).click();
      await expect(items.nth(i)).toHaveAttribute('aria-current', 'page');
      expect(await places(), `tab ${i + 1}`).toEqual(before);
    }
    // The second tab has one.
    const [icon, badge] = before[1];
    expect([badge.right - icon.right, badge.top - icon.top]).toEqual([0, 0]);
  });

  // M3's navigation bar has no colour-only state, and secondary vs on-surface-variant
  // is ~1.0-1.5:1, so a colour-only active item would be imperceptible (WCAG 1.4.1).
  test('the default colour indicator still marks the active item with the pill', async ({ page }) => {
    const active = colorNav(page).locator('.rhombus-bottom-nav__item--active');
    expect(await css(active, 'color')).toBe(await resolve(page, 'color', 'var(--secondary)'));
    const icon = active.locator('.rhombus-bottom-nav__icon');
    const box = (await icon.boundingBox())!;
    expect([box.width, box.height]).toEqual([64, 32]);
    expect(await css(icon, 'background-color')).toBe(
      await resolve(page, 'background-color', 'var(--secondary)'),
    );
    expect(await css(icon, 'color')).toBe(await resolve(page, 'color', 'var(--on-secondary)'));
  });
});

test.describe('sheet dismiss', () => {
  test('the close control is a 40px icon button with a centred SVG glyph', async ({ page }) => {
    await page.goto('/components/sheet?tab=examples', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'From right', exact: true }).click();
    const close = page.locator('.cdk-overlay-container .rhombus-sheet__dismiss').getByRole('button', { name: 'Close' });
    await expect(close).toBeVisible();
    const box = (await close.boundingBox())!;
    expect([box.width, box.height]).toEqual([40, 40]);
    const glyph = (await close.locator('rhombus-icon svg').boundingBox())!;
    expect([glyph.width, glyph.height]).toEqual([24, 24]);
    expect(Math.abs(glyph.x + glyph.width / 2 - (box.x + box.width / 2))).toBeLessThan(0.5);
    expect(Math.abs(glyph.y + glyph.height / 2 - (box.y + box.height / 2))).toBeLessThan(0.5);
    await close.click();
    await expect(close).toBeHidden();
  });
});

test.describe('bottom sheet', () => {
  const container = (page: Page) => page.locator('.rhombus-sheet-panel--bottom > .cdk-dialog-container');
  const openBottom = async (page: Page) => {
    await page.goto('/components/sheet?tab=examples', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'From bottom', exact: true }).click();
    await expect(container(page)).toBeVisible();
    // Let the slide-in settle before measuring.
    await expect(page.locator('.rhombus-sheet-panel--open')).toHaveCount(1);
    await page.waitForFunction(() => {
      const el = document.querySelector('.rhombus-sheet-panel--bottom > .cdk-dialog-container');
      return !!el && getComputedStyle(el).transform === 'none';
    });
  };

  test('classic: full width from the left edge, square corners, no handle', async ({ page }) => {
    await openBottom(page);
    await toClassic(page);
    const box = (await container(page).boundingBox())!;
    expect(box.x).toBe(0);
    expect(await css(container(page), 'border-top-left-radius')).toBe('0px');
    await expect(page.locator('.rhombus-sheet__handle')).toBeHidden();
  });

  test.describe('under m3 at 412px', () => {
    test.use({ viewport: { width: 412, height: 915 } });
    test.beforeEach(async ({ page }) => seedTheme(page));

    test('shows the drag handle and 28px top corners', async ({ page }) => {
      await openBottom(page);
      const handle = page.locator('.rhombus-sheet__handle');
      await expect(handle).toBeVisible();
      const h = (await handle.boundingBox())!;
      expect([h.width, h.height]).toEqual([32, 4]);
      expect(await css(handle, 'background-color')).toBe(
        await resolve(page, 'background-color', 'color-mix(in srgb, var(--on-surface-variant) 40%, transparent)'),
      );
      expect(await css(container(page), 'border-top-left-radius')).toBe('28px');
      expect(await css(container(page), 'border-bottom-left-radius')).toBe('0px');
      expect((await container(page).boundingBox())!.width).toBe(412);
    });

    test('is surface-container-low with a title-large heading and no header divider', async ({ page }) => {
      await openBottom(page);
      expect(await css(container(page), 'background-color')).toBe(
        await resolve(page, 'background-color', 'var(--surface-container-low)'),
      );
      expect(await css(page.locator('.rhombus-sheet__header'), 'border-bottom-width')).toBe('0px');
      const title = page.locator('.rhombus-sheet__title');
      for (const [prop, role] of [
        ['font-size', 'size'],
        ['line-height', 'line-height'],
        ['font-weight', 'weight'],
      ] as const) {
        expect(await css(title, prop)).toBe(await resolve(page, prop, `var(--type-title-large-${role})`));
      }
    });
  });

  test.describe('under m3 on a desktop', () => {
    test.use({ viewport: { width: 1280, height: 800 } });
    test.beforeEach(async ({ page }) => seedTheme(page));

    test('is 40rem wide, centred, and a click beside it closes it', async ({ page }) => {
      await openBottom(page);
      const box = (await container(page).boundingBox())!;
      expect(box.width).toBe(640);
      const viewport = page.viewportSize()!;
      const docWidth = await page.evaluate(() => document.documentElement.clientWidth);
      expect(Math.abs(box.x - (docWidth - 640) / 2)).toBeLessThanOrEqual(1);
      await page.mouse.click(20, viewport.height - 20);
      await expect(container(page)).toBeHidden();
    });
  });
});

/** Assert an element's text matches an M3 type role on all four properties. */
async function expectRole(page: Page, loc: Locator, role: string) {
  for (const [prop, part] of [
    ['font-size', 'size'],
    ['line-height', 'line-height'],
    ['font-weight', 'weight'],
    ['letter-spacing', 'tracking'],
  ] as const) {
    expect([prop, await css(loc, prop)]).toEqual([prop, await resolve(page, prop, `var(--type-${role}-${part})`)]);
  }
}

test.describe('page header under m3', () => {
  test.beforeEach(async ({ page }) => {
    await seedTheme(page);
    await page.goto('/components/page-header?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
  });

  test('the title is headline-medium and the description body-large', async ({ page }) => {
    const header = page.locator('.rhombus-page-header:has(.rhombus-page-header__description)').first();
    await expectRole(page, header.locator('.rhombus-page-header__title'), 'headline-medium');
    await expectRole(page, header.locator('.rhombus-page-header__description'), 'body-large');
  });

  test('has no divider and a 16px bottom margin', async ({ page }) => {
    const header = page.locator('.rhombus-page-header:has(.rhombus-page-header__description)').first();
    expect(await css(header, 'border-bottom-width')).toBe('0px');
    expect(await css(header, 'margin-bottom')).toBe('16px');
  });
});

test.describe('alert under m3', () => {
  test.beforeEach(async ({ page }) => {
    await seedTheme(page);
    await page.goto('/components/alert?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
  });

  test('has no stripe, a 12px corner, and title-small / body-medium text', async ({ page }) => {
    const alert = page.locator('.rhombus-alert:has(.rhombus-alert__title)').first();
    expect(await css(alert, 'border-left-width')).toBe('0px');
    expect(await css(alert, 'border-top-left-radius')).toBe(
      await resolve(page, 'border-top-left-radius', 'var(--radius-md)'),
    );
    await expectRole(page, alert.locator('.rhombus-alert__title'), 'title-small');
    await expectRole(page, alert.locator('.rhombus-alert__message'), 'body-medium');
  });

  test('the dismiss cross is at full strength, with a state layer on hover', async ({ page }) => {
    const cross = page.locator('.rhombus-alert__dismiss').first();
    expect(await css(cross, 'opacity')).toBe('1');
    await cross.hover();
    const layer = 'color-mix(in srgb, var(--toast-info-text) calc(var(--state-hover-opacity) * 100%), transparent)';
    await expect(cross).toHaveCSS('background-color', await resolve(page, 'background-color', layer));
  });

  test('an error alert is the error-container pair', async ({ page }) => {
    const error = page.locator('.rhombus-alert--error').first();
    expect(await css(error, 'background-color')).toBe(
      await resolve(page, 'background-color', 'var(--error-container)'),
    );
    expect(await css(error, 'color')).toBe(await resolve(page, 'color', 'var(--on-error-container)'));
  });
});

// A pack with no M3 roles (every community theme) gets the base-tier error
// containers, which must still be an AA pair: the toast error pair is the one
// every community pack is gated on.
test('an m3 error alert clears AA on a community pack with no M3 roles', async ({ page }) => {
  await seedTheme(page, 'community-teal-light');
  await page.goto('/components/alert?tab=examples', { waitUntil: 'networkidle' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'community-teal-light');
  const error = page.locator('.rhombus-alert--error').first();
  const ratio = contrastRatio(await css(error, 'color'), await css(error, 'background-color'));
  expect(ratio).toBeGreaterThanOrEqual(4.5);
});

test.describe('a finished step', () => {
  let bubble: Locator;

  test.beforeEach(async ({ page }) => {
    await page.goto('/components/stepper?tab=examples', { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: '* { transition: none !important; }' });
    const stepper = page.locator('rhombus-stepper').first();
    await stepper.getByRole('button', { name: 'Next' }).click();
    bubble = stepper.locator('.rhombus-stepper__indicator').first();
    await expect(bubble).toHaveAttribute('data-state', 'edit');
  });

  // White on --text-accent, which turns light in dark themes, was 2.72:1 in both profiles.
  test('its icon clears 3:1 on its bubble in every look', async ({ page }) => {
    const ratios: Record<string, number> = {};
    for (const look of LOOKS) {
      await setLook(page, look);
      const icon = await css(bubble.locator('svg'), 'color');
      ratios[look.name] = contrastRatio(icon, await css(bubble, 'background-color')) ?? 0;
    }
    expect(Object.entries(ratios).filter(([, ratio]) => ratio < 3)).toEqual([]);
  });

  // Sizing the <rhombus-icon> host left the drawing 24px tall, and 3px low.
  test('its icon is square and centred at every density', async ({ page }) => {
    const centre = async (loc: Locator) => {
      const { x, y, width, height } = (await loc.boundingBox())!;
      return [x + width / 2, y + height / 2];
    };
    for (const [density, size] of [['', 18], ['compact', 16], ['comfortable', 20]] as const) {
      await page.evaluate((d) => document.documentElement.setAttribute('data-density', d), density);
      const icon = bubble.locator('svg');
      expect(await icon.boundingBox()).toMatchObject({ width: size, height: size });
      expect(await centre(icon)).toEqual(await centre(bubble));
    }
  });
});

test.describe('segmented under m3', () => {
  test.beforeEach(async ({ page }) => {
    await seedTheme(page);
    await page.goto('/components/segmented?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
  });

  const group = (page: Page) =>
    page.locator('.rhombus-segmented.rhombus-segmented--md:has(.mat-button-toggle-checked)').first();

  test('the selected segment shows a checkmark on the secondary-container pair', async ({ page }) => {
    const selected = group(page).locator('mat-button-toggle.mat-button-toggle-checked');
    await expect(selected.locator('.mat-pseudo-checkbox')).toBeVisible();
    expect(await css(selected, 'background-color')).toBe(
      await resolve(page, 'background-color', 'var(--secondary-container)'),
    );
    expect(await css(selected, 'color')).toBe(await resolve(page, 'color', 'var(--on-secondary-container)'));
  });

  test('is a 40px full pill outlined in the outline role, with on-surface labels', async ({ page }) => {
    const g = group(page);
    expect(await css(g, 'border-top-left-radius')).toBe(
      await resolve(page, 'border-top-left-radius', 'var(--radius-full)'),
    );
    expect(await css(g, 'border-top-color')).toBe(await resolve(page, 'color', 'var(--border-strong)'));
    expect(await css(g.locator('.mat-button-toggle-label-content').first(), 'line-height')).toBe('40px');
    const unselected = g.locator('mat-button-toggle:not(.mat-button-toggle-checked)').first();
    expect(await css(unselected, 'color')).toBe(await resolve(page, 'color', 'var(--text-primary)'));
    expect(await css(unselected.locator('.mat-button-toggle-label-content'), 'font-size')).toBe(
      await resolve(page, 'font-size', 'var(--type-label-large-size)'),
    );
  });

  test('a label stands in the middle of its 40px segment', async ({ page }) => {
    const segment = group(page).locator('mat-button-toggle:not(.mat-button-toggle-checked)').first();
    const label = segment.locator('.rhombus-segmented__content');
    await expectRole(page, label, 'label-large');
    const [outer, inner] = [(await segment.boundingBox())!, (await label.boundingBox())!];
    expect([outer.height, inner.y - outer.y, inner.height]).toEqual([40, 0, 40]);
  });

  test('the group label is label-large', async ({ page }) => {
    // No showcase example sets [label]; the styles are global (encapsulation
    // None), so a probe beside a rendered segmented takes the same rule.
    await group(page).evaluate((el) => {
      const probe = document.createElement('label');
      probe.className = 'rhombus-segmented__label';
      probe.id = 'segmented-label-probe';
      probe.textContent = 'Layout';
      el.parentElement!.insertBefore(probe, el);
    });
    await expectRole(page, page.locator('#segmented-label-probe'), 'label-large');
  });
});

test.describe('tag under m3', () => {
  test('md and sm labels sit on label-medium and label-small', async ({ page }) => {
    await seedTheme(page);
    await page.goto('/components/tag?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
    await expectRole(page, page.locator('rhombus-tag[data-size="md"]').first(), 'label-medium');
    await expectRole(page, page.locator('rhombus-tag[data-size="sm"]').first(), 'label-small');
  });
});

test.describe('chip shape', () => {
  /** Select the first chip of the single-select example; return it and an unselected sibling. */
  async function pick(page: Page) {
    const listbox = page.locator('section.showcase-section', { has: page.getByRole('heading', { name: 'Single-select' }) });
    const chips = listbox.locator('.rhombus-chip');
    await chips.first().getByRole('option').click();
    await expect(chips.first().getByRole('option')).toHaveAttribute('aria-selected', 'true');
    return { selected: chips.first(), unselected: chips.nth(1) };
  }

  test('classic keeps one shape for selected and unselected chips', async ({ page }) => {
    await page.goto('/components/chip?tab=examples', { waitUntil: 'networkidle' });
    await toClassic(page);
    const { selected, unselected } = await pick(page);
    const full = await resolve(page, 'border-top-left-radius', 'var(--radius-full)');
    expect(await css(unselected, 'border-top-left-radius')).toBe(full);
    expect(await css(selected, 'border-top-left-radius')).toBe(full);
  });

  test('under m3 the chip is 8px-cornered and the selected chip a full pill', async ({ page }) => {
    await seedTheme(page);
    await page.goto('/components/chip?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
    const { selected, unselected } = await pick(page);
    expect(await css(unselected, 'border-top-left-radius')).toBe(
      await resolve(page, 'border-top-left-radius', 'var(--radius-sm)'),
    );
    expect(await css(selected, 'border-top-left-radius')).toBe(
      await resolve(page, 'border-top-left-radius', 'var(--radius-full)'),
    );
  });
});

test.describe('nav list', () => {
  test('classic headings keep the line-height they had: inherited, or normal on a button', async ({ page }) => {
    await page.goto('/components/nav-list?tab=examples', { waitUntil: 'networkidle' });
    await toClassic(page);
    const heading = page.locator('main p.rhombus-nav-list__heading').first();
    // What plain inheritance gives at the heading's own font size (the page's
    // line-height may be a unitless factor): a probe beside it.
    const [own, inherited] = await heading.evaluate((el) => {
      const probe = document.createElement('span');
      probe.style.display = 'block';
      probe.style.fontSize = getComputedStyle(el).fontSize;
      el.parentElement!.appendChild(probe);
      const out = [getComputedStyle(el).lineHeight, getComputedStyle(probe).lineHeight];
      probe.remove();
      return out;
    });
    expect(own).toBe(inherited);
    expect(await css(page.locator('main button.rhombus-nav-list__heading').first(), 'line-height')).toBe('normal');
    expect(await css(heading, 'text-transform')).toBe('uppercase');
  });

  test.describe('under m3', () => {
    test.beforeEach(async ({ page }) => {
      await seedTheme(page);
      await page.goto('/components/nav-list?tab=examples', { waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
    });

    test('items are label-large full pills; the active one is the secondary-container pair', async ({ page }) => {
      const item = page.locator('main .rhombus-nav-list__item:not(.rhombus-nav-list__item--active)').first();
      expect(await css(item, 'border-top-left-radius')).toBe(
        await resolve(page, 'border-top-left-radius', 'var(--radius-full)'),
      );
      await expectRole(page, item, 'label-large');
      // The examples' own links are exact, and ?tab= breaks that match; the
      // showcase sidenav's current page is the active row on hand.
      const active = page.locator('.showcase-shell__components-nav .rhombus-nav-list__item--active');
      await expectRole(page, active, 'label-large');
      expect(await css(active, 'background-color')).toBe(
        await resolve(page, 'background-color', 'var(--secondary-container)'),
      );
      expect(await css(active, 'color')).toBe(await resolve(page, 'color', 'var(--on-secondary-container)'));
    });

    test('section headings are title-small in the accent colour; count badges label-small', async ({ page }) => {
      const accent = await resolve(page, 'color', 'var(--text-accent)');
      for (const heading of [
        page.locator('main p.rhombus-nav-list__heading').first(),
        page.locator('main button.rhombus-nav-list__heading').first(),
      ]) {
        await expectRole(page, heading, 'title-small');
        // The items' own type, near enough, so it takes the colour to tell them apart.
        await expect(heading).toHaveCSS('color', accent);
        await expect(heading).toHaveCSS('text-transform', 'none');
        // Kept under the pointer, where classic darkens it.
        await heading.hover();
        await expect(heading).toHaveCSS('color', accent);
      }
      await expectRole(page, page.locator('main .rhombus-nav-list__badge:not(.rhombus-nav-list__badge--dot)').first(), 'label-small');
    });
  });
});

test.describe('menu family', () => {
  const openDocumentMenu = async (page: Page) => {
    // The page's own example (the header's Guides menu is a rhombus-menu too).
    await page.getByRole('button', { name: 'Document actions' }).first().click();
    const panel = page.locator('.rhombus-menu__panel').first();
    await panel.waitFor({ state: 'visible' });
    return panel;
  };

  test('classic keeps Material\'s own menu divider colour', async ({ page }) => {
    await page.goto('/components/menu?tab=examples', { waitUntil: 'networkidle' });
    await toClassic(page);
    const panel = await openDocumentMenu(page);
    expect(await css(panel.locator('mat-divider').first(), 'border-top-color')).toBe(
      await resolve(page, 'color', 'var(--mat-sys-surface-variant)'),
    );
  });

  test.describe('under m3', () => {
    test.beforeEach(async ({ page }) => {
      await seedTheme(page);
    });

    test('the text trigger is a borderless 40px label-large pill', async ({ page }) => {
      await page.goto('/components/menu?tab=examples', { waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
      const trigger = page.getByRole('button', { name: 'Document actions' }).first();
      expect(await css(trigger, 'border-top-width')).toBe('0px');
      expect(await css(trigger, 'border-top-left-radius')).toBe(
        await resolve(page, 'border-top-left-radius', 'var(--radius-full)'),
      );
      await expectRole(page, trigger, 'label-large');
      expect((await trigger.boundingBox())!.height).toBe(40);
    });

    test('the panel is surface-container with an outline-variant divider', async ({ page }) => {
      await page.goto('/components/menu?tab=examples', { waitUntil: 'networkidle' });
      const panel = await openDocumentMenu(page);
      expect(await css(panel, 'background-color')).toBe(
        await resolve(page, 'background-color', 'var(--surface-container)'),
      );
      expect(await css(panel.locator('mat-divider').first(), 'border-top-color')).toBe(
        await resolve(page, 'color', 'var(--outline-variant)'),
      );
    });

    test('the overflow icon trigger is 40px square', async ({ page }) => {
      await page.goto('/components/overflow-menu?tab=examples', { waitUntil: 'networkidle' });
      const box = (await page.locator('rhombus-overflow-menu .rhombus-menu__trigger--icon').first().boundingBox())!;
      expect([box.width, box.height]).toEqual([40, 40]);
    });

    test('the selection list label is a sentence-case title-small heading', async ({ page }) => {
      await page.goto('/components/selection-list?tab=examples', { waitUntil: 'networkidle' });
      const label = page.locator('.rhombus-selection-list__label').first();
      await expectRole(page, label, 'title-small');
      expect(await css(label, 'text-transform')).toBe('none');
    });
  });
});

test.describe('select options follow the material-preset bridge', () => {
  /**
   * Pick the first option, reopen the panel, move the active option off it, and
   * return its label: Material paints the selected label colour only while the
   * option is not active, focused or hovered.
   */
  async function selectedLabel(page: Page, inOverlay = false) {
    await page.goto('/components/select?tab=examples', { waitUntil: 'networkidle' });
    if (inOverlay) {
      // A select in a dialog or sheet: CDK inserts the popover panel after its
      // trigger, so the panel renders inside .cdk-overlay-container.
      await page.evaluate(() => {
        const host = document.querySelector('rhombus-select')!;
        const wrap = document.createElement('div');
        wrap.id = 'rk-overlay-host';
        wrap.className = 'cdk-overlay-container';
        wrap.style.cssText = 'position: static; pointer-events: auto; z-index: auto;';
        host.before(wrap);
        wrap.append(host);
      });
    }
    const trigger = page.locator('rhombus-select .mat-mdc-select-trigger').first();
    await trigger.click();
    const panel = page.locator('.rhombus-select-panel').first();
    if (inOverlay) await expect(page.locator('#rk-overlay-host .rhombus-select-panel')).toHaveCount(1);
    await panel.locator('[role="option"]:not([aria-disabled="true"])').first().click();
    // A single select closes on pick: wait for that, then reopen.
    const closed = await panel.waitFor({ state: 'hidden', timeout: 3000 }).then(() => true, () => false);
    if (closed) await trigger.click();
    const selected = panel.locator('[role="option"][aria-selected="true"]').first();
    await selected.waitFor({ state: 'visible' });
    await page.mouse.move(0, 0);
    await page.keyboard.press('ArrowDown');
    await expect(selected).not.toHaveClass(/mat-mdc-option-active/);
    return selected.locator('.mdc-list-item__primary-text');
  }

  test('classic: the selected label is --text-primary', async ({ page }) => {
    const label = await selectedLabel(page);
    await toClassic(page);
    expect(await css(label, 'color')).toBe(await resolve(page, 'color', 'var(--text-primary)'));
  });

  test('m3: the selected label is on-secondary-container', async ({ page }) => {
    await seedTheme(page);
    const label = await selectedLabel(page);
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
    expect(await css(label, 'color')).toBe(await resolve(page, 'color', 'var(--on-secondary-container)'));
  });

  // Classic has always given a panel inside .cdk-overlay-container (a select in a
  // dialog or sheet, or an app with usePopover: false) a --text-accent selected label.
  test('classic: inside the overlay container the selected label stays --text-accent', async ({ page }) => {
    const label = await selectedLabel(page, true);
    await toClassic(page);
    expect(await css(label, 'color')).toBe(await resolve(page, 'color', 'var(--text-accent)'));
  });

  test('m3: inside the overlay container the selected label is still on-secondary-container', async ({ page }) => {
    await seedTheme(page);
    const label = await selectedLabel(page, true);
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
    expect(await css(label, 'color')).toBe(await resolve(page, 'color', 'var(--on-secondary-container)'));
  });
});

test.describe('popover at the viewport edge', () => {
  test.use({ viewport: { width: 412, height: 915 } });

  test('a trigger at the right edge keeps its panel 8px inside the viewport', async ({ page }) => {
    await page.goto('/components/popover?tab=examples', { waitUntil: 'networkidle' });
    const trigger = page.locator('rhombus-button[aria-haspopup="dialog"]').first();
    await trigger.evaluate((el) => {
      Object.assign((el as HTMLElement).style, { position: 'fixed', right: '0', top: '200px', zIndex: '1' });
    });
    await trigger.locator('button').first().click();
    const panel = page.locator('.cdk-overlay-container .rhombus-popover__panel');
    await expect(panel).toBeVisible();
    // Measure the settled panel: mid-entrance, its transform skews the box.
    await panel.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));
    const box = (await panel.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(8);
    expect(box.x + box.width).toBeLessThanOrEqual(412 - 8);
  });
});
// A text slot's classic value for a property the component never set must leave
// that property to the host, as before W2A: inherited on ordinary elements, and
// the UA's or the host's reset on a <button>. The showcase host is 400 / normal,
// so VR cannot see a forced 400 / normal; this host is not. (Tailwind-style
// preflight resets make buttons inherit weight, tracking and line-height.)
test.describe('classic text slots leave what they never set to the host', () => {
  const HOST_CSS = 'button { font-weight: inherit; letter-spacing: inherit; line-height: inherit }';
  const PROPS = { weight: 'font-weight', tracking: 'letter-spacing', lineHeight: 'line-height' } as const;
  type Prop = keyof typeof PROPS;

  /**
   * Give the first match's parent a non-default weight / tracking / px line-height
   * (inline, so no wrapper rule masks it), then list each property that the
   * element does not inherit.
   */
  async function notInherited(page: Page, selector: string, props: Prop[]) {
    const el = page.locator(selector).first();
    await el.waitFor({ state: 'attached' });
    return el.evaluate(
      (node, names) => {
        const parent = node.parentElement!;
        parent.style.setProperty('font-weight', '300');
        parent.style.setProperty('letter-spacing', '0.5px');
        parent.style.setProperty('line-height', '27px');
        return names
          .map((p) => [p, getComputedStyle(node).getPropertyValue(p), getComputedStyle(parent).getPropertyValue(p)])
          .filter(([, own, inherited]) => own !== inherited)
          .map(([p, own, inherited]) => `${p}: ${own} (parent ${inherited})`);
      },
      props.map((p) => PROPS[p]),
    );
  }

  const CASES: [string, string, Prop[]][] = [
    ['bottom-nav', '.rhombus-bottom-nav__label', ['weight', 'tracking']],
    ['page-header', '.rhombus-page-header__description', ['weight', 'tracking']],
    ['alert', '.rhombus-alert', ['weight', 'tracking']],
    ['alert', '.rhombus-alert__title', ['tracking']],
    ['segmented', '.rhombus-segmented__label', ['tracking']],
    ['tag', '.rhombus-tag', ['tracking']],
    ['nav-list', 'main a.rhombus-nav-list__item:not(.rhombus-nav-list__item--active)', ['weight', 'tracking']],
    ['nav-list', 'main button.rhombus-nav-list__item', ['weight', 'tracking']],
    ['nav-list', 'main p.rhombus-nav-list__heading', ['lineHeight']],
    ['nav-list', 'main button.rhombus-nav-list__heading', ['lineHeight']],
    ['nav-list', 'main .rhombus-nav-list__badge:not(.rhombus-nav-list__badge--dot)', ['tracking']],
    ['menu', '.rhombus-menu__trigger:not(.rhombus-menu__trigger--icon)', ['weight', 'tracking', 'lineHeight']],
    ['divider', '.rhombus-divider__label', ['tracking']],
    ['empty-state', '.rhombus-empty-state__heading', ['tracking']],
    ['empty-state', '.rhombus-empty-state__body', ['weight', 'tracking']],
    ['breadcrumbs', '.rhombus-breadcrumbs', ['weight', 'tracking']],
    ['accordion', '.rhombus-accordion__title', ['tracking']],
    ['accordion', '.rhombus-accordion__description', ['weight', 'tracking']],
    ['accordion', '.rhombus-accordion__panel:has([aria-expanded="true"]) .rhombus-accordion__content', ['weight', 'tracking']],
  ];

  for (const slug of [...new Set(CASES.map(([s]) => s))]) {
    test(`${slug}`, async ({ page }) => {
      await page.goto(`/components/${slug}?tab=examples`, { waitUntil: 'networkidle' });
      await page.addStyleTag({ content: HOST_CSS });
      await toClassic(page);
      if (slug === 'segmented') {
        // No example sets [label]: a probe beside a rendered group takes the same
        // global rule (encapsulation None), as in 'the group label is label-large'.
        await page.locator('.rhombus-segmented').first().evaluate((el) => {
          const probe = document.createElement('label');
          probe.className = 'rhombus-segmented__label';
          probe.textContent = 'Layout';
          el.parentElement!.insertBefore(probe, el);
        });
      }
      const found: string[] = [];
      for (const [, selector, props] of CASES.filter(([s]) => s === slug)) {
        for (const miss of await notInherited(page, selector, props)) found.push(`${selector} ${miss}`);
      }
      expect(found).toEqual([]);
    });
  }

  test('dialog and sheet', async ({ page }) => {
    await page.goto('/components/dialog?tab=examples', { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: HOST_CSS });
    await toClassic(page);
    await page.getByRole('button', { name: /Move items/ }).click();
    expect(await notInherited(page, '.cdk-overlay-container .rhombus-dialog__content', ['weight', 'tracking'])).toEqual([]);
    await page.goto('/components/sheet?tab=examples', { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: HOST_CSS });
    await toClassic(page);
    await page.getByRole('button', { name: 'From right', exact: true }).click();
    expect(await notInherited(page, '.cdk-overlay-container .rhombus-sheet__title', ['tracking'])).toEqual([]);
  });
});

test.describe('dialog chrome', () => {
  const host = (page: Page) => page.locator('.cdk-overlay-container rhombus-dialog');
  const open = async (page: Page) => {
    await page.goto('/components/dialog?tab=examples', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Move items/ }).click();
    // Not the dialog itself: it is on screen a frame before its contents.
    await expect(host(page).locator('.rhombus-dialog__title')).toBeVisible();
  };
  const metrics = (page: Page) =>
    host(page).evaluate((el) => {
      const cs = (sel: string) => getComputedStyle(el.querySelector(sel)!);
      const [title, content, actions] = [
        cs('.rhombus-dialog__title'),
        cs('.rhombus-dialog__content'),
        cs('.rhombus-dialog__actions'),
      ];
      return {
        padding: getComputedStyle(el).padding,
        titleGap: title.marginBottom,
        size: content.fontSize,
        lineHeight: content.lineHeight,
        weight: content.fontWeight,
        tracking: content.letterSpacing,
        gap: actions.columnGap,
        actionsTop: actions.marginTop,
      };
    });

  test('classic keeps its spacing and supporting text', async ({ page }) => {
    await open(page);
    await toClassic(page);
    expect(await metrics(page)).toEqual({
      padding: '24px',
      titleGap: '12px',
      size: '14px',
      lineHeight: '22.4px',
      weight: '400',
      tracking: 'normal',
      gap: '12px',
      actionsTop: '24px',
    });
  });

  test('m3 spaces the title by 16px, sets body-medium text and an 8px action gap', async ({ page }) => {
    await seedTheme(page);
    await open(page);
    expect(await metrics(page)).toEqual({
      padding: '24px',
      titleGap: '16px',
      size: await resolve(page, 'font-size', 'var(--type-body-medium-size)'),
      lineHeight: await resolve(page, 'line-height', 'var(--type-body-medium-line-height)'),
      weight: await resolve(page, 'font-weight', 'var(--type-body-medium-weight)'),
      tracking: await resolve(page, 'letter-spacing', 'var(--type-body-medium-tracking)'),
      gap: '8px',
      actionsTop: '24px',
    });
  });
});
test.describe('divider colour slot', () => {
  test("a consumer's --rhombus-divider-color reaches the rule; accent still wins", async ({ page }) => {
    await page.goto('/components/divider?tab=examples', { waitUntil: 'networkidle' });
    // As docs/theming.md says to: M3's value outranks one on a plain :root.
    await page.addStyleTag({ content: `:root[data-profile='m3'] { --rhombus-divider-color: rgb(255, 0, 0); }` });
    const plain = page
      .locator('.rhombus-divider[data-orientation="horizontal"]:not([data-labelled]):not([data-accent])')
      .first();
    expect(await css(plain, 'border-top-color')).toBe('rgb(255, 0, 0)');
    const accent = page.locator('.rhombus-divider[data-accent]').first();
    expect(await css(accent, 'border-top-color')).toBe(
      await resolve(page, 'border-top-color', 'var(--border-accent)'),
    );
  });
});

test.describe('layout and status under m3', () => {
  test.beforeEach(async ({ page }) => {
    await seedTheme(page);
  });

  test('cards take the M3 container roles and a title-medium title', async ({ page }) => {
    await page.goto('/components/card?tab=examples', { waitUntil: 'networkidle' });
    await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
    const card = (variant: string) => page.locator(`mat-card.rhombus-card--${variant}`).first();
    expect(await css(card('elevated'), 'background-color')).toBe(
      await resolve(page, 'background-color', 'var(--surface-container-low)'),
    );
    expect(await css(card('filled'), 'background-color')).toBe(
      await resolve(page, 'background-color', 'var(--surface-container-highest)'),
    );
    expect(await css(card('outlined'), 'border-top-color')).toBe(
      await resolve(page, 'border-top-color', 'var(--outline-variant)'),
    );
    await expectRole(page, card('elevated').locator('mat-card-title').first(), 'title-medium');
    await expectRole(page, card('elevated').locator('mat-card-subtitle').first(), 'title-small');
  });

  test("a card's buttons stand 8px apart, in an element of their own too", async ({ page }) => {
    await page.goto('/components/card?tab=examples', { waitUntil: 'networkidle' });
    const actions = page.locator('.rhombus-card__actions:has(rhombus-button + rhombus-button)');
    const places = () =>
      actions.evaluate((row) => {
        const [first, last] = [...row.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
        const end = row.getBoundingClientRect().right - parseFloat(getComputedStyle(row).paddingRight);
        return { between: last.left - first.right, after: end - last.right };
      });
    expect(await places()).toEqual({ between: 8, after: 0 });
    await actions.evaluate((row) => {
      const own = document.createElement('div');
      own.setAttribute('slot', 'actions');
      own.append(...row.children);
      row.append(own);
    });
    expect(await places()).toEqual({ between: 8, after: 0 });
  });

  test('divider labels are label-medium', async ({ page }) => {
    await page.goto('/components/divider?tab=examples', { waitUntil: 'networkidle' });
    await expectRole(page, page.locator('.rhombus-divider__label').first(), 'label-medium');
  });

  test('empty states set a title-small heading and body-medium text', async ({ page }) => {
    await page.goto('/components/empty-state?tab=examples', { waitUntil: 'networkidle' });
    const state = page.locator('.rhombus-empty-state:has(.rhombus-empty-state__body)').first();
    await expectRole(page, state.locator('.rhombus-empty-state__heading'), 'title-small');
    await expectRole(page, state.locator('.rhombus-empty-state__body'), 'body-medium');
  });

  test('breadcrumbs set body-medium text', async ({ page }) => {
    await page.goto('/components/breadcrumbs?tab=examples', { waitUntil: 'networkidle' });
    await expectRole(page, page.locator('.rhombus-breadcrumbs__list').first(), 'body-medium');
  });
});
test.describe('accordion under m3', () => {
  test('sets the expansion-panel roles: title-medium, body-medium, body-large', async ({ page }) => {
    await seedTheme(page);
    await page.goto('/components/accordion?tab=examples', { waitUntil: 'networkidle' });
    const panel = page.locator('.rhombus-accordion__panel:has(.rhombus-accordion__description)').first();
    await expectRole(page, panel.locator('.rhombus-accordion__title'), 'title-medium');
    await expectRole(page, panel.locator('.rhombus-accordion__description').first(), 'body-medium');
    const open = page.locator('.rhombus-accordion__panel:has([aria-expanded="true"])').first();
    await expectRole(page, open.locator('.rhombus-accordion__content'), 'body-large');
  });

  test('classic title and content inherit the trigger and page type', async ({ page }) => {
    await page.goto('/components/accordion?tab=examples', { waitUntil: 'networkidle' });
    await toClassic(page);
    const trigger = page.locator('.rhombus-accordion__trigger').first();
    const title = trigger.locator('.rhombus-accordion__title');
    for (const prop of ['font-size', 'line-height', 'letter-spacing']) {
      expect([prop, await css(title, prop)]).toEqual([prop, await css(trigger, prop)]);
    }
    expect(await css(title, 'font-weight')).toBe('600');
  });
});
test.describe('bottom nav indicator contrast under m3', () => {
  for (const theme of ['rhombus-light', 'rhombus-dark'] as const) {
    test(`the active pill is at least 3:1 against the bar (${theme})`, async ({ page }) => {
      await seedTheme(page, theme);
      await page.goto('/components/bottom-nav?tab=examples', { waitUntil: 'networkidle' });
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const nav = page.locator('.rhombus-bottom-nav[data-indicator="pill"]').first();
      const pill = nav.locator('.rhombus-bottom-nav__item--active .rhombus-bottom-nav__icon');
      const [bar, indicator] = [await css(nav, 'background-color'), await css(pill, 'background-color')];
      const ratio = await page.evaluate(
        ([a, b]) => {
          // Normalise any CSS colour to sRGB bytes by painting one pixel.
          const rgb = (c: string) => {
            const ctx = document.createElement('canvas').getContext('2d')!;
            ctx.fillStyle = c;
            ctx.fillRect(0, 0, 1, 1);
            return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
          };
          const lum = (c: string) => {
            const [r, g, b] = rgb(c).map((v) => {
              const s = v / 255;
              return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
          return (l1 + 0.05) / (l2 + 0.05);
        },
        [bar, indicator] as [string, string],
      );
      expect(ratio).toBeGreaterThanOrEqual(3);
    });
  }
});
