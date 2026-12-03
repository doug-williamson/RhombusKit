import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RhombusCodeBlockComponent } from '@rhombuskit/core';
import { FabColor, FabSize, RhombusFabComponent } from '@rhombuskit/core/labs';
import { ComponentPageComponent } from '../../../shared/component-page.component';
import { ExampleComponent } from '../../../shared/example.component';
import { LABS_DEMO_ROWS, LABS_DEMO_STYLES } from '../labs-demo';

@Component({
  selector: 'app-fab-page',
  standalone: true,
  imports: [
    RouterLink,
    RhombusCodeBlockComponent,
    RhombusFabComponent,
    ComponentPageComponent,
    ExampleComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-component-page title="FAB" [hasUsage]="true" [labs]="true">
      <div overview class="overview">
        <p class="overview__lead">
          A <strong>floating action button</strong> carries a screen's primary action.
          <code>&lt;rhombus-fab&gt;</code> is fixed to the bottom-end corner (inside an
          app shell, above its bottom nav). With a label it is an extended FAB, and
          <code>collapseOnScroll</code> folds it to its icon while the page scrolls
          down. Scroll the frame below.
        </p>

        <section class="showcase-section">
          <h2>Example</h2>
          <app-example [code]="usage">
            <div class="labs-frame" data-demo="collapse">
              <div class="labs-frame__scroll">
                <div class="labs-frame__content">
                  @for (row of rows; track row) {
                    <p class="labs-frame__row">{{ row }}</p>
                  }
                </div>
                <rhombus-fab icon="add" label="New workout" collapseOnScroll />
              </div>
            </div>
          </app-example>
        </section>

        <section class="showcase-section">
          <h2>When to use</h2>
          <ul>
            <li>For the <strong>one</strong> most important action on a mobile screen: start a workout, compose, add.</li>
            <li>Extended (with a label) when the action needs words; collapse it on scroll to free the content.</li>
          </ul>
        </section>

        <section class="showcase-section">
          <h2>When not to use</h2>
          <ul>
            <li>For secondary or destructive actions, or more than one per screen: use a <a routerLink="/components/button">Button</a>.</li>
            <li>On wide, desktop layouts where the action fits in the page or toolbar.</li>
          </ul>
        </section>
      </div>

      <div usage class="usage">
        <p class="overview__lead">
          Place one FAB per screen; it positions itself. In
          <code>&lt;rhombus-app-shell navMode="bottom"&gt;</code> the shell publishes its
          bottom nav's height as <code>--rhombus-fab-offset-bottom</code>, so the FAB
          clears the nav; without one it clears the bottom safe-area inset.
        </p>

        <section class="showcase-section">
          <h2>Import &amp; setup</h2>
          <rhombus-code-block language="typescript" [code]="usage" />
        </section>

        <section class="showcase-section">
          <h2>Anatomy &amp; inputs</h2>
          <ul>
            <li><code>[icon]</code> (required): the glyph name.</li>
            <li><code>[label]</code>: the visible label; makes the FAB extended. A <code>small</code> FAB never shows it and uses it as its name.</li>
            <li><code>[ariaLabel]</code>: the name when there is no label (dev mode logs an error with neither).</li>
            <li><code>[size]</code>: <code>small</code> (40px), <code>default</code> (56px) or <code>large</code> (96px).</li>
            <li><code>[color]</code>: <code>primary</code> (default), <code>secondary</code>, <code>tertiary</code> or <code>surface</code>.</li>
            <li><code>collapseOnScroll</code>: fold an extended FAB to its icon while scrolling down; <code>collapsed</code> is a read-only signal.</li>
          </ul>
        </section>

        <section class="showcase-section">
          <h2>Theming</h2>
          <ul>
            <li><code>--primary-container</code> / <code>--secondary-container</code> / <code>--tertiary-container</code> and their <code>--on-*</code> pairs; <code>surface</code> is <code>--surface-container-low</code> with <code>--text-accent</code> (an AA pair in every pack).</li>
            <li><code>--radius-md</code> / <code>--radius-lg</code> / <code>--radius-xl</code>: small, default and large corners.</li>
            <li><code>--rhombus-fab-offset-bottom</code>: the distance kept clear below the FAB (set by the app shell).</li>
          </ul>
        </section>

        <section class="usage__a11y">
          <h2>Accessibility</h2>
          <p>
            An icon alone has no accessible name, so give every FAB a <code>label</code>
            or an <code>ariaLabel</code>. While collapsed, the label leaves the layout but
            stays in the accessibility tree, so the name never changes. Collapse runs on
            a passive, frame-throttled scroll listener and ignores small jitter.
          </p>
        </section>
      </div>

      <div examples>
        <section class="showcase-section">
          <h2>Sizes</h2>
          <p class="showcase-section__lead">
            40px small, 56px default and 96px large. (Laid out inline here; in an app
            the FAB is fixed to the corner.)
          </p>
          <div class="showcase-row labs-inline">
            @for (size of sizes; track size) {
              <rhombus-fab icon="add" [size]="size" [ariaLabel]="'Add (' + size + ' FAB)'" />
            }
          </div>
        </section>

        <section class="showcase-section">
          <h2>Colours</h2>
          <p class="showcase-section__lead">Each fills with an M3 container role.</p>
          <div class="showcase-row labs-inline">
            @for (color of colors; track color) {
              <rhombus-fab icon="edit" [color]="color" [label]="color.charAt(0).toUpperCase() + color.slice(1)" />
            }
          </div>
        </section>

        <section class="showcase-section">
          <h2>Collapse on scroll</h2>
          <p class="showcase-section__lead">
            The extended FAB folds to its icon on the way down and re-extends on the way up.
          </p>
          <div class="labs-frame" data-demo="collapse-example">
            <div class="labs-frame__scroll">
              <div class="labs-frame__content">
                @for (row of rows; track row) {
                  <p class="labs-frame__row">{{ row }}</p>
                }
              </div>
              <rhombus-fab icon="add" label="New workout" color="secondary" collapseOnScroll />
            </div>
          </div>
        </section>
      </div>
    </app-component-page>
  `,
  styles: [
    LABS_DEMO_STYLES,
    `
      /* Demo only: lay the FABs out inline instead of pinning each to the corner. */
      .labs-inline rhombus-fab {
        position: static;
      }
    `,
  ],
})
export default class FabPageComponent {
  protected readonly rows = LABS_DEMO_ROWS;
  protected readonly sizes: readonly FabSize[] = ['small', 'default', 'large'];
  protected readonly colors: readonly FabColor[] = ['primary', 'secondary', 'tertiary', 'surface'];

  protected readonly usage = `import { RhombusFabComponent } from '@rhombuskit/core/labs';

@Component({
  selector: 'app-sessions',
  imports: [RhombusFabComponent],
  template: \`
    <!-- the screen's scrolling content -->
    <rhombus-fab icon="add" label="New workout" collapseOnScroll (click)="start()" />
  \`,
})
export class SessionsComponent {
  start(): void {}
}`;
}
