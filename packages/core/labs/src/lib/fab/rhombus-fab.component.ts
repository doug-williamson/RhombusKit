import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Signal,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  signal,
} from '@angular/core';
import { MatFabButton, MatMiniFabButton } from '@angular/material/button';
import { RhombusIconComponent } from '@rhombuskit/core';
import { findScrollContainer } from '../scroll-container';

/** FAB size: 40px `small`, 56px `default`, 96px `large`. */
export type FabSize = 'small' | 'default' | 'large';

/** FAB colour: the M3 container role the FAB fills with. */
export type FabColor = 'primary' | 'secondary' | 'tertiary' | 'surface';

/** Scroll movement (px) that counts as a direction change, so jitter never toggles the FAB. */
const SCROLL_DELTA = 8;

/**
 * `<rhombus-fab>` — an M3 floating action button (labs: unstable, no semver).
 *
 * Fixed to the bottom-end corner of the viewport. Inside `<rhombus-app-shell>`
 * with a bottom nav it sits above the nav: the shell sets
 * `--rhombus-fab-offset-bottom` to the nav's height. Without one it clears the
 * bottom safe-area inset.
 *
 * With a `label` it is an extended FAB (icon + label). `collapseOnScroll`
 * collapses it to the icon while the page scrolls down and re-extends it on the
 * way back up; the label stays in the accessibility tree, so the name holds.
 * An icon alone has no accessible name: give it a `label` or an `ariaLabel`
 * (dev mode logs an error otherwise). A `small` FAB never shows its label and
 * uses it as its name.
 *
 * ```html
 * <rhombus-fab icon="add" label="New workout" collapseOnScroll (click)="create()" />
 * ```
 */
@Component({
  selector: 'rhombus-fab',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [MatFabButton, MatMiniFabButton, RhombusIconComponent],
  styleUrl: './rhombus-fab.component.scss',
  host: {
    class: 'rhombus-fab',
    '[attr.data-size]': 'size()',
    '[attr.data-color]': 'color()',
    '[attr.data-collapsed]': "collapsed() ? '' : null",
  },
  template: `
    @if (size() === 'small') {
      <button mat-mini-fab type="button" class="rhombus-fab__button" [attr.aria-label]="name()">
        <rhombus-icon [name]="icon()" />
      </button>
    } @else {
      <button
        mat-fab
        type="button"
        class="rhombus-fab__button"
        [class.rhombus-fab__button--extended]="extended()"
        [extended]="extended()"
        [attr.aria-label]="name()"
      >
        <rhombus-icon [name]="icon()" [size]="size() === 'large' ? 36 : 'md'" />
        @if (label()) {
          <span class="rhombus-fab__label">{{ label() }}</span>
        }
      </button>
    }
  `,
})
export class RhombusFabComponent {
  /** Glyph name, resolved through the icon registry. */
  readonly icon = input.required<string>();
  /** Visible label: makes the FAB extended (except at `small`). */
  readonly label = input<string | undefined>(undefined);
  /** Accessible name; required when there is no `label`. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** `'small'`, `'default'` (default) or `'large'`. */
  readonly size = input<FabSize>('default');
  /** Container role: `'primary'` (default), `'secondary'`, `'tertiary'` or `'surface'`. */
  readonly color = input<FabColor>('primary');
  /** Collapse an extended FAB to its icon while the page scrolls down. */
  readonly collapseOnScroll = input(false, { transform: booleanAttribute });

  private readonly _collapsed = signal(false);
  /** True while `collapseOnScroll` holds an extended FAB at its icon. */
  readonly collapsed: Signal<boolean> = this._collapsed.asReadonly();

  protected readonly extended = computed(
    () => !!this.label() && this.size() !== 'small' && !this.collapsed(),
  );

  /** aria-label: the given one, else a small FAB's (never shown) label. */
  protected readonly name = computed(
    () => this.ariaLabel() ?? (this.size() === 'small' ? this.label() : undefined) ?? null,
  );

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly browser = signal(false);

  constructor() {
    afterNextRender(() => this.browser.set(true));

    effect(() => {
      if (isDevMode() && !this.label() && !this.ariaLabel()) {
        console.error(
          '[rhombus-fab] needs a `label` or an `ariaLabel`: an icon alone has no accessible name.',
        );
      }
    });

    // Direction needs scroll deltas, so this is a passive, rAF-throttled scroll
    // listener on the FAB's scroll container (the viewport when nothing below
    // <body> scrolls).
    effect((onCleanup) => {
      if (!this.collapseOnScroll() || !this.browser()) {
        this._collapsed.set(false);
        return;
      }
      const container = findScrollContainer(this.host.nativeElement);
      const read = (): number => (container ? container.scrollTop : window.scrollY);
      const target: HTMLElement | Window = container ?? window;
      let last = read();
      let frame = 0;
      let pending = false;
      const onScroll = (): void => {
        if (pending) return;
        pending = true;
        frame = requestAnimationFrame(() => {
          pending = false;
          const top = read();
          if (top <= 0) {
            this._collapsed.set(false);
          } else if (Math.abs(top - last) >= SCROLL_DELTA) {
            this._collapsed.set(top > last);
          } else {
            return; // too small to count: keep measuring from `last`
          }
          last = top;
        });
      };
      target.addEventListener('scroll', onScroll, { passive: true });
      onCleanup(() => {
        target.removeEventListener('scroll', onScroll);
        if (pending) cancelAnimationFrame(frame);
      });
    });
  }
}
