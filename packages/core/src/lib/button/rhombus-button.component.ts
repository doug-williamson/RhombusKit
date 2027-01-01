import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { Params, RouterLink } from '@angular/router';
import { RhombusIconComponent } from '../icon/rhombus-icon.component';

/**
 * Visual variant — picks the colour role applied to the button. Every variant
 * binds its fill through `--mat-sys-primary` and its outlined/text label
 * through Material's per-appearance label tokens, so all twenty variant ×
 * appearance pairings render an AA label (≥ 4.5:1 on `--surface-0`) in both
 * themes.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

/** Padding scale. */
export type ButtonSize = 'sm' | 'md' | 'lg';

/**
 * Material 21 button appearance, passed straight to `matButton`. `tonal` is a
 * quiet container fill (Material's secondary-container role; the variant picks
 * the pair) and `elevated` is a raised surface with Material's elevation
 * shadow. Every variant × appearance pairing renders an AA label.
 */
export type ButtonAppearance = 'filled' | 'outlined' | 'text' | 'tonal' | 'elevated';

@Component({
  selector: 'rhombus-button',
  standalone: true,
  imports: [NgTemplateOutlet, MatButtonModule, RhombusIconComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  styleUrl: './rhombus-button.component.scss',
  // Renders an inner element matching MatButton (so the styling/tokens are
  // identical), swapping <button> for <a> when a link target is set. The icon +
  // projected-label body lives in one #content template stamped into the active
  // branch, so there is exactly one <ng-content/>. MatButton owns the disabled
  // semantics on the anchor (aria-disabled + tab removal, since <a> has no native
  // :disabled); we also drop the href/routerLink so it isn't activatable.
  template: `
    @if (routerLink() != null) {
      <a
        [matButton]="appearance()"
        [class]="hostClasses()"
        [disabled]="disabled()"
        [routerLink]="disabled() ? null : routerLink()"
        [queryParams]="queryParams()"
        [fragment]="fragment() ?? undefined"
        [attr.target]="disabled() ? null : target()"
        [attr.rel]="computedRel()"
        [attr.aria-label]="ariaLabel()"
      >
        <ng-container [ngTemplateOutlet]="content" />
      </a>
    } @else if (href() != null) {
      <a
        [matButton]="appearance()"
        [class]="hostClasses()"
        [disabled]="disabled()"
        [attr.href]="disabled() ? null : href()"
        [attr.target]="disabled() ? null : target()"
        [attr.rel]="computedRel()"
        [attr.aria-label]="ariaLabel()"
      >
        <ng-container [ngTemplateOutlet]="content" />
      </a>
    } @else {
      <button
        [matButton]="appearance()"
        [disabled]="disabled()"
        [class]="hostClasses()"
        [attr.aria-label]="ariaLabel()"
      >
        <ng-container [ngTemplateOutlet]="content" />
      </button>
    }

    <!-- Icon-only mode renders a single leadingIcon and suppresses both the
         projected label area's gap and the trailingIcon (see SCSS) — pair it
         with ariaLabel for an accessible name. -->
    <ng-template #content>
      @if (leadingIcon(); as name) {
        <rhombus-icon class="rhombus-button__icon" [name]="name" />
      }
      <ng-content />
      @if (!iconButton() && trailingIcon(); as name) {
        <rhombus-icon class="rhombus-button__icon" [name]="name" />
      }
    </ng-template>
  `,
})
export class RhombusButtonComponent {
  /** Colour role: `primary` (default) | `secondary` | `ghost` | `danger`. */
  readonly variant = input<ButtonVariant>('primary');
  /** Padding scale: `sm` | `md` (default) | `lg`. */
  readonly size = input<ButtonSize>('md');
  /** MatButton appearance: `filled` (default) | `outlined` | `text` | `tonal` | `elevated`. */
  readonly appearance = input<ButtonAppearance>('filled');
  /** Disables the button when `true`. Defaults to `false`. */
  readonly disabled = input<boolean>(false);
  /** Name of the icon before the label, as `<rhombus-icon>` takes it; `null` (default) for none. */
  readonly leadingIcon = input<string | null>(null);
  /** Name of the icon after the label, as `<rhombus-icon>` takes it; `null` (default) for none. */
  readonly trailingIcon = input<string | null>(null);

  /**
   * Renders a compact, square icon button (equal padding; ~sm 32 / md 40 / lg
   * 48px) instead of a text button — for edit / delete / back / close actions in
   * tables, toolbars, and cards. Pair it with a single `leadingIcon` and
   * `ariaLabel` (the `trailingIcon` is suppressed in this mode). Defaults to
   * `false`. Mirrors `RhombusMenuComponent`'s `iconButton` preset. Accepts the
   * bare attribute form (`<rhombus-button iconButton …>`) via `booleanAttribute`.
   */
  readonly iconButton = input(false, { transform: booleanAttribute });
  /**
   * Accessible name forwarded to the inner `<button>` / `<a>` as `aria-label`.
   * Required for icon-only buttons (no visible text); harmless on text buttons.
   * `null` (default) leaves the attribute off.
   */
  readonly ariaLabel = input<string | null>(null);

  /**
   * Router destination. When set, the button renders as a real `<a>` (with
   * `routerLink`) carrying identical styling — for nav CTAs, "back to home", etc.
   * Takes precedence over `href`. `null` (default) renders a `<button>`.
   */
  readonly routerLink = input<string | unknown[] | null>(null);
  /**
   * Router query params merged into the `routerLink` target, mirroring Angular's
   * `RouterLink.queryParams` — e.g. `{ tab: 'billing' }` → `/settings?tab=billing`.
   * Applies only to the `routerLink` anchor (ignored for `href`). `null` (default)
   * adds none, preserving the real anchor semantics (middle-click / open-in-new-tab).
   */
  readonly queryParams = input<Params | null>(null);
  /**
   * Router fragment appended to the `routerLink` target, mirroring Angular's
   * `RouterLink.fragment` — e.g. `'billing'` → `/settings#billing`. Applies only to
   * the `routerLink` anchor (ignored for `href`). `null` (default) adds none.
   */
  readonly fragment = input<string | null>(null);
  /**
   * Plain anchor destination. When set (and `routerLink` is not), the button
   * renders as `<a href>`. `null` (default) renders a `<button>`.
   */
  readonly href = input<string | null>(null);
  /** Anchor `target` (e.g. `_blank`), forwarded to the rendered `<a>`. */
  readonly target = input<string | null>(null);
  /**
   * Anchor `rel`. When omitted and `target="_blank"`, defaults to
   * `noopener noreferrer` to harden the external link.
   */
  readonly rel = input<string | null>(null);

  /** True when a link target is set, so the button renders as an anchor. */
  protected readonly isLink = computed(
    () => this.routerLink() != null || this.href() != null
  );

  /** The `rel` actually applied: the explicit value, or a safe `_blank` default. */
  protected readonly computedRel = computed(() => {
    const explicit = this.rel();
    if (explicit) return explicit;
    return this.target() === '_blank' ? 'noopener noreferrer' : null;
  });

  protected readonly hostClasses = computed(() =>
    [
      'rhombus-button',
      `rhombus-button--${this.variant()}`,
      `rhombus-button--${this.size()}`,
      `rhombus-button--${this.appearance()}`,
      this.iconButton() ? 'rhombus-button--icon-button' : '',
    ]
      .filter(Boolean)
      .join(' ')
  );
}
