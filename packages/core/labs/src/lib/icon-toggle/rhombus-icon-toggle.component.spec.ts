import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RhombusIconComponent } from '@rhombuskit/core';
import { axe } from '../../../../src/testing/axe';
import {
  IconToggleSize,
  IconToggleVariant,
  RhombusIconToggleComponent,
} from './rhombus-icon-toggle.component';

@Component({
  imports: [RhombusIconToggleComponent],
  template: `
    <rhombus-icon-toggle
      icon="edit"
      [pressedIcon]="pressedIcon()"
      [variant]="variant()"
      [size]="size()"
      ariaLabel="Edit mode"
      [(pressed)]="pressed"
    />
  `,
})
class HostComponent {
  readonly pressed = signal(false);
  readonly pressedIcon = signal<string | undefined>('check');
  readonly variant = signal<IconToggleVariant>('tonal');
  readonly size = signal<IconToggleSize>('md');
}

describe('RhombusIconToggleComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let toggle: HTMLElement;

  const button = (): HTMLButtonElement => toggle.querySelector('button') as HTMLButtonElement;
  const iconName = (): string =>
    fixture.debugElement.query(By.directive(RhombusIconComponent)).componentInstance.name();

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    toggle = fixture.nativeElement.querySelector('rhombus-icon-toggle');
  });

  it('is an unpressed, tonal, md toggle button named by ariaLabel', () => {
    expect(toggle.classList).toContain('rhombus-icon-toggle');
    expect(toggle.getAttribute('data-variant')).toBe('tonal');
    expect(toggle.getAttribute('data-size')).toBe('md');
    expect(toggle.hasAttribute('data-pressed')).toBe(false);
    expect(button().getAttribute('type')).toBe('button');
    expect(button().getAttribute('aria-pressed')).toBe('false');
    expect(button().getAttribute('aria-label')).toBe('Edit mode');
    expect(iconName()).toBe('edit');
  });

  it('toggles on click, two-way, and reflects it to aria-pressed', () => {
    button().click();
    fixture.detectChanges();
    expect(host.pressed()).toBe(true);
    expect(button().getAttribute('aria-pressed')).toBe('true');
    expect(toggle.hasAttribute('data-pressed')).toBe(true);

    button().click();
    fixture.detectChanges();
    expect(host.pressed()).toBe(false);
    expect(button().getAttribute('aria-pressed')).toBe('false');
  });

  it('follows pressed set from outside', () => {
    host.pressed.set(true);
    fixture.detectChanges();
    expect(button().getAttribute('aria-pressed')).toBe('true');
  });

  it('swaps to pressedIcon while pressed, keeping one accessible name', () => {
    host.pressed.set(true);
    fixture.detectChanges();
    expect(iconName()).toBe('check');
    expect(button().getAttribute('aria-label')).toBe('Edit mode');

    host.pressedIcon.set(undefined);
    fixture.detectChanges();
    expect(iconName()).toBe('edit');
  });

  it('reflects every variant, and the size', () => {
    const variants: IconToggleVariant[] = ['standard', 'filled', 'tonal', 'outlined'];
    for (const variant of variants) {
      host.variant.set(variant);
      fixture.detectChanges();
      expect(toggle.getAttribute('data-variant')).toBe(variant);
    }
    host.size.set('lg');
    fixture.detectChanges();
    expect(toggle.getAttribute('data-size')).toBe('lg');
  });

  it('has no accessibility violations, pressed or not', async () => {
    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
    host.pressed.set(true);
    fixture.detectChanges();
    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
  });
});
