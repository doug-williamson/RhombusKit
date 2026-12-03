import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RhombusButtonComponent, RhombusCodeBlockComponent } from '@rhombuskit/core';
import { RhombusTopAppBarComponent, TopAppBarVariant } from '@rhombuskit/core/labs';
import { ComponentPageComponent } from '../../../shared/component-page.component';
import { ExampleComponent } from '../../../shared/example.component';
import { LABS_DEMO_ROWS, LABS_DEMO_STYLES } from '../labs-demo';

interface VariantDemo {
  variant: TopAppBarVariant;
  heading: string;
  lead: string;
  title: string;
}

@Component({
  selector: 'app-top-app-bar-page',
  standalone: true,
  imports: [
    RouterLink,
    RhombusButtonComponent,
    RhombusCodeBlockComponent,
    RhombusTopAppBarComponent,
    ComponentPageComponent,
    ExampleComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-component-page title="Top App Bar" [hasUsage]="true" [labs]="true">
      <div overview class="overview">
        <p class="overview__lead">
          A <strong>top app bar</strong> titles the screen and holds its navigation
          and actions. <code>&lt;rhombus-top-app-bar&gt;</code> pins a 64px row to the
          top of the scrolling content; the <code>medium</code> and
          <code>large</code> variants add a headline below it that scrolls away
          under the row. Scroll the frame below.
        </p>

        <section class="showcase-section">
          <h2>Example</h2>
          <app-example [code]="usage">
            <div class="labs-frame" data-demo="hero">
              <div class="labs-frame__scroll">
                <rhombus-top-app-bar variant="medium" title="Workouts">
                  <rhombus-button slot="leading" iconButton variant="ghost" leadingIcon="arrow_back" ariaLabel="Back" />
                  <rhombus-button slot="actions" iconButton variant="ghost" leadingIcon="more_vert" ariaLabel="More options" />
                </rhombus-top-app-bar>
                <div class="labs-frame__content">
                  @for (row of rows; track row) {
                    <p class="labs-frame__row">{{ row }}</p>
                  }
                </div>
              </div>
            </div>
          </app-example>
        </section>

        <section class="showcase-section">
          <h2>When to use</h2>
          <ul>
            <li>As the header of a <strong>mobile screen</strong>: its title, a back or menu action, and up to three actions.</li>
            <li><code>medium</code> / <code>large</code> for a top-level screen whose title deserves room until the user scrolls.</li>
          </ul>
        </section>

        <section class="showcase-section">
          <h2>When not to use</h2>
          <ul>
            <li>
              For a whole application's chrome (brand, side navigation, header actions),
              use the <a routerLink="/components/app-shell">App Shell</a>: the top app bar
              titles one screen inside it.
            </li>
            <li>For a page title on a wide, document-style layout, use a <a routerLink="/components/page-header">Page Header</a>.</li>
          </ul>
        </section>
      </div>

      <div usage class="usage">
        <p class="overview__lead">
          Put the bar <strong>first</strong> in the content that scrolls. The host takes
          no box (<code>display: contents</code>), so its row stays sticky for the whole
          scroll container.
        </p>

        <section class="showcase-section">
          <h2>Import &amp; setup</h2>
          <rhombus-code-block language="typescript" [code]="usage" />
        </section>

        <section class="showcase-section">
          <h2>Anatomy &amp; slots</h2>
          <ul>
            <li><code>[variant]</code>: <code>small</code> (default), <code>center</code>, <code>medium</code> or <code>large</code>.</li>
            <li><code>[title]</code>: the screen's title (title-large in the row; headline-small / headline-medium in the expanded area).</li>
            <li><code>[slot=leading]</code>: one navigation action (back, menu).</li>
            <li><code>[slot=actions]</code>: trailing actions, in on-surface-variant.</li>
            <li><code>[slot=supporting]</code>: a line under the title (a date, a subtitle).</li>
            <li>
              <code>[scrollTarget]</code>: what scrolls under the bar. By default its nearest
              scrolling ancestor (an app shell's content area), else the viewport; pass
              <code>'window'</code> or an element to choose.
            </li>
            <li><code>scrolled</code>: a read-only signal, true once content is under the row.</li>
          </ul>
        </section>

        <section class="showcase-section">
          <h2>Theming</h2>
          <ul>
            <li><code>--bg</code>: the row and headline at rest; <code>--surface-container</code> once scrolled.</li>
            <li><code>--text-primary</code> / <code>--on-surface-variant</code>: title and leading action / trailing actions and supporting text.</li>
            <li><code>--motion-duration-base</code> / <code>--motion-ease-standard</code>: the fill and title fades (none under reduced motion).</li>
          </ul>
        </section>

        <section class="usage__a11y">
          <h2>Accessibility</h2>
          <p>
            Under <code>medium</code> and <code>large</code> the row repeats the title once
            the headline has scrolled away; that copy is <code>aria-hidden</code>, so the
            title is announced once. The title is plain text, not a heading: keep the
            page's <code>&lt;h1&gt;</code> where your outline needs it. Name every icon
            action with <code>ariaLabel</code>. Scroll state comes from an
            <code>IntersectionObserver</code>, not scroll listeners, and the row clears
            <code>env(safe-area-inset-top)</code> under a notch.
          </p>
        </section>
      </div>

      <div examples>
        @for (demo of variants; track demo.variant) {
          <section class="showcase-section">
            <h2>{{ demo.heading }}</h2>
            <p class="showcase-section__lead">{{ demo.lead }}</p>
            <div class="labs-frame" [attr.data-demo]="demo.variant">
              <div class="labs-frame__scroll">
                <rhombus-top-app-bar [variant]="demo.variant" [title]="demo.title">
                  <rhombus-button slot="leading" iconButton variant="ghost" leadingIcon="arrow_back" ariaLabel="Back" />
                  <rhombus-button slot="actions" iconButton variant="ghost" leadingIcon="edit" ariaLabel="Edit" />
                  <rhombus-button slot="actions" iconButton variant="ghost" leadingIcon="more_vert" ariaLabel="More options" />
                  @if (demo.variant === 'large') {
                    <span slot="supporting">Week 3 · Day 2</span>
                  }
                </rhombus-top-app-bar>
                <div class="labs-frame__content">
                  <rhombus-button class="labs-frame__action" variant="secondary">Start workout</rhombus-button>
                  @for (row of rows; track row) {
                    <p class="labs-frame__row">{{ row }}</p>
                  }
                </div>
              </div>
            </div>
          </section>
        }
      </div>
    </app-component-page>
  `,
  styles: LABS_DEMO_STYLES,
})
export default class TopAppBarPageComponent {
  protected readonly rows = LABS_DEMO_ROWS;

  protected readonly variants: readonly VariantDemo[] = [
    { variant: 'small', heading: 'Small', lead: 'A 64px row with a start-aligned title.', title: 'Exercises' },
    { variant: 'center', heading: 'Center-aligned', lead: 'The title holds the centre line whatever sits either side.', title: 'Today' },
    { variant: 'medium', heading: 'Medium', lead: 'A headline-small title below the row (112px in all) scrolls away under it.', title: 'Programs' },
    { variant: 'large', heading: 'Large', lead: 'A headline-medium title and a supporting line (152px in all).', title: 'Training log' },
  ];

  protected readonly usage = `import { RhombusTopAppBarComponent } from '@rhombuskit/core/labs';
import { RhombusButtonComponent } from '@rhombuskit/core';

@Component({
  selector: 'app-workouts',
  imports: [RhombusTopAppBarComponent, RhombusButtonComponent],
  template: \`
    <rhombus-top-app-bar variant="medium" title="Workouts">
      <rhombus-button slot="leading" iconButton variant="ghost"
        leadingIcon="arrow_back" ariaLabel="Back" />
      <rhombus-button slot="actions" iconButton variant="ghost"
        leadingIcon="more_vert" ariaLabel="More options" />
    </rhombus-top-app-bar>
    <!-- the screen's scrolling content -->
  \`,
})
export class WorkoutsComponent {}`;
}
