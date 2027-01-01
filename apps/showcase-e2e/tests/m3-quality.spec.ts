import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { CONTRAST_VERIFIED } from '../../showcase/src/app/pages/accessibility/a11y-coverage';
import { NAV_COMMANDS } from '../../showcase/src/app/shared/navigation';
import { OVERLAYS } from '../support/overlays';
import { probe, type Finding } from '../support/quality-probe';

/**
 * Every component under the M3 profile, in all four themes, checked for text,
 * icons and outlines that are too faint, icons that sit off centre, and Classic
 * greys M3 should have replaced. contrast.spec.ts runs axe, but only on Classic
 * for the component pages, and axe judges neither outlines nor centring.
 *
 * Problems that already exist are listed in m3-quality.baseline.json. A new one
 * fails, and so does a listed one that is gone, so the list can only shrink and
 * always says what is left. After fixing some, take them off with:
 *
 *   corepack pnpm update:m3-quality
 */
const THEMES = ['rhombus-light', 'rhombus-dark', 'community-teal-light', 'community-teal-dark'];

/** Page, then check, then part, then theme: how bad it is. */
export type Problems = Record<string, Record<string, Record<string, number>>>;
const baseline: Record<string, Problems> = JSON.parse(
  readFileSync(join(__dirname, '..', 'm3-quality.baseline.json'), 'utf8'),
);

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('rhombuskit:theme-preference', 'rhombus-light');
    localStorage.setItem('rhombuskit:profile', 'm3');
  });
});

/** Contrast that fell counts as new. Pixels off centre vary with the system font, so they don't. */
const worse = (f: Finding, known: number) =>
  (f.check === 'contrast' || f.check === 'outline') && f.value < known - 0.05;

/** Wait for fonts, animations and late content, so nothing is read half-drawn. */
async function settle(page: Page, root: string): Promise<void> {
  // Colours are read straight after each theme change, so nothing may fade either.
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
  await page.waitForFunction(
    (selector) => {
      const store = window as unknown as { lastSeen?: string };
      const before = store.lastSeen;
      store.lastSeen = [...document.querySelectorAll(selector)].map((e) => e.innerHTML).join('');
      // A spinner never finishes, so only wait for what does.
      const moving = document
        .getAnimations()
        .some((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity);
      return !!before && before === store.lastSeen && !moving && document.fonts.status === 'loaded';
    },
    root,
    { polling: 100 },
  );
}

async function inspect(page: Page, root: string): Promise<void> {
  const known = baseline[test.info().title] ?? {};
  const now: Problems = {};
  const added: string[] = [];
  await expect(page.locator('html')).toHaveAttribute('data-profile', 'm3');
  await settle(page, root);
  for (const theme of THEMES) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    const { seen, findings } = await page.evaluate(probe, root);
    expect(seen, 'Nothing from the kit was on screen to check').toBeGreaterThan(0);
    for (const f of findings) {
      // Teal is a recoloured Classic, slate surfaces included, until 2.2 rebuilds it.
      if (f.check === 'slate' && theme.startsWith('community-')) continue;
      ((now[f.check] ??= {})[f.part] ??= {})[theme] = f.value;
      const before = known[f.check]?.[f.part]?.[theme];
      if (before === undefined || worse(f, before)) {
        added.push(`${f.check}: ${f.part} in ${theme}: ${f.detail}`);
      }
    }
  }
  // What support/update-baseline.ts saves.
  await test.info().attach('problems', { body: JSON.stringify(now), contentType: 'application/json' });
  const gone = Object.entries(known).flatMap(([check, parts]) =>
    Object.entries(parts).flatMap(([part, themes]) =>
      Object.keys(themes)
        .filter((theme) => now[check]?.[part]?.[theme] === undefined)
        .map((theme) => `${check}: ${part} in ${theme}`),
    ),
  );
  expect.soft(added, 'New problems under M3').toEqual([]);
  expect.soft(gone, 'Fixed, so take it off the list: corepack pnpm update:m3-quality').toEqual([]);
}

const PAGES = [
  ...CONTRAST_VERIFIED.map((c) => `/components/${c.slug}`),
  ...NAV_COMMANDS.filter((c) => c.path.startsWith('/labs/')).map((c) => c.path),
];

for (const path of PAGES) {
  test(path, async ({ page }) => {
    await page.goto(`${path}?tab=examples`, { waitUntil: 'networkidle' });
    const examples = '.mat-mdc-tab-body-active .component-page__tab';
    await inspect(page, path.endsWith('/code-block') ? `${examples} rhombus-code-block` : examples);
  });
}

for (const overlay of OVERLAYS) {
  test(`${overlay.name}, open`, async ({ page }) => {
    await page.goto(`/${overlay.path}?tab=examples`, { waitUntil: 'networkidle' });
    await overlay.open(page);
    await inspect(page, '.cdk-overlay-pane');
  });
}

test('the list names only pages that exist', () => {
  const pages = [...PAGES, ...OVERLAYS.map((o) => `${o.name}, open`)];
  expect(Object.keys(baseline).filter((name) => !pages.includes(name))).toEqual([]);
});
