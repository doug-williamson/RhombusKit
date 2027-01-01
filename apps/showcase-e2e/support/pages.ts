import { CONTRAST_VERIFIED } from '../../showcase/src/app/pages/accessibility/a11y-coverage';
import { NAV_COMMANDS } from '../../showcase/src/app/shared/navigation';

/** Every component and labs page. */
export const PAGES = [
  ...CONTRAST_VERIFIED.map((c) => `/components/${c.slug}`),
  ...NAV_COMMANDS.filter((c) => c.path.startsWith('/labs/')).map((c) => c.path),
];

/** What the Examples tab shows. Open the page with `?tab=examples` first. */
export const EXAMPLES = '.mat-mdc-tab-body-active .component-page__tab';
