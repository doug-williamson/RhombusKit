import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  input,
  output,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RhombusIconComponent } from '@rhombuskit/core';

/**
 * `<rhombus-search-bar>` — an M3 search bar (labs: unstable, no semver).
 *
 * A 56px pill on `--surface-container-high`: the kit `search` glyph, a
 * body-large search input, and an optional `[slot=trailing]` (an avatar or an
 * icon button). Material has no search bar, so this is bespoke.
 *
 * Bind a `FormControl<string>` (there is no ControlValueAccessor: the bar is not
 * a form field). Enter emits `submitted` with the value. The host is a
 * `search` landmark; the input is named by `ariaLabel`, else its placeholder.
 *
 * ```html
 * <rhombus-search-bar [control]="query" placeholder="Search exercises" (submitted)="search($event)">
 *   <button slot="trailing" rhombus-button iconButton ariaLabel="Voice search">…</button>
 * </rhombus-search-bar>
 * ```
 */
@Component({
  selector: 'rhombus-search-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [ReactiveFormsModule, RhombusIconComponent],
  styleUrl: './rhombus-search-bar.component.scss',
  host: {
    class: 'rhombus-search-bar',
    role: 'search',
  },
  template: `
    <rhombus-icon class="rhombus-search-bar__icon" name="search" />
    <input
      class="rhombus-search-bar__input"
      type="search"
      enterkeyhint="search"
      [formControl]="control()"
      [attr.placeholder]="placeholder() || null"
      [attr.aria-label]="ariaLabel() ?? (placeholder() || null)"
      (keydown.enter)="submitted.emit(control().value)"
    />
    <div class="rhombus-search-bar__trailing">
      <ng-content select="[slot=trailing]" />
    </div>
  `,
})
export class RhombusSearchBarComponent {
  /** The query. */
  readonly control = input.required<FormControl<string>>();
  /** Hint text; also the input's name when there is no `ariaLabel`. */
  readonly placeholder = input<string>('Search');
  /** The input's accessible name. Defaults to the placeholder. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Emits the query when the user presses Enter. */
  readonly submitted = output<string>();
}
