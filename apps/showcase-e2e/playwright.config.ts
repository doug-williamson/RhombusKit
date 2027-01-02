import { defineConfig, devices } from '@playwright/test';

/**
 * Phase 4 (secondary a11y scan): the only reliable colour-contrast check.
 *
 * jsdom has no layout engine, so the jest-axe pass in `@rhombuskit/core`
 * deliberately skips `color-contrast`. This suite renders the showcase for
 * real in a browser and runs axe's `color-contrast` rule over every page, in both
 * themes and profiles, verifying the token contrast pairs clear WCAG 2.1 AA (4.5:1).
 *
 * The showcase is served from its PRODUCTION build (`serve-static` runs the
 * build target first) so we measure the optimised, bundled CSS — the same
 * styles a consumer ships, not dev-server output.
 *
 * `phone/` runs against apps/phone instead: an app the size of a phone, with touch
 * and no icon font.
 */
const DOCS = 4300;
const PHONE = 4303;
const isCI = !!process.env['CI'];

/**
 * serve-static's buildTarget builds the app (and its workspace deps) before serving
 * it. Run from the workspace root so @nx/web:file-server resolves its relative
 * staticFilePath (cwd defaults to this config's dir, which would break that).
 */
const serve = (app: string, port: number) => ({
  command: `pnpm exec nx run ${app}:serve-static --port=${port}`,
  cwd: '../..',
  url: `http://localhost:${port}`,
  reuseExistingServer: !isCI,
  timeout: 300_000,
  stdout: 'pipe' as const,
  stderr: 'pipe' as const,
});

export default defineConfig({
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI
    ? [['list'], ['html', { open: 'never' }]]
    : [['list']],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: { trace: 'on-first-retry' },
  projects: [
    {
      name: 'chromium',
      testDir: './tests',
      use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${DOCS}` },
    },
    {
      name: 'phone',
      testDir: './phone',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 390, height: 844 },
        baseURL: `http://localhost:${PHONE}`,
      },
    },
  ],
  // Playwright starts the second once the first is up, so their builds never collide.
  webServer: [serve('showcase', DOCS), serve('phone', PHONE)],
});
