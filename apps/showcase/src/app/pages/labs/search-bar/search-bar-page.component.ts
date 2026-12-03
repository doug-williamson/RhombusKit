import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RhombusAvatarComponent, RhombusButtonComponent, RhombusCodeBlockComponent } from '@rhombuskit/core';
import { RhombusSearchBarComponent } from '@rhombuskit/core/labs';
import { ComponentPageComponent } from '../../../shared/component-page.component';
import { ExampleComponent } from '../../../shared/example.component';
import { LABS_DEMO_STYLES } from '../labs-demo';

@Component({
  selector: 'app-search-bar-page',
  standalone: true,
  imports: [
    RouterLink,
    RhombusAvatarComponent,
    RhombusButtonComponent,
    RhombusCodeBlockComponent,
    RhombusSearchBarComponent,
    ComponentPageComponent,
    ExampleComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-component-page title="Search Bar" [hasUsage]="true" [labs]="true">
      <div overview class="overview">
        <p class="overview__lead">
          A <strong>search bar</strong> is the entry point to search on a mobile screen.
          <code>&lt;rhombus-search-bar&gt;</code> is a 56px pill with the kit's search
          glyph, an input bound to a <code>FormControl</code>, and a trailing slot.
          Material has no search bar, so this one is bespoke.
        </p>

        <section class="showcase-section">
          <h2>Example</h2>
          <app-example [code]="usage">
            <div class="labs-search">
              <rhombus-search-bar
                [control]="heroQuery"
                placeholder="Search exercises"
                (submitted)="lastSubmitted.set($event)"
              />
            </div>
          </app-example>
        </section>

        <section class="showcase-section">
          <h2>When to use</h2>
          <ul>
            <li>At the top of a mobile screen whose content is <strong>found by searching</strong>: an exercise library, a contact list.</li>
          </ul>
        </section>

        <section class="showcase-section">
          <h2>When not to use</h2>
          <ul>
            <li>For a search field inside a form or a filter panel, use an <a routerLink="/components/input">Input</a>.</li>
            <li>To pick one value from a known list as the user types, use an <a routerLink="/components/autocomplete">Autocomplete</a>.</li>
          </ul>
        </section>
      </div>

      <div usage class="usage">
        <p class="overview__lead">
          Bind a <code>FormControl&lt;string&gt;</code> and listen to
          <code>(submitted)</code>, which emits the query on Enter. The bar is not a form
          field: there is no <code>ControlValueAccessor</code>.
        </p>

        <section class="showcase-section">
          <h2>Import &amp; setup</h2>
          <rhombus-code-block language="typescript" [code]="usage" />
        </section>

        <section class="showcase-section">
          <h2>Anatomy &amp; inputs</h2>
          <ul>
            <li><code>[control]</code> (required): the query's <code>FormControl&lt;string&gt;</code>.</li>
            <li><code>[placeholder]</code>: hint text, default <code>Search</code>.</li>
            <li><code>[ariaLabel]</code>: the input's name; defaults to the placeholder.</li>
            <li><code>(submitted)</code>: the query, on Enter.</li>
            <li><code>[slot=trailing]</code>: an avatar or an icon button after the input.</li>
          </ul>
        </section>

        <section class="showcase-section">
          <h2>Theming</h2>
          <ul>
            <li><code>--surface-container-high</code> / <code>--radius-full</code>: the pill.</li>
            <li><code>--text-primary</code> / <code>--on-surface-variant</code>: query and icon / placeholder and trailing actions.</li>
            <li><code>--focus-border</code>: the focus ring, drawn on the pill.</li>
          </ul>
        </section>

        <section class="usage__a11y">
          <h2>Accessibility</h2>
          <p>
            The host is a <code>search</code> landmark and the input is
            <code>type="search"</code> with <code>enterkeyhint="search"</code>, so a phone
            keyboard shows a search key. The glyph is an SVG, hidden from assistive
            technology, and renders without an icon font. The focus ring sits on the whole
            pill.
          </p>
        </section>
      </div>

      <div examples>
        <section class="showcase-section">
          <h2>Default</h2>
          <p class="showcase-section__lead">
            Press Enter to submit.
            @if (lastSubmitted(); as query) {
              Last submitted: <strong>{{ query }}</strong>
            }
          </p>
          <div class="labs-search">
            <rhombus-search-bar
              [control]="query"
              placeholder="Search exercises"
              (submitted)="lastSubmitted.set($event)"
            />
          </div>
        </section>

        <section class="showcase-section">
          <h2>With trailing content</h2>
          <p class="showcase-section__lead">An icon button or an avatar in the trailing slot.</p>
          <div class="labs-search">
            <rhombus-search-bar [control]="trailingQuery" placeholder="Search the library">
              <rhombus-button slot="trailing" iconButton variant="ghost" leadingIcon="mic" ariaLabel="Search by voice" />
              <rhombus-avatar slot="trailing" name="Ada Lovelace" size="sm" />
            </rhombus-search-bar>
          </div>
        </section>
      </div>
    </app-component-page>
  `,
  styles: [
    LABS_DEMO_STYLES,
    `
      .labs-search {
        max-width: 26rem;
      }
    `,
  ],
})
export default class SearchBarPageComponent {
  protected readonly heroQuery = new FormControl('', { nonNullable: true });
  protected readonly query = new FormControl('', { nonNullable: true });
  protected readonly trailingQuery = new FormControl('', { nonNullable: true });
  protected readonly lastSubmitted = signal('');

  protected readonly usage = `import { FormControl } from '@angular/forms';
import { RhombusSearchBarComponent } from '@rhombuskit/core/labs';

@Component({
  selector: 'app-library',
  imports: [RhombusSearchBarComponent],
  template: \`
    <rhombus-search-bar
      [control]="query"
      placeholder="Search exercises"
      (submitted)="search($event)"
    />
  \`,
})
export class LibraryComponent {
  readonly query = new FormControl('', { nonNullable: true });
  search(query: string): void {}
}`;
}
