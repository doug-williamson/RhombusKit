import { expect, test } from '@playwright/test';
import { focusRing } from '../support/focus-ring';
import { installPageTools } from '../support/page-tools';

/** The check behind focus.spec.ts, on small made-up pages: what counts as a ring, and what doesn't. */
const RING = 'outline: 2px solid #7c3aed; outline-offset: 2px';
const button = (style: string, inside = '') => `<button style="width:80px;height:40px;border:0;${style}">${inside}Go</button>`;
/** Material's indicator, in a button filled with `fill`. */
const indicator = (fill: string, margin: string) =>
  `<style>.mat-focus-indicator { position: absolute; inset: 0 }
    .mat-focus-indicator::before { content: ''; position: absolute; inset: 0; margin: ${margin}; border: 2px solid #7c3aed }</style>
  ${button(`position:relative;outline:0;background:${fill}`, '<span class="mat-focus-indicator"></span>')}`;

const CASES: [name: string, html: string, problem: string | null][] = [
  ['an outline', button(RING), null],
  ['no outline', button('outline:0'), 'it has no ring'],
  ['a faint one', button('outline:2px solid #ddd6fe'), 'its ring is 1.39:1'],
  ['one on an invisible input', `<input type="checkbox" style="opacity:0;${RING}">`, 'its ring is on something invisible'],
  ["Material's, outside the button", indicator('#7c3aed', '-4px'), null],
  ["Material's, lost in the button's fill", indicator('#7c3aed', '0'), 'its ring is 1.00:1'],
  [
    'one that a parent crops',
    `<div style="overflow:hidden;width:80px;height:40px">${button(RING)}</div>`,
    'its ring is cropped',
  ],
  [
    'one that only looks cropped, on a fixed button',
    `<div style="overflow:hidden;width:80px;height:40px">${button(`position:fixed;left:200px;top:200px;${RING}`)}</div>`,
    null,
  ],
  ['one on the chip around the button', `<div class="rhombus-chip" style="${RING}">${button('outline:0')}</div>`, null],
  ['one on some other parent', `<div style="${RING}">${button('outline:0')}</div>`, 'it has no ring'],
];

for (const [name, html, problem] of CASES) {
  test(`focus ring: ${name}`, async ({ page }) => {
    await page.setContent(`<body style="margin:0;background:#fff"><main style="padding:20px">${html}</main>`);
    await page.evaluate(installPageTools);
    await page.locator('button, input').focus();
    expect((await page.evaluate(focusRing, 'main')).problem).toBe(problem);
  });
}
