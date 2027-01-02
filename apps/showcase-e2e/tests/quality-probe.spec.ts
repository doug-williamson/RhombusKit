import { expect, test, type Page } from '@playwright/test';
import { installPageTools } from '../support/page-tools';
import { probe } from '../support/quality-probe';

/**
 * The probe behind m3-quality.spec.ts, on small made-up pages. A probe that goes
 * blind reports nothing, which looks the same as a kit with nothing wrong.
 */
async function check(page: Page, html: string, root = 'main') {
  await page.setContent(
    `<style>* { margin: 0 } body { background: #fff; color: #1d1b20; font: 16px sans-serif }</style><main>${html}</main>`,
  );
  await page.evaluate(installPageTools);
  const { seen, findings } = await page.evaluate(probe, root);
  return { seen, found: findings.map((f) => `${f.check}: ${f.part}`) };
}

const iconButton = (left: number) =>
  `<rhombus-x><button style="position:relative;width:40px;height:40px;padding:0;border:0">
    <svg style="position:absolute;left:${left}px;top:8px;width:24px;height:24px;fill:#1d1b20"></svg>
  </button></rhombus-x>`;
/** As <rhombus-icon> draws it. The first shape is the clear box that many icons start with. */
const drawn = (shape: string) =>
  `<rhombus-x><div class="rhombus-x__mark"><rhombus-icon><span class="rhombus-icon">
    <svg viewBox="0 0 24 24" width="24" height="24"><path d="M0 0h24v24H0z" fill="none" />${shape}</svg>
  </span></rhombus-icon></div></rhombus-x>`;
const outlined = (colour: string) =>
  `<rhombus-x><div class="mat-mdc-notch-piece" style="width:90px;height:40px;border:1px solid ${colour}"></div></rhombus-x>`;

const CASES: [name: string, html: string, found: string[]][] = [
  ['readable text', '<rhombus-x><p>Hello</p></rhombus-x>', []],
  ['faint text', '<rhombus-x><p style="color:#999">Hello</p></rhombus-x>', ['contrast: rhombus-x p text']],
  [
    'text faded by its parent',
    '<rhombus-x style="opacity:.4"><p>Hello</p></rhombus-x>',
    ['contrast: rhombus-x p text'],
  ],
  ['faint text on a disabled control', '<rhombus-x><button disabled style="color:#999">Hello</button></rhombus-x>', []],
  [
    // Material names several things "-disabled" that are not disabled controls.
    'faint text in a menu with its animations off',
    '<rhombus-x class="mat-menu-panel-animations-disabled"><p style="color:#999">Hello</p></rhombus-x>',
    ['contrast: rhombus-x p text'],
  ],
  ['faint text outside the kit', '<p style="color:#999">Hello</p>', []],
  ['a clear outline', outlined('#79747e'), []],
  ['a faint outline', outlined('#ccc'), ['outline: rhombus-x .mat-mdc-notch-piece']],
  [
    'a leftover slate background',
    '<rhombus-x><div class="rhombus-x__bar" style="background:#f1f5f9;width:90px;height:40px"></div></rhombus-x>',
    ['slate: rhombus-x .rhombus-x__bar background'],
  ],
  ['a clear icon', drawn('<path d="M4 11h16v2H4z" fill="#79747e" />'), []],
  [
    'a faint icon, named after its place',
    drawn('<path d="M4 11h16v2H4z" fill="#bbb" />'),
    ['contrast: rhombus-icon .rhombus-x__mark icon'],
  ],
  [
    'a faint icon made of lines',
    drawn('<path d="M4 12h16" fill="none" stroke="#bbb" />'),
    ['contrast: rhombus-icon .rhombus-x__mark icon'],
  ],
  [
    'a leftover slate icon',
    drawn('<path d="M4 4h16v16H4z" fill="#475569" />'),
    ['slate: rhombus-icon .rhombus-x__mark fill'],
  ],
  ['a faint icon on a disabled control', `<button disabled>${drawn('<path d="M4 4h16v16H4z" fill="#bbb" />')}</button>`, []],
  ['a centred icon', iconButton(8), []],
  ['an icon 1px off centre', iconButton(9), ['off-centre: rhombus-x button']],
];

for (const [name, html, expected] of CASES) {
  test(`probe: ${name}`, async ({ page }) => {
    expect((await check(page, html)).found).toEqual(expected);
  });
}

test('probe: an open overlay, wherever it renders', async ({ page }) => {
  const pane = '<div class="cdk-overlay-pane"><p style="color:#999">Hello</p></div>';
  const { found } = await check(page, `<rhombus-x>${pane}</rhombus-x>`, '.cdk-overlay-pane');
  expect(found).toEqual(['contrast: overlay p text']);
});

test('probe: says when there was nothing to check', async ({ page }) => {
  expect((await check(page, '<p>Hello</p>')).seen).toBe(0);
  expect((await check(page, '<rhombus-x><p>Hello</p></rhombus-x>')).seen).toBeGreaterThan(0);
});
