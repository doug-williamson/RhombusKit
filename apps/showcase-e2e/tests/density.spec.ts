import { test, expect, type Page } from '@playwright/test';

/**
 * Density behaviour at NON-default levels
 * (`docs/superpowers/specs/2026-07-19-density-modes-design.md`).
 *
 * `geometry.spec.ts` is the other half of this pair and owns the opposite
 * question: it pins DEFAULT geometry so the "an app that never opts in renders
 * unchanged" promise is machine-checked. A green run there means "nothing
 * moved", which says nothing about whether compact and comfortable are correct.
 * This file owns that half.
 *
 * WHY THESE ASSERTIONS AND NOT A FULL GEOMETRY SWEEP. Every check here exists
 * because a specific defect was found and fixed during the design, and each
 * would go green again if the fix were reverted:
 *
 *  - Rule T. Material's touch-target span is absolutely positioned and does NOT
 *    shrink with its control, so compacting a button below 48px leaves overhang
 *    that makes two stacked buttons' targets overlap — a click in the overlap
 *    band resolves by paint order to the WRONG button. That is strictly worse
 *    than not shipping compact at all.
 *  - The leak gate. Every `*-touch-target-size` name is shared with components
 *    density does not move (bare matButton, rhombus-checkbox/radio/switch). An
 *    earlier draft put a rebind in the global level block, whose only selector
 *    form is `:root[data-density]` — it bound nothing where it was aimed and
 *    silently dropped every checkbox and radio in the document 48px -> 44px.
 *  - The paginator pin. Material deliberately holds its inner field at 40px at
 *    every density level; binding it to the form-field height would render a
 *    56px field inside a 56px bar.
 *  - Box/type orthogonality. "Density owns the box, size owns the type" is the
 *    claim that makes this release non-breaking. Font-size being level-invariant
 *    is its executable form.
 *
 * PR 3 adds three more: the prerender assertion, the /density toggle test, and
 * the SC 1.4.12 clip probes. The `/density` route and
 * `provideRhombusDensity('default')` now exist in the showcase's app config, so
 * the provider writes `data-density` into the prerendered HTML (the only check
 * that fails if the provider is inert or reintroduces a platform guard) and the
 * toggle drives the real service end to end.
 */

type Density = 'compact' | 'default' | 'comfortable';

/**
 * Post-load attribute write, deliberately NOT `addInitScript`.
 *
 * The service's effect runs at bootstrap and would clobber a pre-boot attribute.
 * Because the level signal never changes afterwards the effect never re-runs, so
 * a post-load write sticks. THAT ASSUMPTION IS LOad-BEARING: if the service ever
 * gains a second dependency (a media query, a resize listener, a route hook) the
 * effect re-fires, overwrites this attribute, and every test below goes
 * green-but-meaningless. Re-read the attribute after the last action if you add
 * one.
 *
 * This drives the PUBLIC contract (the attribute) rather than the service, so it
 * works on every route — compact target sizes can be asserted on
 * /components/button rather than only on a dedicated page. It is therefore NOT
 * cover for provider wiring; that is covered by the jest providers spec and, in
 * the next PR, by the prerender assertion.
 */
async function setDensity(page: Page, mode: Density): Promise<void> {
  await page.evaluate((m) => {
    document.documentElement.setAttribute('data-density', m);
  }, mode);
  // Required: without it the assertions race the style recalc.
  await page.waitForFunction(
    (m) => document.documentElement.getAttribute('data-density') === m,
    mode
  );
}

async function clearDensity(page: Page): Promise<void> {
  await page.evaluate(() => document.documentElement.removeAttribute('data-density'));
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-density'));
}

/** Rect height of the first match, or null when the selector matches nothing. */
async function heightOf(page: Page, sel: string): Promise<number | null> {
  return page.evaluate((s) => {
    const el = document.querySelector(s);
    return el ? el.getBoundingClientRect().height : null;
  }, sel);
}

test.describe('provider wiring — the level is written at prerender and by the toggle', () => {
  // THE prerender assertion, and the reason it is first. It is the ONLY check
  // that fails if provideRhombusDensity() is inert, if the service reverts to the
  // `document` global, or if a platform guard is reintroduced — every other test
  // writes the attribute itself with page.evaluate, so all of them would keep
  // passing over a completely broken provider. `request` is Playwright's
  // APIRequestContext: it fetches the raw prerendered HTML and executes NO
  // scripts, so a match proves the attribute was baked in on the server, not set
  // by client-side hydration.
  test('the prerendered /density HTML carries data-density="default" (no scripts run)', async ({
    request,
  }) => {
    const res = await request.get('/density');
    expect(res.ok(), `/density returned ${res.status()}`).toBe(true);
    const html = await res.text();
    expect(
      html,
      'the eager provider must write data-density onto <html> during prerender'
    ).toMatch(/<html[^>]*\sdata-density="default"/);
  });

  // The signal -> attribute path through the real service. page.evaluate (used
  // everywhere else) bypasses the service entirely, so this is the only test that
  // would catch the toggle being wired to nothing. It runs on /density, the one
  // page that injects the service, so it is NOT provider-wiring cover — that is
  // the prerender assertion above and the jest providers spec.
  test('the /density toggle writes the picked level onto <html>', async ({ page }) => {
    await page.goto('/density', { waitUntil: 'networkidle' });
    // Starts at the provider's bootstrapped default.
    await page.waitForFunction(
      () => document.documentElement.getAttribute('data-density') === 'default'
    );

    // The segmented control renders a radiogroup; each level is a role="radio".
    await page.getByRole('radio', { name: 'Compact' }).click();
    await page.waitForFunction(
      () => document.documentElement.getAttribute('data-density') === 'compact'
    );
    expect(
      await page.evaluate(() => document.documentElement.getAttribute('data-density'))
    ).toBe('compact');

    await page.getByRole('radio', { name: 'Comfortable' }).click();
    await page.waitForFunction(
      () => document.documentElement.getAttribute('data-density') === 'comfortable'
    );
    expect(
      await page.evaluate(() => document.documentElement.getAttribute('data-density'))
    ).toBe('comfortable');
  });
});

test.describe('Rule T — compact button touch targets track their box', () => {
  // Material renders <span class="mat-mdc-button-touch-target"> on every
  // matButton at `height: var(--mat-button-<appearance>-touch-target-size, 48px)`,
  // absolutely positioned and vertically centred. Unrebound, compact's 28/36/44px
  // boxes overhang it by 10/6/2px PER SIDE — worse than default at every size.
  const SIZES: ReadonlyArray<{ cls: string; compactPx: number }> = [
    { cls: 'rhombus-button--sm', compactPx: 28 },
    { cls: 'rhombus-button--md', compactPx: 36 },
    { cls: 'rhombus-button--lg', compactPx: 44 },
  ];

  for (const { cls, compactPx } of SIZES) {
    test(`${cls}: target height == button height at compact`, async ({ page }) => {
      await page.goto('/components/button?tab=examples', { waitUntil: 'networkidle' });
      await setDensity(page, 'compact');

      const measured = await page.evaluate((c) => {
        // Exclude icon-only buttons: they are a different box (a square driven
        // by the same primitive) and the padding ramp deliberately skips them.
        const btn = document.querySelector<HTMLElement>(
          `.${c}:not(.rhombus-button--icon-button)`
        );
        if (!btn) return null;
        const target = btn.querySelector<HTMLElement>('.mat-mdc-button-touch-target');
        if (!target) return { box: btn.getBoundingClientRect().height, target: null };
        return {
          box: btn.getBoundingClientRect().height,
          target: target.getBoundingClientRect().height,
        };
      }, cls);

      // A selector matching nothing must FAIL, never skip — silent non-matching
      // is how a gate reports green while measuring nothing.
      expect(measured, `.${cls} matched no button on /components/button`).not.toBeNull();
      // The span must EXIST. Rule T3: a density block must never emit a
      // *-touch-target-display token, because `none` deletes this element
      // outright — which is what Material itself does at -2.
      expect(
        measured?.target,
        'touch-target span is missing — did a density block emit touch-target-display?'
      ).not.toBeNull();

      expect(measured!.box, `${cls} should compact to ${compactPx}px`).toBeCloseTo(
        compactPx,
        0
      );
      // The gate. Equal box and target == zero overhang == no cross-button
      // overlap. Goes red if the touch-target rebind is dropped or mis-scoped.
      expect(
        measured!.target!,
        `target (${measured!.target}px) must equal the button box (${measured!.box}px) — ` +
          'overhang makes stacked buttons\' targets overlap'
      ).toBeCloseTo(measured!.box, 0);
    });
  }

  test('default level keeps Material\'s 48px target — compact-only is deliberate', async ({
    page,
  }) => {
    await page.goto('/components/button?tab=examples', { waitUntil: 'networkidle' });
    await clearDensity(page);

    const target = await heightOf(
      page,
      '.rhombus-button--sm:not(.rhombus-button--icon-button) .mat-mdc-button-touch-target'
    );
    expect(target, 'touch-target span not found at default').not.toBeNull();
    // Default-level overhang (32px box vs 48px target) is PRE-EXISTING on main
    // and deliberately not fixed here — that would be a rendered-geometry change
    // at default density, which this PR's whole premise forbids. Asserting it
    // keeps the carve-out honest rather than letting it drift silently.
    expect(target).toBeCloseTo(48, 0);
  });
});

test.describe('density × profile — m3 heights stay density-driven', () => {
  // Under m3 a lg button matches a text field (--field-height), which density
  // moves. A profile that pinned a literal height would break compact/comfortable
  // under m3 with nothing else failing, so measure the box at every level.
  const LG = '.rhombus-button--lg.rhombus-button:not(.rhombus-button--icon-button)';
  const LEVELS: { level: Density | null; px: number }[] = [
    { level: null, px: 56 },
    { level: 'compact', px: 52 },
    { level: 'comfortable', px: 64 },
  ];

  for (const { level, px } of LEVELS) {
    test(`m3 lg button = --field-height at ${level ?? 'default'} (${px}px)`, async ({ page }) => {
      await page.goto('/components/button?tab=examples', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.documentElement.setAttribute('data-profile', 'm3'));
      if (level) await setDensity(page, level);
      else await clearDensity(page);

      const fieldHeight = await page.evaluate(() =>
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--field-height')) * 16,
      );
      expect(fieldHeight, '--field-height (rem) at this level').toBe(px);
      expect(await heightOf(page, LG)).toBe(px);
    });
  }
});

test.describe('Rule T2 — touch-target rebinds never leak to the document', () => {
  test('compact declares no checkbox/radio touch-target size on :root', async ({ page }) => {
    await page.goto('/components/checkbox', { waitUntil: 'networkidle' });
    await setDensity(page, 'compact');

    const rootValues = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      return {
        checkbox: cs.getPropertyValue('--mat-checkbox-touch-target-size').trim(),
        radio: cs.getPropertyValue('--mat-radio-touch-target-size').trim(),
        button: cs.getPropertyValue('--mat-button-filled-touch-target-size').trim(),
      };
    });

    // These names are app-global and shared with components density does not
    // move. A :root rebind is never merely redundant — it is always a silent
    // regression for everything out of scope.
    expect(rootValues.checkbox, '--mat-checkbox-touch-target-size leaked to :root').toBe('');
    expect(rootValues.radio, '--mat-radio-touch-target-size leaked to :root').toBe('');
    expect(rootValues.button, '--mat-button-*-touch-target-size leaked to :root').toBe('');
  });

  test('an out-of-scope checkbox keeps its 48px target under global compact', async ({
    page,
  }) => {
    await page.goto('/components/checkbox', { waitUntil: 'networkidle' });
    await setDensity(page, 'compact');

    const target = await heightOf(page, '.mat-mdc-checkbox-touch-target');
    expect(target, '.mat-mdc-checkbox-touch-target matched nothing').not.toBeNull();
    // Checkbox is explicitly out of density's scope: its box does not move, so
    // its target must not either. This is the assertion that would have caught
    // the leak an earlier draft shipped.
    expect(target).toBeCloseTo(48, 0);
  });
});

test.describe('paginator — the inner field stays pinned at every level', () => {
  test('global compact leaves the paginator field at 40px', async ({ page }) => {
    await page.goto('/components/pagination', { waitUntil: 'networkidle' });

    // Probe --mat-form-field-container-height, NOT
    // --mat-paginator-form-field-container-height. The latter is only ever READ
    // (with a 40px fallback) and never declared, so getPropertyValue returns ""
    // for it at every level — a probe that can never disagree with itself, which
    // is precisely the vacuous-assertion failure mode this epic keeps finding.
    // Verified by trying it: it read "" at both levels and the test "passed" the
    // comparison while measuring nothing.
    //
    // The token below IS declared, by paginator.mjs, on .mat-mdc-paginator:
    //   --mat-form-field-container-height:
    //     var(--mat-paginator-form-field-container-height, 40px)
    // so reading it tests the actual shielding mechanism — a local declaration on
    // an ancestor of the inner field, which is what stops the global form-field
    // binding reaching it.
    const read = async () =>
      page.evaluate(() => {
        const el = document.querySelector('.mat-mdc-paginator');
        if (!el) return null;
        return getComputedStyle(el)
          .getPropertyValue('--mat-form-field-container-height')
          .trim();
      });

    await clearDensity(page);
    const atDefault = await read();
    expect(atDefault, '.mat-mdc-paginator matched nothing').not.toBeNull();

    await setDensity(page, 'compact');
    const atCompact = await read();

    // Material pins this across levels 0..-4 on purpose: 40 + 8 + 8 = 56 = the
    // bar height. The paginator re-declares --mat-form-field-container-height
    // locally from it, which is what shields the inner field from the global
    // form-field binding. Binding it to --field-height would put a 56px field
    // inside a 56px bar at DEFAULT density.
    expect(atDefault).toBe('40px');
    expect(atCompact, 'global density must not reach the paginator field').toBe('40px');
  });
});

test.describe('box/type orthogonality — density never touches font-size', () => {
  test('form-field font-size is identical at all three levels', async ({ page }) => {
    await page.goto('/components/input', { waitUntil: 'networkidle' });

    const fontAt = async (mode: Density | null) => {
      if (mode === null) await clearDensity(page);
      else await setDensity(page, mode);
      return page.evaluate(() => {
        const el = document.querySelector('.mat-mdc-form-field');
        return el ? getComputedStyle(el).fontSize : null;
      });
    };

    const base = await fontAt(null);
    expect(base, '.mat-mdc-form-field matched nothing').not.toBeNull();

    // The executable form of the claim that makes this release non-breaking.
    // Material's own density scale changes zero font sizes; ours must too.
    expect(await fontAt('compact'), 'compact changed the type scale').toBe(base);
    expect(await fontAt('comfortable'), 'comfortable changed the type scale').toBe(base);
  });
});

test.describe('compact actually reaches each component — not just clears the floor', () => {
  // WHY THIS EXISTS, and it is the sharpest lesson in the suite. The geometry
  // gate pins DEFAULT values, and the SC 2.5.8 sweep pins a FLOOR. Neither can
  // tell "the rebind works" from "the rebind was deleted" for a substitute-var
  // whose default equals Material's own fallback:
  //   - chip default is 32px; Material's --mat-chip-container-height fallback is
  //     also 32px. Delete the rebind and the default gate still reads 32, and
  //     the floor gate still reads 32 >= 24. Both stay green over a dead feature.
  //   - segmented is the same shape at 40px.
  // The only assertion that discriminates is the actual MOVED value at a
  // non-default level. Each row here is a value that appears ONLY if the rebind
  // exists AND density reaches the element.
  //
  // Per the standing rule, each row names the property density DRIVES, not a
  // rendered box that merely depends on it (segmented is line-height, not the
  // font-metric-dependent 41.5px box).
  const MOVED: ReadonlyArray<{
    route: string;
    sel: string;
    prop: string;
    compact: string;
    why: string;
  }> = [
    // substitute-vars whose default == Material fallback (the deletable ones):
    { route: '/components/chip', sel: '.mat-mdc-standard-chip', prop: 'height', compact: '28px', why: 'chip rebind (=32 at default, indistinguishable from fallback there)' },
    {
      route: '/components/segmented',
      sel: '.mat-button-toggle-appearance-standard .mat-button-toggle-label-content',
      prop: 'line-height',
      compact: '36px',
      why: 'segmented rebind (=40 at default, = the fallback)',
    },
    // per-level-override-only families — driven from _density.scss, unmeasured
    // at any non-default level before this block:
    {
      route: '/components/selection-list',
      sel: '.mat-mdc-list-option:not(.mdc-list-item--with-two-lines)',
      prop: 'height',
      compact: '44px',
      why: 'list one-line ramp (_density.scss)',
    },
    {
      route: '/components/selection-list',
      sel: '.mat-mdc-list-option.mdc-list-item--with-two-lines',
      prop: 'height',
      compact: '60px',
      why: 'list two-line ramp — independent of one-line',
    },
    {
      route: '/components/data-table',
      sel: '.mat-mdc-header-row',
      prop: 'height',
      compact: '52px',
      why: 'table header ramp (_density.scss global path, NOT the scoped input)',
    },
    {
      route: '/components/data-table',
      sel: '.mat-mdc-row',
      prop: 'height',
      compact: '48px',
      why: 'table row via --row-height substitute-var under global compact',
    },
    {
      route: '/components/nav-list',
      sel: 'main .rhombus-nav-list__item',
      prop: 'padding-left',
      compact: '10px',
      why: 'nav-list per-level rule (default 12px, so a deleted block reads 12)',
    },
    // Tier 2 (PR 3). tabs is a substitute-var (default == the 48px fallback),
    // paginator is a per-level-override-only bar height; both are unmeasured at
    // any non-default level without this block.
    {
      route: '/components/tabs',
      sel: '.mat-mdc-tab',
      prop: 'height',
      compact: '44px',
      why: 'tabs --control-height-lg substitute-var (=48 at default, = the fallback)',
    },
    {
      route: '/components/pagination',
      sel: '.mat-mdc-paginator-container',
      prop: 'min-height',
      compact: '52px',
      why: 'paginator bar container-size (_density.scss; default 56, NOT in :root)',
    },
    // toolbar drives BOTH height tokens (§7.9). Desktop viewport renders the
    // standard height; the mobile token is asserted as the driven custom property
    // (it only applies <600px, below the e2e viewport) so "both or neither" is
    // machine-checked without a viewport switch.
    {
      route: '/components/app-shell?tab=examples',
      sel: '.mat-toolbar-single-row',
      prop: 'height',
      compact: '60px',
      why: 'toolbar standard-height (_density.scss; default 64 from Material, NOT in :root)',
    },
    {
      route: '/components/app-shell?tab=examples',
      sel: '.mat-toolbar-single-row',
      prop: '--mat-toolbar-mobile-height',
      compact: '3.25rem',
      why: 'toolbar mobile-height token is driven too — the "both or neither" half',
    },
    // Hand-rolled components (accordion, stepper). Their ramps are hand-derived
    // and live ONLY in each component's own SCSS with no shared token or Material
    // fallback behind them, so deleting a density block must go red HERE — the
    // geometry gate pins only the default literals, which these overrides never
    // touch, and nothing else measures them at a non-default level.
    {
      route: '/components/accordion',
      sel: '.rhombus-accordion__trigger',
      prop: 'padding-top',
      compact: '10px',
      why: 'accordion trigger per-level padding (own SCSS; default 14px)',
    },
    {
      route: '/components/stepper',
      sel: '.rhombus-stepper__indicator',
      prop: 'width',
      compact: '24px',
      why: 'stepper indicator per-level box (own SCSS; default 28px)',
    },
    {
      route: '/components/quantity-input?tab=examples',
      sel: '.rhombus-quantity-input__btn--inc',
      prop: 'width',
      compact: '36px',
      why: 'quantity-input round ± on --control-height-md (=40 at default)',
    },
  ];

  for (const { route, sel, prop, compact, why } of MOVED) {
    test(`${why}`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' });
      await setDensity(page, 'compact');

      const value = await page.evaluate(
        ({ s, p }) => {
          const el = document.querySelector(s);
          if (!el) return null;
          return getComputedStyle(el).getPropertyValue(p).trim();
        },
        { s: sel, p: prop }
      );

      expect(value, `${sel} matched no element on ${route}`).not.toBeNull();
      // Goes red if the rebind/level rule is deleted, misspelled, or fails to
      // reach the element — the exact regressions the default and floor gates
      // cannot see.
      expect(value, `${why}: compact should move ${sel} { ${prop} } to ${compact}`).toBe(compact);
    });
  }
});

test.describe('SC 2.5.8 — every control this PR shrinks clears 24x24 at compact', () => {
  // Compact is the level that can breach the floor, so it is the one swept. The
  // smallest box the system produces anywhere is --control-height-sm at compact
  // (28px), which is why that primitive carries a floor comment forbidding it
  // from ever dropping below 1.5rem.
  //
  // Each entry names its own selector: a selector that matches nothing FAILS
  // here rather than skipping, so this cannot quietly measure an empty set.
  const CONTROLS: ReadonlyArray<{ route: string; sel: string; what: string }> = [
    { route: '/components/button?tab=examples', sel: '.rhombus-button--sm', what: 'button sm (28px — the system minimum)' },
    { route: '/components/button?tab=examples', sel: '.rhombus-button--icon-button.rhombus-button--sm', what: 'icon-only button sm — min-width is zeroed, so the square IS the target' },
    { route: '/components/chip', sel: '.mat-mdc-standard-chip', what: 'chip (28px at compact = Material -1)' },
    { route: '/components/segmented', sel: '.mat-button-toggle-button', what: 'segmented toggle (36px)' },
    { route: '/components/selection-list', sel: '.mat-mdc-list-option', what: 'selection-list option — the row IS the target' },
    { route: '/components/nav-list', sel: 'main .rhombus-nav-list__item', what: 'nav-list item (content-derived)' },
    { route: '/components/data-table', sel: '.mat-mdc-row', what: 'data-table row (48px at compact)' },
    { route: '/components/quantity-input?tab=examples', sel: '.rhombus-quantity-input__btn--inc', what: 'quantity-input round ± (36px at compact)' },
  ];

  for (const { route, sel, what } of CONTROLS) {
    test(`${what}`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' });
      await setDensity(page, 'compact');

      const box = await page.evaluate((s) => {
        const el = document.querySelector(s);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { w: r.width, h: r.height };
      }, sel);

      expect(box, `${sel} matched no element on ${route}`).not.toBeNull();
      expect(box!.h, `${what}: height ${box!.h}px is below the 24px floor`).toBeGreaterThanOrEqual(
        24
      );
      expect(box!.w, `${what}: width ${box!.w}px is below the 24px floor`).toBeGreaterThanOrEqual(
        24
      );
    });
  }
});

test.describe('form field — the box moves and the label stays centred', () => {
  // The form field is the component density could most easily get wrong, for two
  // reasons the design had to discover the hard way:
  //
  //  1. `container-height` is a min-height on a BORDER-BOX infix, so content
  //     (padding + line box) wins and a lower height NEVER BINDS. Moving the
  //     height alone is a silent no-op downward — the box just does not shrink.
  //     Only driving the vertical padding in lockstep moves it.
  //  2. The resting label is `top: calc(container-height / 2)`, so ONLY padTop
  //     moves it. The centring invariant is `H/2 - padTop = 4px`, and it is what
  //     forced comfortable's filled padding to 28/12. The obvious-looking 32/8
  //     (which optimises the headroom RATIO instead) drops the label 4px, and an
  //     illustrative listing in the design still shows it.
  //
  // Both appearances are checked because they use DIFFERENT padding regimes that
  // happen to total the same at every level — outlined/no-label is symmetric
  // (16/16 at default), filled-with-label is asymmetric (24/8). Measuring only
  // one would miss the regime the centring invariant actually constrains.
  const LEVELS: ReadonlyArray<{ level: Density | null; infix: number; filledPadTop: string }> = [
    { level: null, infix: 56, filledPadTop: '24px' },
    { level: 'compact', infix: 52, filledPadTop: '22px' },
    { level: 'comfortable', infix: 64, filledPadTop: '28px' },
  ];

  for (const { level, infix, filledPadTop } of LEVELS) {
    test(`filled appearance at ${level ?? 'default'}: ${infix}px box, label centred`, async ({
      page,
    }) => {
      await page.goto('/components/input?tab=examples', { waitUntil: 'networkidle' });
      if (level === null) await clearDensity(page);
      else await setDensity(page, level);

      const m = await page.evaluate(() => {
        const field = document.querySelector('.mdc-text-field--filled');
        if (!field) return null;
        const box = field.querySelector('.mat-mdc-form-field-infix');
        const label = field.querySelector('.mat-mdc-floating-label');
        // The INPUT is the reference, and choosing it is the whole point of this
        // probe — see the comment on labelOffset below.
        const input = field.querySelector('input, textarea');
        if (!box || !label || !input) return null;
        const br = box.getBoundingClientRect();
        const lr = label.getBoundingClientRect();
        const ir = input.getBoundingClientRect();
        return {
          infixHeight: br.height,
          padTop: getComputedStyle(box).paddingTop,
          labelDisplay: getComputedStyle(label).display,
          // Signed distance between the resting label's optical centre and the
          // text it labels.
          labelOffset: (lr.top + lr.bottom) / 2 - (ir.top + ir.bottom) / 2,
        };
      });

      expect(m, '.mdc-text-field--filled matched nothing').not.toBeNull();

      // The box actually moved — this is what catches the "height alone is a
      // no-op" trap, because a dropped padding key leaves this at 56px.
      expect(m!.infixHeight, 'the infix box did not move with the level').toBeCloseTo(infix, 0);

      // The label still exists. Material's filled label display flips to `none`
      // at density -2 (48px); compact stops one step short at 52px, and we never
      // emit that token. Goes red if either fact changes.
      expect(m!.labelDisplay, 'the floating label disappeared — is compact past -2?').not.toBe(
        'none'
      );

      // THE CENTRING GATE, asserted BEFORE padTop deliberately. Setting
      // comfortable to 32/8 instead of 28/12 leaves the height, the padding sum
      // and the content floor all still "correct" — the label's position
      // relative to its text is the only thing that moves.
      //
      // THE REFERENCE MUST BE THE INPUT, NOT THE INFIX. This was measured wrong
      // first and the mistake is worth recording, because the wrong version
      // looked completely convincing: the resting label is
      // `top: calc(container-height / 2)` and the infix's height IS the
      // container height, so label-centre-vs-infix-centre is an IDENTITY — it
      // reads 0.0 at every level whatever the padding is. Broken to 32/8 on
      // purpose, that version stayed green while the label really had drifted
      // 4px. Against the input's line box the same break reads -12 instead of
      // -8, which is what makes this assertion able to fail at all.
      //
      // The invariant is CONSTANCY across levels, not a particular number: the
      // residual is H/2 - padTop - L/2 and L cancels, so holding
      // H/2 - padTop constant holds the label steady at every size at once.
      expect(
        m!.labelOffset,
        `label sits ${m!.labelOffset}px from its text; every level must match ` +
          'default (-8px). H/2 - padTop must be constant across levels.'
      ).toBeCloseTo(-8, 0);

      // Belt-and-braces only: pins the authored value so a reviewer sees the
      // intended number in the diff. It is NOT the gate — see above.
      expect(m!.padTop).toBe(filledPadTop);
    });
  }
});

test.describe('scoped density — a table-local level reaches its own subtree', () => {
  test('a compact-scoped table compacts its rows without touching the document', async ({
    page,
  }) => {
    await page.goto('/components/data-table', { waitUntil: 'networkidle' });
    await clearDensity(page);

    const rowAtDefault = await heightOf(page, '.mat-mdc-row');
    expect(rowAtDefault, '.mat-mdc-row matched nothing').not.toBeNull();
    expect(rowAtDefault).toBeCloseTo(52, 0);

    // Scope the attribute onto the table's own panel div — the same thing the
    // `density` input does. A scoped step MUST rebind the --mat-* token itself:
    // re-declaring --row-height here would be inert, because the bridge already
    // substituted it at :root and only the resolved value inherits.
    await page.evaluate(() => {
      document.querySelector('.rhombus-data-table')?.setAttribute('data-density', 'compact');
    });

    const rowScoped = await heightOf(page, '.mat-mdc-row');
    expect(rowScoped, 'scoped compact did not reach the row').toBeCloseTo(48, 0);

    // ...and the document is untouched, which is the whole point of scoping.
    const htmlLevel = await page.evaluate(() =>
      document.documentElement.getAttribute('data-density')
    );
    expect(htmlLevel).toBeNull();
  });

  test('a scoped subtree moves what CLASS rules own, not what the primitive owns', async ({
    page,
  }) => {
    await page.goto('/components/button?tab=examples', { waitUntil: 'networkidle' });
    await clearDensity(page);

    const read = () =>
      page.evaluate(() => {
        const b = document.querySelector<HTMLElement>(
          '.rhombus-button--md:not(.rhombus-button--icon-button)'
        );
        if (!b) return null;
        const cs = getComputedStyle(b);
        return {
          minHeight: cs.minHeight,
          paddingLeft: cs.paddingLeft,
          box: b.getBoundingClientRect().height,
        };
      });

    const atDefault = await read();
    expect(atDefault, '.rhombus-button--md matched nothing').not.toBeNull();
    expect(atDefault!.minHeight).toBe('40px');
    expect(atDefault!.paddingLeft).toBe('16px');

    // Scope the attribute onto an ancestor of the button, the way a
    // `<rhombus-data-table density="compact">` panel does for its own subtree.
    await page.evaluate(() => {
      const b = document.querySelector('.rhombus-button--md:not(.rhombus-button--icon-button)');
      b?.closest('section, div')?.setAttribute('data-density', 'compact');
    });
    const scoped = await read();

    // WHAT MOVES: the padding ramp and the touch-target rebind are ordinary
    // descendant CLASS rules, so an ancestor attribute is enough to fire them.
    // That is deliberate — a :root-anchored rule could never reach a subtree.
    expect(scoped!.paddingLeft, 'the ancestor-matched padding ramp must fire').toBe('14px');

    // WHAT DOES NOT: min-height reads --control-height-md, and that primitive is
    // rebound ONLY by the token generator's `:root[data-density]` block. An
    // arbitrary ancestor declares no primitive, so the height is unchanged.
    //
    // MEASURED, not assumed — and it corrects the design doc, which says a
    // scoped table "does compact the buttons inside it" without qualification.
    // Half of that is true. The box stays 40px while the padding tightens.
    //
    // This is exactly why §2.2's rule exists and why the data-table's own scoped
    // steps rebind the --mat-* tokens DIRECTLY on the panel instead of
    // re-declaring --row-height: a component that wants to work scoped must own
    // the token its geometry actually reads. The button's height does not, so it
    // is a global-only axis. Harmless (a 36px target inside a 40px box removes
    // nothing — the box is always clickable), but it must not be described as
    // full scoped density.
    expect(
      scoped!.minHeight,
      'a scoped ancestor must NOT move a primitive-driven height — if this ' +
        'changes, the generator started emitting a bare [data-density] block'
    ).toBe('40px');
    expect(scoped!.box).toBeCloseTo(40, 0);

    // ...and a GLOBAL level moves both, which is the contrast that makes the
    // limitation legible rather than looking like a bug.
    await setDensity(page, 'compact');
    const global = await read();
    expect(global!.minHeight).toBe('36px');
    expect(global!.paddingLeft).toBe('14px');
    expect(global!.box).toBeCloseTo(36, 0);
  });
});

test.describe('SC 1.4.12 — compact must not clip text more than default', () => {
  // Under a conforming text-spacing user stylesheet (line-height 1.5 plus letter
  // and word spacing) a fixed-height row can clip its own label. The claim density
  // makes is NON-REGRESSION: compact — a 4px-shorter row — must not clip MORE than
  // default. Each probe compares the label's UNCLIPPED layout box
  // (getBoundingClientRect returns it even under overflow:hidden) with the row box.
  //
  // The data-table is deliberately NOT probed. Measured against the real DOM its
  // rows are `display: table-row`, which GROW with content rather than clipping (a
  // forced short height is treated as a minimum, so content never overflows). It
  // is structurally incapable of this regression, and a probe on it could not go
  // red — worse than no probe. Only genuinely hard-height rows are covered, and
  // each carries a positive control so a green is never a blind green.
  const TEXT_SPACING = `
    * { line-height: 1.5 !important; letter-spacing: 0.12em !important;
        word-spacing: 0.16em !important; }
    p { margin-block: 2em !important; }`;

  type Clip = { rowH: number; contentH: number; overflow: number };

  async function measureClip(page: Page, rowSel: string, textSel: string): Promise<Clip> {
    return page.$eval(
      rowSel,
      (row: HTMLElement, sel: string) => {
        const r = row.getBoundingClientRect();
        const kids = Array.from(row.querySelectorAll<HTMLElement>(sel));
        if (kids.length === 0) throw new Error(`probe blind: no ${sel} inside ${row.className}`);
        const boxes = kids.map((k) => k.getBoundingClientRect());
        const top = Math.min(...boxes.map((b) => b.top));
        const bottom = Math.max(...boxes.map((b) => b.bottom));
        return {
          rowH: r.height,
          contentH: bottom - top,
          overflow: Math.max(0, r.top - top) + Math.max(0, bottom - r.bottom),
        };
      },
      textSel
    );
  }

  // The textSel is the innermost element that actually GROWS under the stylesheet
  // (its line-height:1 is replaced by 1.5), NOT the fixed-height MDC content box
  // around it, which never overflows the row and would make the probe vacuous.
  const ROWS: ReadonlyArray<{ route: string; rowSel: string; textSel: string }> = [
    { route: '/components/tabs', rowSel: '.mat-mdc-tab', textSel: '.mdc-tab__text-label' },
    {
      route: '/components/selection-list',
      rowSel: '.mat-mdc-list-option',
      textSel: '.mdc-list-item__primary-text',
    },
  ];

  for (const { route, rowSel, textSel } of ROWS) {
    test(`compact does not clip ${rowSel} more than default`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'networkidle' });
      await page.addStyleTag({ content: TEXT_SPACING });

      await setDensity(page, 'default');
      const atDefault = await measureClip(page, rowSel, textSel);
      await setDensity(page, 'compact');
      const atCompact = await measureClip(page, rowSel, textSel);

      // (a) POSITIVE CONTROL — force the row well below its label height and prove
      //     the probe reports overflow. Without it the gate could pass while blind.
      const forced = await page.evaluate(
        ({ rs, ts }) => {
          const style = document.createElement('style');
          style.textContent = `${rs} { height: 8px !important; min-height: 8px !important; }`;
          document.head.appendChild(style);
          const row = document.querySelector<HTMLElement>(rs)!;
          const r = row.getBoundingClientRect();
          const boxes = Array.from(row.querySelectorAll<HTMLElement>(ts)).map((k) =>
            k.getBoundingClientRect()
          );
          const top = Math.min(...boxes.map((b) => b.top));
          const bottom = Math.max(...boxes.map((b) => b.bottom));
          const out = {
            rowH: r.height,
            overflow: Math.max(0, r.top - top) + Math.max(0, bottom - r.bottom),
          };
          style.remove();
          return out;
        },
        { rs: rowSel, ts: textSel }
      );
      expect(forced.rowH, 'positive control: the row did not shrink, so the probe is untested').toBeLessThan(16);
      expect(forced.overflow, 'probe is blind — it cannot observe clipping at all').toBeGreaterThan(0);

      // (b) Sanity — real boxes, not zeros (jsdom-style vacuity).
      expect(atDefault.rowH).toBeGreaterThan(0);
      expect(atDefault.contentH).toBeGreaterThan(0);

      // (c) THE GATE — non-regression, 0.5px sub-pixel tolerance.
      expect(
        atCompact.overflow,
        `compact clips ${rowSel} by ${(atCompact.overflow - atDefault.overflow).toFixed(1)}px more than default`
      ).toBeLessThanOrEqual(atDefault.overflow + 0.5);
    });
  }
});
