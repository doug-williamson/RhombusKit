import type { Locator, Page } from '@playwright/test';
import { EXAMPLES } from './pages';

/**
 * Every kind of overlay the kit opens, with the docs example that opens it.
 * Overlays render outside the page, so a scan of the page never sees them.
 * Shared by the visual comparison (showcase-vr), the M3 quality check and the
 * keyboard focus test.
 */
export interface Overlay {
  name: string;
  /** Showcase route; open its Examples tab first. */
  path: string;
  open(page: Page): Promise<void>;
}

const examples = (page: Page): Locator => page.locator(EXAMPLES);

/** Centre the trigger first, so the overlay lands in the same place however long the page is. */
async function centred(trigger: Locator): Promise<Locator> {
  await trigger.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  return trigger;
}

const overlay = (
  name: string,
  path: string,
  trigger: (page: Page) => Locator,
  act: 'click' | 'hover' = 'click',
): Overlay => ({
  name,
  path,
  async open(page) {
    await (await centred(trigger(page).first()))[act]();
    await page.locator('.cdk-overlay-pane').first().waitFor({ state: 'visible' });
  },
});

const button = (name: string) => (page: Page) =>
  examples(page).getByRole('button', { name, exact: true });
const combobox = (index: number) => (page: Page) =>
  examples(page).getByRole('combobox').nth(index);

export const OVERLAYS: Overlay[] = [
  overlay('select', 'components/select', combobox(1)),
  overlay('select-multiple', 'components/select', combobox(2)),
  overlay('autocomplete', 'components/autocomplete', combobox(0)),
  overlay('date-picker', 'components/date-picker', button('Open calendar')),
  overlay('date-range-picker', 'components/date-range-picker', button('Open calendar')),
  overlay('menu', 'components/menu', button('Document actions')),
  overlay('overflow-menu', 'components/overflow-menu', button('More actions')),
  // The paginator covers its select with a larger touch target, which takes the click.
  overlay('page-size', 'components/pagination', (page) =>
    examples(page).locator('.mat-mdc-paginator-touch-target'),
  ),
  overlay('dialog', 'components/dialog', button('Move items…')),
  overlay('confirm-dialog', 'components/confirm-dialog', button('Delete post')),
  overlay('sheet-right', 'components/sheet', button('From right')),
  overlay('sheet-bottom', 'components/sheet', button('From bottom')),
  overlay('popover', 'components/popover', button('Below end')),
  overlay('tooltip', 'components/tooltip', button('Above'), 'hover'),
  {
    name: 'toast',
    path: 'components/toast',
    async open(page) {
      for (const name of ['Info', 'Success', 'Warning', 'Error', 'Delete with undo']) {
        await button(name)(page).first().click();
      }
    },
  },
];
