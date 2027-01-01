import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import { MAIN, YOURS } from './tests/capture';

/**
 * Visual comparison of the showcase: `main` against your working tree. Started
 * by compare.mjs, which builds both and passes their folders in. Every test
 * photographs the same page from both builds, so there are no saved images to
 * keep up to date and the result does not depend on the machine.
 *
 * Projects are screen sizes. Each test photographs four looks: M3 and Classic, in
 * light and dark (see LOOKS). Classic is frozen until it is removed in 2.0, so it
 * should never come up as different.
 */
const OUT = join(__dirname, '..', '..', 'tmp', 'vr');

const SIZES = {
  desktop: { width: 1280, height: 800 },
  mobile: { width: 412, height: 915 },
} as const;

/** What the showcase restores before first paint: the first look in LOOKS. */
const STORED = [
  { name: 'rhombuskit:theme-preference', value: 'rhombus-light' },
  // Mirrors PROFILE_STORAGE_KEY in apps/showcase/src/app/shared/profile-preference.ts.
  { name: 'rhombuskit:profile', value: 'm3' },
];

const serve = (dir: string | undefined, url: string) => ({
  command: `node serve.mjs "${dir}" ${new URL(url).port}`,
  url,
  reuseExistingServer: false,
});

export default defineConfig({
  testDir: './tests',
  outputDir: join(OUT, 'results'),
  // Written during the run from the `main` build; tmp/ is git-ignored.
  snapshotPathTemplate: join(OUT, 'main-images', '{projectName}', '{arg}{ext}'),
  fullyParallel: true,
  workers: process.env['CI'] ? 4 : '75%',
  reporter: [
    ['./summary-reporter.ts'],
    ['html', { open: 'never', outputFolder: join(OUT, 'report') }],
  ],
  timeout: 90_000,
  expect: {
    timeout: 15_000,
    // Both photos come from the same browser on the same machine, so allow only
    // the rounding in how it smooths curves: 1/255 per channel. The default of
    // 0.2 is far too loose, and lets a slate grey pass for an M3 grey.
    toMatchSnapshot: { maxDiffPixels: 0, threshold: 0.005 },
  },
  use: {
    ...devices['Desktop Chrome'],
    // Chrome repaints only the part of a tile that changed, and can then round a
    // curve differently from one photo to the next, even on an unchanged page.
    launchOptions: { args: ['--disable-partial-raster'] },
    contextOptions: { reducedMotion: 'reduce' },
    storageState: {
      cookies: [],
      origins: [MAIN, YOURS].map((origin) => ({ origin, localStorage: STORED })),
    },
    trace: 'off',
  },
  projects: Object.entries(SIZES).map(([name, viewport]) => ({ name, use: { viewport } })),
  webServer: [serve(process.env['VR_MAIN_DIR'], MAIN), serve(process.env['VR_YOURS_DIR'], YOURS)],
});
