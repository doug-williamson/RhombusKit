import { join } from 'node:path';
import { defineConfig, devices, type Project } from '@playwright/test';

/**
 * Visual-regression suite for the showcase (local-only; never run in CI —
 * baselines are platform-specific). Serves the PRODUCTION build like
 * showcase-e2e, on its own port so both suites can run side by side.
 *
 * Projects: `<profile>-<theme>-<viewport>`. The `vr` target runs the
 * `classic-*` projects (the gating set: classic must stay pixel-identical);
 * `vr-update` re-baselines them. `vr-m3` runs the `m3-*` projects (the M3
 * profile, seeded through the showcase's stored profile preference, which the
 * pre-paint script in index.html restores). It is not a gate: its baselines are
 * refreshed once per wave, not per commit.
 */
const PORT = 4301;
const baseURL = `http://localhost:${PORT}`;
const THEME_KEY = 'rhombuskit:theme-preference';
/** Mirrors PROFILE_STORAGE_KEY in apps/showcase/src/app/shared/profile-preference.ts. */
const PROFILE_KEY = 'rhombuskit:profile';

const VIEWPORTS = {
  mobile: { width: 412, height: 915 },
  desktop: { width: 1280, height: 800 },
} as const;
const THEMES = { light: 'rhombus-light', dark: 'rhombus-dark' } as const;

function projects(profile: 'classic' | 'm3'): Project[] {
  const out: Project[] = [];
  for (const [theme, preference] of Object.entries(THEMES)) {
    for (const [vp, viewport] of Object.entries(VIEWPORTS)) {
      out.push({
        name: `${profile}-${theme}-${vp}`,
        use: {
          ...devices['Desktop Chrome'],
          viewport,
          storageState: {
            cookies: [],
            origins: [
              {
                origin: baseURL,
                localStorage: [
                  { name: THEME_KEY, value: preference },
                  ...(profile === 'm3' ? [{ name: PROFILE_KEY, value: 'm3' }] : []),
                ],
              },
            ],
          },
        },
      });
    }
  }
  return out;
}

export default defineConfig({
  testDir: './tests',
  snapshotPathTemplate:
    '{testDir}/../__screenshots__/{platform}/{projectName}/{arg}{ext}',
  fullyParallel: true,
  workers: 2,
  reporter: [['list']],
  timeout: 90_000,
  expect: {
    timeout: 15_000,
    toHaveScreenshot: {
      maxDiffPixels: 0,
      animations: 'disabled',
      caret: 'hide',
      // Hides showcase chrome that is not under test (the header's Classic / M3
      // switch), so docs-only header controls never shift a baseline.
      stylePath: join(__dirname, 'vr-hide.css'),
    },
  },
  use: {
    baseURL,
    reducedMotion: 'reduce',
    trace: 'off',
  },
  projects: [...projects('classic'), ...projects('m3')],
  webServer: {
    // --watch=false: the file-server rebuilds on every source change by default,
    // and the token generator rewrites its outputs on each build, so watch mode
    // loops. VR needs one fixed build per run anyway.
    command: `pnpm exec nx run showcase:serve-static --port=${PORT} --watch=false`,
    cwd: '../..',
    url: baseURL,
    // Never reuse: a server left over from before an edit would serve a stale build.
    reuseExistingServer: false,
    timeout: 300_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
