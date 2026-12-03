import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';
import { axe } from '../../../../src/testing/axe';
import { RhombusSearchBarComponent } from './rhombus-search-bar.component';

@Component({
  imports: [RhombusSearchBarComponent],
  template: `
    <rhombus-search-bar
      [control]="control"
      [placeholder]="placeholder()"
      [ariaLabel]="ariaLabel()"
      (submitted)="submitted.push($event)"
    >
      <button slot="trailing" type="button" aria-label="Account">A</button>
    </rhombus-search-bar>
  `,
})
class HostComponent {
  readonly control = new FormControl('', { nonNullable: true });
  readonly placeholder = signal('Search exercises');
  readonly ariaLabel = signal<string | undefined>(undefined);
  readonly submitted: string[] = [];
}

describe('RhombusSearchBarComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let bar: HTMLElement;

  const input = (): HTMLInputElement => bar.querySelector('input') as HTMLInputElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    bar = fixture.nativeElement.querySelector('rhombus-search-bar');
  });

  it('is a search landmark holding a search-type input', () => {
    expect(bar.classList).toContain('rhombus-search-bar');
    expect(bar.getAttribute('role')).toBe('search');
    expect(input().type).toBe('search');
    expect(input().getAttribute('enterkeyhint')).toBe('search');
  });

  it('leads with the kit search glyph, as SVG and hidden from AT', () => {
    const icon = bar.querySelector('.rhombus-search-bar__icon');
    expect(icon?.tagName.toLowerCase()).toBe('rhombus-icon');
    expect(icon?.querySelector('svg')).not.toBeNull();
    expect(icon?.textContent?.trim()).toBe('');
  });

  it('focuses the input on a click anywhere on the pill but the trailing slot', () => {
    (bar.querySelector('.rhombus-search-bar__icon') as HTMLElement).click();
    expect(document.activeElement).toBe(input());

    input().blur();
    bar.click();
    expect(document.activeElement).toBe(input());

    input().blur();
    const account = bar.querySelector('button[aria-label="Account"]') as HTMLButtonElement;
    account.focus();
    account.click();
    expect(document.activeElement).toBe(account);
  });

  it('binds the input to the FormControl both ways', () => {
    input().value = 'squat';
    input().dispatchEvent(new Event('input'));
    expect(host.control.value).toBe('squat');

    host.control.setValue('deadlift');
    fixture.detectChanges();
    expect(input().value).toBe('deadlift');
  });

  it('shows the placeholder and is named by it unless ariaLabel is given', () => {
    expect(input().placeholder).toBe('Search exercises');
    expect(input().getAttribute('aria-label')).toBe('Search exercises');

    host.ariaLabel.set('Search the exercise library');
    fixture.detectChanges();
    expect(input().getAttribute('aria-label')).toBe('Search the exercise library');
  });

  it('emits submitted with the value on Enter, and on no other key', () => {
    host.control.setValue('bench');
    fixture.detectChanges();
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    expect(host.submitted).toEqual([]);
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(host.submitted).toEqual(['bench']);
  });

  it('projects trailing content after the input', () => {
    const trailing = bar.querySelector('.rhombus-search-bar__trailing [aria-label="Account"]');
    expect(trailing).not.toBeNull();
  });

  it('has no accessibility violations', async () => {
    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
  });
});
