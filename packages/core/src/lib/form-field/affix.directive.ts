import {
  DestroyRef,
  Directive,
  EmbeddedViewRef,
  TemplateRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FloatLabelType } from '@angular/material/form-field';

/** A comment. An `@if` leaves one behind while it shows nothing. */
const COMMENT_NODE = 8;

/**
 * A prefix or suffix slot of a field, and whether the app has put anything in it. Private to
 * the kit.
 *
 *   <ng-template rhombusAffix #prefix="rhombusAffix"><ng-content select="[matPrefix]" /></ng-template>
 *   @if (prefix.filled()) {
 *     <div matPrefix><ng-container [ngTemplateOutlet]="prefix.template" /></div>
 *   }
 *
 * Material lays out a prefix only where it finds its own directive, and it looks no further
 * than the kit's template: what an app projects is out of its sight. Hence the element around
 * it, and since an empty one would take up room, hence the check.
 */
@Directive({
  selector: 'ng-template[rhombusAffix]',
  exportAs: 'rhombusAffix',
  standalone: true,
})
export class RhombusAffixDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  readonly filled = signal(false);
  /**
   * For the field, from its text prefix. A label at rest would stand right beside a unit
   * ("$Price"), so with one it stays up. Without, it does what the app's defaults say.
   */
  readonly floatLabel = computed(
    () => (this.filled() ? 'always' : undefined) as FloatLabelType
  );
  /** Never shown. It only tells what would be. */
  private view?: EmbeddedViewRef<unknown>;

  constructor() {
    // No container holds it, so nothing else would.
    inject(DestroyRef).onDestroy(() => this.view?.destroy());
  }

  /** Call it from the field's `ngAfterContentChecked`: an app can fill or empty a slot at any time. */
  check(): void {
    this.view ??= this.template.createEmbeddedView(null);
    this.filled.set(this.view.rootNodes.some((node: Node) => node.nodeType !== COMMENT_NODE));
  }
}
