import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  input,
  model,
} from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { RhombusIconComponent } from '@rhombuskit/core';

/**
 * Icon toggle style (the M3 four): `standard` (no container), `filled`, `tonal`
 * (secondary container) or `outlined` (a ring).
 */
export type IconToggleVariant = 'standard' | 'filled' | 'tonal' | 'outlined';

/** Icon toggle size: 40px `md` or 56px `lg` (the touch target is at least 48px). */
export type IconToggleSize = 'md' | 'lg';

/**
 * `<rhombus-icon-toggle>` — an M3 toggle icon button (labs: unstable, no semver).
 *
 * A Material icon button with `aria-pressed`: `[(pressed)]` holds the state.
 * Unpressed it has `--radius-md` corners and its variant's container. Pressed,
 * filled and tonal fill with primary, outlined fills with the inverse surface,
 * and standard (no container) turns its icon to the accent colour; the shape
 * morphs to a full round on the emphasized curve (instantly under reduced motion). `pressedIcon` swaps the glyph while
 * pressed; the accessible name (`ariaLabel`, required) stays the same, since
 * `aria-pressed` carries the state.
 *
 * ```html
 * <rhombus-icon-toggle icon="favorite_border" pressedIcon="favorite" ariaLabel="Favourite"
 *   [(pressed)]="isFavourite" />
 * ```
 */
@Component({
  selector: 'rhombus-icon-toggle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [MatIconButton, RhombusIconComponent],
  styleUrl: './rhombus-icon-toggle.component.scss',
  host: {
    class: 'rhombus-icon-toggle',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.data-pressed]': "pressed() ? '' : null",
  },
  template: `
    <button
      mat-icon-button
      type="button"
      class="rhombus-icon-toggle__button"
      [attr.aria-pressed]="pressed()"
      [attr.aria-label]="ariaLabel()"
      (click)="pressed.set(!pressed())"
    >
      <rhombus-icon [name]="glyph()" />
    </button>
  `,
})
export class RhombusIconToggleComponent {
  /** Whether the toggle is on. Two-way: `[(pressed)]`. */
  readonly pressed = model(false);
  /** Glyph name while unpressed (and while pressed, without `pressedIcon`). */
  readonly icon = input.required<string>();
  /** Glyph name while pressed. */
  readonly pressedIcon = input<string | undefined>(undefined);
  /** `'standard'`, `'filled'`, `'tonal'` (default) or `'outlined'`. */
  readonly variant = input<IconToggleVariant>('tonal');
  /** `'md'` (40px, default) or `'lg'` (56px). */
  readonly size = input<IconToggleSize>('md');
  /** Accessible name. It names the action, not the state: aria-pressed says that. */
  readonly ariaLabel = input.required<string>();

  protected readonly glyph = computed(() =>
    this.pressed() ? (this.pressedIcon() ?? this.icon()) : this.icon(),
  );
}
