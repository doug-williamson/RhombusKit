import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

export const MAIN = 'http://127.0.0.1:4302';
export const YOURS = 'http://127.0.0.1:4301';

/** Annotations that summary-reporter.ts reads. CHANGED is described by its look. */
export const CHANGED = 'visual-change';
export const NEW = 'visual-new';

/**
 * Every page is photographed in each of these. It loads in the first (see the
 * stored preferences in playwright.config.ts) and the rest are switched in place,
 * the way the showcase's own controls do it, which saves three loads in four.
 */
export const LOOKS = [
  { name: 'm3-light', theme: 'rhombus-light', profile: 'm3' },
  { name: 'm3-dark', theme: 'rhombus-dark', profile: 'm3' },
  { name: 'classic-light', theme: 'rhombus-light', profile: null },
  { name: 'classic-dark', theme: 'rhombus-dark', profile: null },
] as const;

/** Takes one photo of whatever is on screen. */
type Camera = () => Promise<Buffer>;
type Photos = Map<string, Buffer>;

/** The Node 18 typings don't accept a Buffer as a Uint8Array under TypeScript 5.9. */
const bytes = (photo: Buffer) => photo as unknown as Uint8Array;

/** Open a showcase route from one build. False when that build has no such page. */
export async function open(page: Page, origin: string, path: string): Promise<boolean> {
  const response = await page.goto(`${origin}/${path}`, { waitUntil: 'networkidle' });
  if (response?.status() === 404) return false;
  await page.locator('.showcase-page').first().waitFor({ state: 'visible' });
  await page.evaluate(() => document.fonts.ready);
  return true;
}

/** Keep taking photos until two in a row match, so nothing is caught mid-move. */
async function settled(camera: Camera): Promise<Buffer> {
  let last = await camera();
  for (let i = 0; i < 20; i++) {
    const next = await camera();
    if (next.equals(bytes(last))) return next;
    last = next;
  }
  throw new Error('The page never stopped moving, so it cannot be compared.');
}

const differing = (main: Photos, yours: Photos): string[] =>
  LOOKS.map((look) => look.name).filter((n) => !yours.get(n)!.equals(bytes(main.get(n)!)));

/**
 * Photograph the same thing from both builds and fail on any difference. `aim`
 * opens it in one build and returns the camera, or null if it isn't there.
 *
 * Identical photos settle it at once. A difference is only believed after a
 * second, slower look at both builds, which rules out a font that loaded late or
 * a panel still opening.
 */
export async function compare(
  page: Page,
  name: string,
  aim: (origin: string) => Promise<Camera | null>,
): Promise<void> {
  const info = test.info();
  const size = page.viewportSize()!;

  const shoot = async (origin: string, take: (camera: Camera) => Promise<Buffer>) => {
    await page.setViewportSize(size);
    const camera = await aim(origin);
    if (!camera) return null;
    const photos: Photos = new Map();
    for (const look of LOOKS) {
      await page.evaluate(({ theme, profile }) => {
        const html = document.documentElement;
        html.setAttribute('data-theme', theme);
        if (profile) html.setAttribute('data-profile', profile);
        else html.removeAttribute('data-profile');
      }, look);
      photos.set(look.name, await take(camera));
    }
    return photos;
  };

  const once = (camera: Camera) => camera();
  let yours = await shoot(YOURS, once);
  let main = await shoot(MAIN, once);
  if (yours && !main) {
    info.annotations.push({ type: NEW });
    return;
  }
  if (yours && main && differing(main, yours).length) {
    yours = await shoot(YOURS, settled);
    main = await shoot(MAIN, settled);
  }
  if (!yours || !main) throw new Error('Your build does not have this page.');

  for (const look of differing(main, yours)) {
    const file = `${name}-${look}.png`;
    const expected = info.snapshotPath(file);
    mkdirSync(dirname(expected), { recursive: true });
    writeFileSync(expected, bytes(main.get(look)!));
    const errors = info.errors.length;
    expect.soft(yours.get(look)!).toMatchSnapshot(file);
    if (info.errors.length > errors) info.annotations.push({ type: CHANGED, description: look });
  }
}
