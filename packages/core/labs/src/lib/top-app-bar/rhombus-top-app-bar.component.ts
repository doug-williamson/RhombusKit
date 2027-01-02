import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Signal,
  ViewEncapsulation,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { MatToolbar } from '@angular/material/toolbar';
import { findScrollContainer } from '../scroll-container';

/**
 * Top app bar layout. `small` and `center` are one 64px row (title start-aligned
 * or centred); `medium` and `large` add an expanded headline below the row
 * (112px / 152px in all) that scrolls away under it.
 */
export type TopAppBarVariant = 'small' | 'center' | 'medium' | 'large';

/**
 * What scrolls under the bar: an element, `'window'` for the viewport, or
 * `undefined` for the bar's nearest scrolling ancestor (else the viewport).
 */
export type TopAppBarScrollTarget = HTMLElement | 'window' | undefined;

/**
 * `<rhombus-top-app-bar>` — an M3 top app bar (labs: unstable, no semver).
 *
 * Place it first in the scrolling content. The row is `position: sticky`, so it
 * stays pinned while the page scrolls; the host is `display: contents`, so the
 * row sticks for the whole scroll container, not just the bar's own box. Under
 * `medium` / `large` the expanded headline scrolls away under the row, and the
 * row's own copy of the title fades in once it has (that copy is `aria-hidden`:
 * the title is announced once).
 *
 * `scrolled` turns true once content is under the row; the row then takes
 * `--surface-container`. It is driven by one `IntersectionObserver` on a
 * sentinel after the bar, not by scroll listeners.
 *
 * ```html
 * <rhombus-top-app-bar variant="medium" title="Workouts">
 *   <rhombus-button slot="leading" iconButton variant="ghost" leadingIcon="arrow_back" ariaLabel="Back" />
 *   <rhombus-button slot="actions" iconButton variant="ghost" leadingIcon="search" ariaLabel="Search" />
 *   <span slot="supporting">Week 3 · Day 2</span>
 * </rhombus-top-app-bar>
 * ```
 */
@Component({
  selector: 'rhombus-top-app-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [MatToolbar, NgTemplateOutlet],
  styleUrl: './rhombus-top-app-bar.component.scss',
  host: {
    class: 'rhombus-top-app-bar',
    '[attr.data-variant]': 'variant()',
    '[attr.data-scrolled]': "scrolled() ? '' : null",
    // `title` is an input here, not a tooltip over the whole bar.
    '[attr.title]': 'null',
  },
  template: `
    <ng-template #headline>
      <span class="rhombus-top-app-bar__title">{{ title() }}</span>
      <ng-content select="[slot=supporting]" />
    </ng-template>

    <mat-toolbar class="rhombus-top-app-bar__row" #row>
      <div class="rhombus-top-app-bar__leading">
        <ng-content select="[slot=leading]" />
      </div>
      @if (expandable()) {
        <span class="rhombus-top-app-bar__compact-title" aria-hidden="true">{{ title() }}</span>
      } @else {
        <div class="rhombus-top-app-bar__headline">
          <ng-container [ngTemplateOutlet]="headline" />
        </div>
      }
      <div class="rhombus-top-app-bar__actions">
        <ng-content select="[slot=actions]" />
      </div>
    </mat-toolbar>
    @if (expandable()) {
      <div class="rhombus-top-app-bar__expanded">
        <div class="rhombus-top-app-bar__headline">
          <ng-container [ngTemplateOutlet]="headline" />
        </div>
      </div>
    }
    <div class="rhombus-top-app-bar__sentinel" #sentinel></div>
  `,
})
export class RhombusTopAppBarComponent {
  /** Layout: `'small'` (default), `'center'`, `'medium'` or `'large'`. */
  readonly variant = input<TopAppBarVariant>('small');
  /** The bar's title. */
  readonly title = input<string>('');
  /** What scrolls under the bar. Defaults to the nearest scrolling ancestor. */
  readonly scrollTarget = input<TopAppBarScrollTarget>(undefined);

  private readonly _scrolled = signal(false);
  /** True once content has scrolled under the pinned row. */
  readonly scrolled: Signal<boolean> = this._scrolled.asReadonly();

  protected readonly expandable = computed(
    () => this.variant() === 'medium' || this.variant() === 'large',
  );

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly row = viewChild.required('row', { read: ElementRef });
  private readonly sentinel = viewChild.required<ElementRef<HTMLElement>>('sentinel');

  /** The pinned row's height in whole px; null until measured in the browser. */
  private readonly rowHeight = signal<number | null>(null);

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const row = this.row().nativeElement as HTMLElement;
      const measure = () => this.rowHeight.set(Math.floor(row.getBoundingClientRect().height));
      measure();
      // The row grows with env(safe-area-inset-top), which changes on rotation.
      if (typeof ResizeObserver !== 'undefined') {
        const resize = new ResizeObserver(measure);
        resize.observe(row);
        destroyRef.onDestroy(() => resize.disconnect());
      }
    });

    effect((onCleanup) => {
      const height = this.rowHeight();
      const target = this.scrollTarget();
      if (height === null || typeof IntersectionObserver === 'undefined') return;
      const root =
        target === 'window' ? null : (target ?? findScrollContainer(this.host.nativeElement));
      // The sentinel follows the bar; with the root's top edge moved down by the
      // pinned row, it stops intersecting as soon as anything slides under the row.
      const observer = new IntersectionObserver(
        ([entry]) => this._scrolled.set(!entry.isIntersecting),
        { root, rootMargin: `-${height}px 0px 0px 0px` },
      );
      observer.observe(this.sentinel().nativeElement);
      onCleanup(() => observer.disconnect());
    });
  }
}
