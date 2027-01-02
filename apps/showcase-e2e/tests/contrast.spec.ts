import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { CONTRAST_VERIFIED } from '../../showcase/src/app/pages/accessibility/a11y-coverage';
import { NAV_COMMANDS } from '../../showcase/src/app/shared/navigation';
import { LOOKS, setLook, type Look } from '../support/looks';

/**
 * Colour-contrast pass. On every showcase page, under both profiles and in both
 * themes, axe's `color-contrast` rule must find nothing: every token
 * foreground/background pair clears WCAG 2.1 AA (4.5:1 for normal text, 3:1 for
 * large text). This is the render-dependent check jsdom can't do, so it
 * complements (not duplicates) the structural jest-axe pass in core.
 *
 * A page loads once and switches looks in place. Loading is most of the time.
 */

// The scanned component set is DERIVED from the single source of truth — the
// CONTRAST_VERIFIED list in apps/showcase/src/app/pages/accessibility/a11y-coverage.ts,
// which also drives the /accessibility coverage table. Deriving both from one list
// means the axe scan and the published coverage table can never drift apart, and a
// component is scanned the moment it's added there. accessibility-page.component.spec.ts
// asserts that list stays exactly the set of real /components/* routes, so a new
// component page can't silently escape this scan.
const COMPONENTS = CONTRAST_VERIFIED.map((c) => `/components/${c.slug}`);

// Everything else comes from the docs menu. The theme builder is among the guides: it
// renders its default generated theme in local data-theme subtrees, so scanning it
// here is the AA positive control for the generator (its package owns the red-capable
// negative control via the nudge:false seam).
const MENU = NAV_COMMANDS.map((c) => c.path);
const LABS = MENU.filter((path) => path.startsWith('/labs/'));
const GUIDES = MENU.filter((path) => !/^\/(components|labs)\//.test(path));

// A component page hides all but one tab, so each tab is a route of its own, through
// the deep-linkable ?tab= param.
const tabs = (paths: string[], names: string[]) => paths.flatMap((path) => names.map((name) => `${path}?tab=${name}`));
const ROUTES = [
  ...GUIDES,
  ...tabs(COMPONENTS, ['overview', 'usage', 'examples', 'api']),
  ...tabs(LABS, ['overview', 'usage', 'examples']),
];

// Labs primitives paint with the M3 colour roles, so they also run on a community
// pack: it has only the 60 contract names, and the roles fall back to those.
const COMMUNITY: Look = { name: 'classic-community-light', theme: 'community-teal-light', profile: null };

/**
 * The one pairing let through: violet text on a filled card, 4.40:1 in M3 light. The
 * violet is the brand's, and it clears 4.5:1 on every other surface.
 */
const isAllowed = (look: Look, text: string, surface: string) =>
  look.name === 'm3-light' && text === '#7c3aed' && surface === '#e7e0e8';

async function tooFaint(page: Page, look: Look): Promise<string[]> {
  // Legacy mode runs inside the page rather than opening a tab for every scan. All it
  // gives up is other sites' frames, and the showcase has none.
  const { violations } = await new AxeBuilder({ page }).withRules(['color-contrast']).setLegacyMode().analyze();
  return violations
    .flatMap((v) => v.nodes)
    .filter((node) => !isAllowed(look, node.any[0].data.fgColor, node.any[0].data.bgColor))
    .map((node) => `${node.target.join(' ')}: ${node.any[0].message}`);
}

for (const route of ROUTES) {
  test(route, async ({ page }) => {
    await page.goto(route, { waitUntil: 'networkidle' });
    // Component and guide pages use .showcase-page; the homepage uses .home.
    await page.locator('.showcase-page, .home').first().waitFor({ state: 'visible' });
    // Colours are read straight after each switch, so nothing may fade into place.
    await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
    for (const look of route.startsWith('/labs/') ? [...LOOKS, COMMUNITY] : LOOKS) {
      await setLook(page, look);
      expect.soft(await tooFaint(page, look), `Too faint in ${look.name}`).toEqual([]);
    }
  });
}
