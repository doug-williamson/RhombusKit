import { NgTemplateOutlet } from '@angular/common';
import {
  AfterContentChecked,
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  input,
  viewChildren,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { RhombusAffixDirective } from '../form-field/affix.directive';
import {
  FormFieldAppearance,
  FormFieldSize,
} from '../form-field/form-field.types';

/**
 * HTML input types we surface. `password` triggers no special behaviour
 * here — the show/hide affordance is the consumer's responsibility
 * (typically a matIconSuffix toggle button, projected).
 */
export type InputType =
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'search'
  | 'tel'
  | 'url'
  | 'date'
  | 'time';

/**
 * `<rhombus-input>` — wrapper over `<mat-form-field>` + `<input matInput>`.
 *
 * The component OWNS the native input (Material's MatFormField finds its
 * control via a content query that does not pierce ng-content, so the
 * control cannot be projected). For reactive forms, pass a FormControl
 * via the `control` input — no ControlValueAccessor is implemented.
 *
 *   <rhombus-input label="Email" [control]="emailCtrl" />
 *
 * Projected slots:
 *   <rhombus-icon matIconPrefix name="search" />   an icon or a button before the text
 *   <rhombus-button matIconSuffix iconButton …>    one after it
 *   <span matTextPrefix>$</span>                   a unit before it, or matTextSuffix after
 *   <span rhombusError>…</span>                    error subscript text
 */
@Component({
  selector: 'rhombus-input',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    RhombusAffixDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `
    <ng-template rhombusAffix #iconPrefix="rhombusAffix"><ng-content select="[matPrefix], [matIconPrefix]" /></ng-template>
    <ng-template rhombusAffix #textPrefix="rhombusAffix"><ng-content select="[matTextPrefix]" /></ng-template>
    <ng-template rhombusAffix #textSuffix="rhombusAffix"><ng-content select="[matTextSuffix]" /></ng-template>
    <ng-template rhombusAffix #iconSuffix="rhombusAffix"><ng-content select="[matSuffix], [matIconSuffix]" /></ng-template>

    <mat-form-field
      [appearance]="appearance() === 'outline' ? 'outline' : 'fill'"
      [class]="hostClasses()"
      [subscriptSizing]="subscriptSizing()"
      [floatLabel]="textPrefix.floatLabel()"
    >
      @if (label()) {
        <mat-label>{{ label() }}</mat-label>
      }

      @if (iconPrefix.filled()) {
        <span matIconPrefix class="rhombus-form-field__affix"><ng-container [ngTemplateOutlet]="iconPrefix.template" /></span>
      }
      @if (textPrefix.filled()) {
        <span matTextPrefix><ng-container [ngTemplateOutlet]="textPrefix.template" /></span>
      }

      @if (control(); as ctrl) {
        <input
          matInput
          [formControl]="ctrl"
          [type]="type()"
          [placeholder]="placeholder()"
          [required]="required()"
          [attr.autocomplete]="autocomplete()"
        />
      } @else {
        <input
          matInput
          [type]="type()"
          [placeholder]="placeholder()"
          [disabled]="disabled()"
          [required]="required()"
          [attr.autocomplete]="autocomplete()"
        />
      }

      @if (textSuffix.filled()) {
        <span matTextSuffix><ng-container [ngTemplateOutlet]="textSuffix.template" /></span>
      }
      @if (iconSuffix.filled()) {
        <span matIconSuffix class="rhombus-form-field__affix"><ng-container [ngTemplateOutlet]="iconSuffix.template" /></span>
      }

      @if (hint()) {
        <mat-hint>{{ hint() }}</mat-hint>
      }

      <mat-error>
        <ng-content select="[rhombusError]" />
      </mat-error>
    </mat-form-field>
  `,
})
export class RhombusInputComponent implements AfterContentChecked {
  /** Floating `<mat-label>` text; empty (default) for no label. */
  readonly label = input<string>('');
  /** Native input `type`: `text` (default), `email`, `password`, `number`, `search`, `tel`, `url`, `date`, `time`. */
  readonly type = input<InputType>('text');
  /** Placeholder shown when the field is empty. */
  readonly placeholder = input<string>('');
  /** Form-field appearance, mapped to Material's `outline` (default) or `fill`. */
  readonly appearance = input<FormFieldAppearance>('outline');
  /** Type scale (font size only), applied via host classes; defaults to `md`. Box geometry — heights, padding, gaps — is set app-wide by `provideRhombusDensity()`. */
  readonly size = input<FormFieldSize>('md');
  /** Disables the input in lightweight mode; ignored when `control` is set. Defaults to `false`. */
  readonly disabled = input<boolean>(false);
  /** Marks the input required for validation/ARIA. Defaults to `false`. */
  readonly required = input<boolean>(false);
  /** Subscript hint text shown below the field; `null` (default) hides the hint. */
  readonly hint = input<string | null>(null);
  /** Native `autocomplete` attribute; defaults to `'off'`. */
  readonly autocomplete = input<string>('off');
  /** Whether subscript space is reserved (`fixed`) or collapses (`dynamic`, default). */
  readonly subscriptSizing = input<'fixed' | 'dynamic'>('dynamic');
  /** Reactive-forms `FormControl`; when set, the standalone `disabled` input is ignored. */
  readonly control = input<FormControl | null>(null);

  protected readonly hostClasses = computed(() =>
    [
      'rhombus-form-field',
      `rhombus-form-field--${this.appearance()}`,
      `rhombus-form-field--${this.size()}`,
    ].join(' ')
  );

  private readonly affixes = viewChildren(RhombusAffixDirective);

  ngAfterContentChecked(): void {
    for (const affix of this.affixes()) affix.check();
  }
}
