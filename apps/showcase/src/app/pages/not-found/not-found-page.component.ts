import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RhombusButtonComponent } from '@rhombuskit/core';

/**
 * Any address that has no page. The router shows it for a link that leads nowhere, and
 * the build writes it to `404.html` (see app.config.server.ts), which the host sends
 * with a 404 for an address it doesn't know.
 */
@Component({
  selector: 'app-not-found-page',
  standalone: true,
  imports: [RhombusButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="showcase-page">
      <header class="showcase-page__header">
        <h1>Page not found</h1>
        <p>
          There is no page at this address. The link may be out of date, or the
          address may have a typo. Search from the header, or start here:
        </p>
      </header>
      <div class="showcase-row">
        <rhombus-button routerLink="/">Go to the home page</rhombus-button>
        <rhombus-button appearance="outlined" routerLink="/components/button">
          Browse components
        </rhombus-button>
      </div>
    </div>
  `,
})
export default class NotFoundPageComponent {}
