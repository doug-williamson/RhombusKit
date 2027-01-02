import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { RhombusButtonComponent } from '../button/rhombus-button.component';
import { RhombusIconComponent } from '../icon/rhombus-icon.component';
import { RhombusSheetRef } from './rhombus-sheet-ref';

let nextId = 0;

/**
 * `<rhombus-sheet>` — the standard chrome for a sheet opened with
 * {@link RhombusSheetService}: an optional heading, a scrollable body, and a
 * footer action row. Drop it as the root of the component you open to get
 * consistent padding, the slide-in surface, and accessible-name wiring.
 *
 * When `title` is set it drives the sheet's `aria-labelledby` (via the ref);
 * otherwise supply a `config.ariaLabel` at open time. A sheet with neither
 * fails loud. The chrome does **not** re-declare `role="dialog"` / `aria-modal`
 * — the CDK dialog container already owns those.
 *
 * Project the body as default content and the buttons via `[rhombusSheetActions]`.
 *
 * ```html
 * <rhombus-sheet title="Filters">
 *   <rhombus-select ... />
 *   <div rhombusSheetActions>
 *     <rhombus-button appearance="text" rhombusSheetClose>Cancel</rhombus-button>
 *     <rhombus-button (click)="apply()">Apply</rhombus-button>
 *   </div>
 * </rhombus-sheet>
 * ```
 */
@Component({
  selector: 'rhombus-sheet',
  standalone: true,
  imports: [RhombusButtonComponent, RhombusIconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './rhombus-sheet.component.scss',
  template: `
    <!-- Decorative drag handle: always rendered, shown on a bottom sheet when
         --rhombus-sheet-handle-display says so (m3). -->
    <div class="rhombus-sheet__handle" aria-hidden="true"></div>
    @if (title() || dismissible()) {
      <header #header class="rhombus-sheet__header">
        @if (title()) {
          <h2 class="rhombus-sheet__title" [id]="titleId">{{ title() }}</h2>
        }
        @if (dismissible()) {
          <!-- Put inside, not set as leadingIcon: a button sizes its own icon to
               its label, and this one is a full 24px. -->
          <rhombus-button
            class="rhombus-sheet__dismiss"
            iconButton
            variant="ghost"
            appearance="text"
            ariaLabel="Close"
            (click)="dismiss()"
          >
            <rhombus-icon name="close" />
          </rhombus-button>
        }
      </header>
    }
    <div class="rhombus-sheet__body"><ng-content /></div>
    <div #footer class="rhombus-sheet__footer">
      <ng-content select="[rhombusSheetActions]" />
    </div>
  `,
})
export class RhombusSheetComponent {
  /** Heading; when set it becomes the sheet's accessible name (`aria-labelledby`). */
  readonly title = input<string>('');
  /** Show the header close icon button. Accepts a bare attribute. Defaults to `true`. */
  readonly dismissible = input(true, { transform: booleanAttribute });

  protected readonly titleId = `rhombus-sheet-title-${nextId++}`;
  private readonly sheetRef = inject(RhombusSheetRef, { optional: true });
  private readonly header = viewChild<ElementRef<HTMLElement>>('header');
  private readonly footer = viewChild<ElementRef<HTMLElement>>('footer');

  constructor() {
    // Wire the title as the accessible name as soon as it is known (during CD,
    // before the ref's deferred name check). No-op outside a sheet overlay.
    effect(() => {
      if (this.title()) {
        this.sheetRef?._setLabelledBy(this.titleId);
      }
    });
    // The body scrolls behind the header and the footer, so the panel needs to know their
    // heights. Measured, because titles and buttons wrap.
    effect((onCleanup) => {
      const [header, footer] = [this.header(), this.footer()].map((bar) => bar?.nativeElement);
      const sheet = this.sheetRef;
      if (!sheet || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() =>
        sheet._setBarHeights(header?.offsetHeight ?? 0, footer?.offsetHeight ?? 0),
      );
      for (const bar of [header, footer]) if (bar) observer.observe(bar);
      onCleanup(() => observer.disconnect());
    });
    // Run the slide-in once the chrome (and its styles) have rendered. Idempotent
    // with the ref's own fallback activation.
    afterNextRender(() => this.sheetRef?._activate());
  }

  protected dismiss(): void {
    this.sheetRef?.close();
  }
}
