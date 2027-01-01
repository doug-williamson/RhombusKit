import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RhombusCodeBlockComponent } from '@rhombuskit/core';
import { IconToggleVariant, RhombusIconToggleComponent } from '@rhombuskit/core/labs';
import { ComponentPageComponent } from '../../../shared/component-page.component';
import { ExampleComponent } from '../../../shared/example.component';
import { LABS_DEMO_STYLES } from '../labs-demo';

@Component({
  selector: 'app-icon-toggle-page',
  standalone: true,
  imports: [
    RouterLink,
    RhombusCodeBlockComponent,
    RhombusIconToggleComponent,
    ComponentPageComponent,
    ExampleComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-component-page title="Icon Toggle" [hasUsage]="true" [labs]="true">
      <div overview class="overview">
        <p class="overview__lead">
          An <strong>icon toggle</strong> is an icon button that stays on or off:
          favourite, bookmark, mute. <code>&lt;rhombus-icon-toggle&gt;</code> holds the
          state in <code>[(pressed)]</code>, announces it with
          <code>aria-pressed</code>, and morphs to a full round in primary when pressed.
        </p>

        <section class="showcase-section">
          <h2>Example</h2>
          <app-example [code]="usage">
            <div class="showcase-row labs-toggle-row">
              <rhombus-icon-toggle
                icon="favorite_border"
                pressedIcon="favorite"
                ariaLabel="Favourite"
                [(pressed)]="favourite"
              />
            </div>
          </app-example>
        </section>

        <section class="showcase-section">
          <h2>When to use</h2>
          <ul>
            <li>For a <strong>binary state</strong> the user flips with one tap, shown by an icon alone.</li>
          </ul>
        </section>

        <section class="showcase-section">
          <h2>When not to use</h2>
          <ul>
            <li>For an action that does something once (delete, share), use an icon <a routerLink="/components/button">Button</a>.</li>
            <li>For an on/off setting with a visible label, use a <a routerLink="/components/switch">Switch</a>.</li>
            <li>To choose one of several options, use a <a routerLink="/components/segmented">Segmented</a> control.</li>
          </ul>
        </section>
      </div>

      <div usage class="usage">
        <p class="overview__lead">
          Two-way bind <code>[(pressed)]</code>. <code>pressedIcon</code> swaps the glyph
          while pressed; the name stays the same.
        </p>

        <section class="showcase-section">
          <h2>Import &amp; setup</h2>
          <rhombus-code-block language="typescript" [code]="usage" />
        </section>

        <section class="showcase-section">
          <h2>Anatomy &amp; inputs</h2>
          <ul>
            <li><code>[(pressed)]</code>: the state (a model, default <code>false</code>).</li>
            <li><code>[icon]</code> (required) and <code>[pressedIcon]</code>: the names of the <a routerLink="/components/icon">icons</a> off and on.</li>
            <li><code>[ariaLabel]</code> (required): names the action ("Favourite"), never the state.</li>
            <li><code>[variant]</code>: <code>standard</code> (no container), <code>filled</code>, <code>tonal</code> (default) or <code>outlined</code>.</li>
            <li><code>[size]</code>: <code>md</code> (40px, default) or <code>lg</code> (56px); both keep a 48px touch target.</li>
          </ul>
        </section>

        <section class="showcase-section">
          <h2>Theming</h2>
          <ul>
            <li>Standard: no container; an <code>--on-surface-variant</code> icon, <code>--text-accent</code> when on.</li>
            <li>Filled, off: <code>--surface-container-highest</code> with a <code>--text-accent</code> icon.</li>
            <li>Tonal, off: <code>--secondary-container</code> / <code>--on-secondary-container</code>.</li>
            <li>Outlined, off: an <code>--outline-variant</code> ring; on: <code>--inverse-surface</code> / <code>--inverse-on-surface</code>.</li>
            <li>Filled and tonal, on: primary / on-primary.</li>
            <li>Focus: a <code>--focus-border</code> ring outside the button, for keyboard users.</li>
            <li>Shape: <code>--radius-md</code> → <code>--radius-full</code> on <code>--motion-ease-emphasized</code> (none under reduced motion).</li>
          </ul>
        </section>

        <section class="usage__a11y">
          <h2>Accessibility</h2>
          <p>
            A native <code>&lt;button&gt;</code> with <code>aria-pressed</code>: Space and
            Enter toggle it, and screen readers announce "Favourite, toggle button,
            pressed". Because the state is announced, the label never changes with it.
            Both sizes keep at least a 48px touch target.
          </p>
        </section>
      </div>

      <div examples>
        <section class="showcase-section">
          <h2>Variants</h2>
          <p class="showcase-section__lead">Each of the four, off and then on.</p>
          @for (variant of variants; track variant) {
            <div class="showcase-row labs-toggle-row">
              <span class="labs-toggle-row__label">{{ variant }}</span>
              <rhombus-icon-toggle [variant]="variant" icon="bookmark_border" pressedIcon="bookmark" ariaLabel="Bookmark" />
              <rhombus-icon-toggle [variant]="variant" icon="bookmark_border" pressedIcon="bookmark" ariaLabel="Bookmark" [pressed]="true" />
            </div>
          }
        </section>

        <section class="showcase-section">
          <h2>Sizes</h2>
          <p class="showcase-section__lead">40px md and 56px lg.</p>
          <div class="showcase-row labs-toggle-row">
            <rhombus-icon-toggle icon="volume_up" pressedIcon="volume_off" ariaLabel="Mute" [(pressed)]="muted" />
            <rhombus-icon-toggle size="lg" icon="volume_up" pressedIcon="volume_off" ariaLabel="Mute all" [(pressed)]="muted" />
          </div>
        </section>
      </div>
    </app-component-page>
  `,
  styles: [
    LABS_DEMO_STYLES,
    `
      /* Room for the 48px touch targets: the tab body clips at its edge. */
      .labs-toggle-row {
        padding: 0.25rem;
      }

      .labs-toggle-row__label {
        min-width: 5rem;
        color: var(--text-secondary);
        text-transform: capitalize;
      }
    `,
  ],
})
export default class IconTogglePageComponent {
  protected readonly variants: readonly IconToggleVariant[] = ['standard', 'filled', 'tonal', 'outlined'];
  protected readonly favourite = signal(false);
  protected readonly muted = signal(false);

  protected readonly usage = `import { RhombusIconToggleComponent } from '@rhombuskit/core/labs';

@Component({
  selector: 'app-exercise-card',
  imports: [RhombusIconToggleComponent],
  template: \`
    <rhombus-icon-toggle
      icon="favorite_border"
      pressedIcon="favorite"
      ariaLabel="Favourite"
      [(pressed)]="favourite"
    />
  \`,
})
export class ExerciseCardComponent {
  readonly favourite = signal(false);
}`;
}
