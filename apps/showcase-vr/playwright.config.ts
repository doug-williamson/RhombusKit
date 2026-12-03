import { defineConfig, devices, type Project } from '@playwright/test';

/**
 * Visual-regression suite for the showcase (local-only; never run in CI —
 * baselines are platform-specific). Serves the PRODUCTION build like
 * showcase-e2e, on its own port so both suites can run side by side.
 *
 * Projects: `<profile>-<theme>-<viewport>`. The `vr` target runs the
 * `classic-*` projects (the gating set: classic must stay pixel-identical);
 * `vr-update` re-baselines them.
 */
const PORT = 4301;
const baseURL = `http://localhost:${PORT}`;
const THEME_KEY = 'rhombuskit:theme-preference';

const VIEWPORTS = {
  mobile: { width: 412, height: 915 },
  desktop: { width: 1280, height: 800 },
} as const;
const THEMES = { light: 'rhombus-light', dark: 'rhombus-dark' } as const;

function projects(profile: 'classic'): Project[] {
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
                localStorage: [{ name: THEME_KEY, value: preference }],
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
    },
  },
  use: {
    baseURL,
    reducedMotion: 'reduce',
    trace: 'off',
  },
  projects: projects('classic'),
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
