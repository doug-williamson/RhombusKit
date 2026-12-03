import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { axe } from '../../../../src/testing/axe';
import { FabColor, FabSize, RhombusFabComponent } from './rhombus-fab.component';

@Component({
  imports: [RhombusFabComponent],
  template: `
    <div class="scroller" style="overflow-y: auto">
      <rhombus-fab
        icon="add"
        [label]="label()"
        [ariaLabel]="ariaLabel()"
        [size]="size()"
        [color]="color()"
        [collapseOnScroll]="collapse()"
      />
    </div>
  `,
})
class HostComponent {
  readonly label = signal<string | undefined>('New workout');
  readonly ariaLabel = signal<string | undefined>(undefined);
  readonly size = signal<FabSize>('default');
  readonly color = signal<FabColor>('primary');
  readonly collapse = signal(false);
}

describe('RhombusFabComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let fab: HTMLElement;
  let errors: jest.SpyInstance;

  const button = (): HTMLButtonElement => fab.querySelector('button') as HTMLButtonElement;
  const component = (): RhombusFabComponent =>
    fixture.debugElement.query(By.directive(RhombusFabComponent)).componentInstance;

  async function render(setup: (h: HostComponent) => void = () => undefined): Promise<void> {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    setup(host);
    await settle();
    // Scroll handling attaches after the first render; let it bind.
    await settle();
    fab = fixture.nativeElement.querySelector('rhombus-fab');
  }

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  /** Scroll the container to `top` and let the rAF-throttled handler run. */
  async function scrollTo(top: number): Promise<void> {
    const scroller = fixture.nativeElement.querySelector('.scroller') as HTMLElement;
    Object.defineProperty(scroller, 'scrollTop', { value: top, configurable: true });
    scroller.dispatchEvent(new Event('scroll'));
    await settle();
  }

  beforeEach(() => {
    errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    TestBed.configureTestingModule({ imports: [HostComponent] });
  });

  afterEach(() => jest.restoreAllMocks());

  it('is a default-size, primary, extended FAB when it has a label', async () => {
    await render();
    expect(fab.classList).toContain('rhombus-fab');
    expect(fab.getAttribute('data-size')).toBe('default');
    expect(fab.getAttribute('data-color')).toBe('primary');
    expect(button().getAttribute('type')).toBe('button');
    expect(button().classList).toContain('rhombus-fab__button--extended');
    expect(fab.querySelector('rhombus-icon')).not.toBeNull();
    expect(fab.querySelector('.rhombus-fab__label')?.textContent?.trim()).toBe('New workout');
  });

  it('is a plain (icon-only) FAB named by ariaLabel when it has no label', async () => {
    await render((h) => {
      h.label.set(undefined);
      h.ariaLabel.set('Add');
    });
    expect(button().classList).not.toContain('rhombus-fab__button--extended');
    expect(fab.querySelector('.rhombus-fab__label')).toBeNull();
    expect(button().getAttribute('aria-label')).toBe('Add');
    expect(errors).not.toHaveBeenCalled();
  });

  it('names a small FAB by its label (a small FAB never shows one)', async () => {
    await render((h) => h.size.set('small'));
    expect(fab.getAttribute('data-size')).toBe('small');
    expect(fab.querySelector('.rhombus-fab__label')).toBeNull();
    expect(button().getAttribute('aria-label')).toBe('New workout');
  });

  it('reflects size and color', async () => {
    for (const size of ['small', 'default', 'large'] as const) {
      for (const color of ['primary', 'secondary', 'tertiary', 'surface'] as const) {
        await render((h) => {
          h.size.set(size);
          h.color.set(color);
        });
        expect([fab.getAttribute('data-size'), fab.getAttribute('data-color')]).toEqual([size, color]);
      }
    }
  });

  it('logs a dev-mode error when it has neither a label nor an ariaLabel', async () => {
    await render((h) => h.label.set(undefined));
    expect(errors).toHaveBeenCalledWith(expect.stringContaining('rhombus-fab'));
  });

  it('collapses on scroll down and re-extends on scroll up, keeping its accessible name', async () => {
    await render((h) => h.collapse.set(true));
    expect(component().collapsed()).toBe(false);

    await scrollTo(120);
    expect(component().collapsed()).toBe(true);
    expect(fab.hasAttribute('data-collapsed')).toBe(true);
    expect(button().classList).not.toContain('rhombus-fab__button--extended');
    // The label stays in the accessibility tree while it is visually collapsed.
    expect(fab.querySelector('.rhombus-fab__label')?.textContent?.trim()).toBe('New workout');

    await scrollTo(60);
    expect(component().collapsed()).toBe(false);
    expect(button().classList).toContain('rhombus-fab__button--extended');
  });

  it('ignores movement below the threshold, and is always extended at the top', async () => {
    await render((h) => h.collapse.set(true));
    await scrollTo(4);
    expect(component().collapsed()).toBe(false);
    await scrollTo(200);
    expect(component().collapsed()).toBe(true);
    await scrollTo(0);
    expect(component().collapsed()).toBe(false);
  });

  it('does not react to scrolling unless collapseOnScroll is set', async () => {
    await render();
    await scrollTo(300);
    expect(component().collapsed()).toBe(false);
  });

  it('stops listening once collapseOnScroll is turned off', async () => {
    await render((h) => h.collapse.set(true));
    await scrollTo(300);
    expect(component().collapsed()).toBe(true);
    host.collapse.set(false);
    await settle();
    expect(component().collapsed()).toBe(false);
    await scrollTo(600);
    expect(component().collapsed()).toBe(false);
  });

  it('has no accessibility violations, extended or icon-only', async () => {
    await render();
    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
    await render((h) => {
      h.label.set(undefined);
      h.ariaLabel.set('Add');
    });
    expect(await axe(fixture.nativeElement)).toHaveNoViolations();
  });
});
