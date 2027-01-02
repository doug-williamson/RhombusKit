import {
  ChangeDetectionStrategy,
  Component,
  signal,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { RhombusAutocompleteComponent } from '../autocomplete/rhombus-autocomplete.component';
import { RhombusDatePickerComponent } from '../date-picker/rhombus-date-picker.component';
import { RhombusDateRangePickerComponent } from '../date-range-picker/rhombus-date-range-picker.component';
import { RhombusInputComponent } from '../input/rhombus-input.component';
import { RhombusNumberInputComponent } from '../number-input/rhombus-number-input.component';
import { RhombusSelectComponent } from '../select/rhombus-select.component';
import { RhombusTagInputComponent } from '../tag-input/rhombus-tag-input.component';
import { RhombusTextareaComponent } from '../textarea/rhombus-textarea.component';

/** An app's own field, with the kit's inside it. It hands its `unit` slot on. */
@Component({
  selector: 'app-field',
  standalone: true,
  imports: [RhombusInputComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<rhombus-input label="Price">
    <ng-content select="[unit]" ngProjectAs="[matTextPrefix]" />
  </rhombus-input>`,
})
class AppFieldComponent {}

@Component({
  standalone: true,
  imports: [
    AppFieldComponent,
    RhombusAutocompleteComponent,
    RhombusDatePickerComponent,
    RhombusDateRangePickerComponent,
    RhombusInputComponent,
    RhombusNumberInputComponent,
    RhombusSelectComponent,
    RhombusTagInputComponent,
    RhombusTextareaComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
class HostComponent {
  readonly label = signal('');
  readonly shown = signal(false);
}

function render(template: string): {
  fixture: ComponentFixture<HostComponent>;
  host: HostComponent;
  el: HTMLElement;
} {
  TestBed.configureTestingModule({
    providers: [provideNoopAnimations()],
  }).overrideComponent(HostComponent, { set: { template } });
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  return {
    fixture,
    host: fixture.componentInstance,
    el: fixture.nativeElement as HTMLElement,
  };
}

describe('the label of a field', () => {
  // Material hides the placeholder and cuts the outline for a label, an empty one too.
  it.each([
    'autocomplete',
    'date-picker',
    'date-range-picker',
    'input',
    'number-input',
    'select',
    'tag-input',
    'textarea',
  ])('is left out of rhombus-%s until it has a text', (name) => {
    const { fixture, host, el } = render(
      `<rhombus-${name} [label]="label()" />`
    );
    expect(el.querySelector('mat-form-field')).not.toBeNull();
    expect(el.querySelector('mat-label')).toBeNull();

    host.label.set('Name');
    fixture.detectChanges();
    expect(el.querySelector('label mat-label')?.textContent).toBe('Name');

    host.label.set('');
    fixture.detectChanges();
    expect(el.querySelector('mat-label')).toBeNull();
  });
});

describe('the slots of a field', () => {
  /** What Material has laid out, by slot. It makes room for a slot only when it knows of one. */
  const slots = (el: HTMLElement) =>
    Object.fromEntries(
      ['icon-prefix', 'text-prefix', 'text-suffix', 'icon-suffix'].flatMap(
        (slot) => {
          const room = el.querySelector(`.mat-mdc-form-field-${slot}`);
          return room ? [[slot, room.textContent?.trim()]] : [];
        }
      )
    );

  const ALL = [
    ['matPrefix', 'icon-prefix'],
    ['matIconPrefix', 'icon-prefix'],
    ['matTextPrefix', 'text-prefix'],
    ['matTextSuffix', 'text-suffix'],
    ['matSuffix', 'icon-suffix'],
    ['matIconSuffix', 'icon-suffix'],
  ];
  const CASES = [
    ...ALL.map(([attribute, slot]) => ['input', attribute, slot]),
    ...ALL.map(([attribute, slot]) => ['autocomplete', attribute, slot]),
    ['number-input', 'matIconPrefix', 'icon-prefix'],
    ['number-input', 'matTextPrefix', 'text-prefix'],
  ];

  it.each(CASES)('rhombus-%s puts [%s] in its %s', (name, attribute, slot) => {
    const { el } = render(
      `<rhombus-${name}><b ${attribute}>mine</b></rhombus-${name}>`
    );
    expect(slots(el)[slot]).toBe('mine');
  });

  it.each(['input', 'autocomplete'])('rhombus-%s makes no room for an empty one', (name) => {
    const { el } = render(`<rhombus-${name} />`);
    expect(slots(el)).toEqual({});
  });

  it('fills and empties with what the app shows, in one pass', () => {
    const { fixture, host, el } = render(`
      <rhombus-input>
        @if (shown()) { <b matIconPrefix>before</b> }
        @if (!shown()) { <b matTextSuffix>after</b> }
      </rhombus-input>
    `);
    expect(slots(el)).toEqual({ 'text-suffix': 'after' });

    // detectChanges() also checks that a second pass would change nothing.
    host.shown.set(true);
    fixture.detectChanges();
    expect(slots(el)).toEqual({ 'icon-prefix': 'before' });

    host.shown.set(false);
    fixture.detectChanges();
    expect(slots(el)).toEqual({ 'text-suffix': 'after' });
  });

  it('takes text with no element of its own', () => {
    const { el } = render(
      `<rhombus-input><ng-container matTextPrefix>$</ng-container></rhombus-input>`
    );
    expect(slots(el)).toEqual({ 'text-prefix': '$' });
  });

  it("takes what an app's own field hands on, and makes no room when it has none", () => {
    expect(slots(render(`<app-field><b unit>$</b></app-field>`).el)).toEqual({
      'text-prefix': '$',
    });
    TestBed.resetTestingModule();
    expect(slots(render(`<app-field />`).el)).toEqual({});
  });

  describe('and its label', () => {
    /** Whether the label of an empty field stands above the text, not in its place. */
    const isUp = (el: HTMLElement) =>
      el.querySelector('label')?.matches('.mdc-floating-label--float-above');

    it.each(['input', 'autocomplete', 'number-input'])(
      'stays up in rhombus-%s beside a unit, and only then',
      (name) => {
        const { fixture, host, el } = render(
          `<rhombus-${name} label="Price">@if (shown()) { <b matTextPrefix>$</b> }<b matIconPrefix>i</b></rhombus-${name}>`
        );
        expect(isUp(el)).toBe(false);
        host.shown.set(true);
        fixture.detectChanges();
        expect(isUp(el)).toBe(true);
        host.shown.set(false);
        fixture.detectChanges();
        expect(isUp(el)).toBe(false);
      }
    );

    it("does what the app's defaults say without one", () => {
      TestBed.configureTestingModule({
        providers: [
          {
            provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
            useValue: { floatLabel: 'always' },
          },
        ],
      });
      expect(isUp(render(`<rhombus-input label="Price" />`).el)).toBe(true);
    });
  });

  it('keeps several in the order the app gave them', () => {
    const { el } = render(
      `<rhombus-input><b matSuffix>1</b><b matIconSuffix>2</b><b matSuffix>3</b></rhombus-input>`
    );
    expect(slots(el)).toEqual({ 'icon-suffix': '123' });
  });
});
