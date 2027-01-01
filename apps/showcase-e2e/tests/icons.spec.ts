import { expect, test } from '@playwright/test';
import { NAV_COMMANDS } from '../../showcase/src/app/shared/navigation';

/**
 * This site loads no icon font, because an app built from the kit may not either. Without it,
 * an icon nobody registered is only its name, in a <mat-icon>. Here every page is read as it
 * is served. m3-quality.spec.ts looks at the examples, and at everything that opens over them.
 */
test('no page needs an icon font', async ({ request }) => {
  await Promise.all(
    NAV_COMMANDS.map(async ({ path }) => {
      const html = await (await request.get(path)).text();
      expect.soft(html.includes('<rhombus-icon'), `${path} has the header's icons`).toBe(true);
      const names = [...html.matchAll(/<mat-icon[^>]*>([^<]*)/g)].map(([, name]) => name);
      expect.soft(names, `${path} shows these as text`).toEqual([]);
    }),
  );
});
