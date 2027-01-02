import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { axe } from '../../testing/axe';
import { RhombusSheetComponent } from './rhombus-sheet.component';
import { RhombusSheetActionsDirective } from './rhombus-sheet-actions.directive';
import { RhombusSheetCloseDirective } from './rhombus-sheet-close.directive';
import { RhombusSheetRef } from './rhombus-sheet-ref';

@Component({
  standalone: true,
  imports: [
    RhombusSheetComponent,
    RhombusSheetActionsDirective,
    RhombusSheetCloseDirective,
  ],
  template: `
    <rhombus-sheet [title]="title" [dismissible]="dismissible">
      <p>Body content</p>
      <div rhombusSheetActions>
        <button rhombusSheetClose>Cancel</button>
        <button>Apply</button>
      </div>
    </rhombus-sheet>
  `,
})
class HostComponent {
  title = 'Filters';
  dismissible = true;
}

interface StubRef {
  _setLabelledBy: jest.Mock;
  _activate: jest.Mock;
  _setBarHeights: jest.Mock;
  close: jest.Mock;
}

function setup(configure?: (host: HostComponent) => void): {
  fixture: ComponentFixture<HostComponent>;
  host: HostComponent;
  el: HTMLElement;
  ref: StubRef;
} {
  const ref: StubRef = {
    _setLabelledBy: jest.fn(),
    _activate: jest.fn(),
    _setBarHeights: jest.fn(),
    close: jest.fn(),
  };
  TestBed.configureTestingModule({
    providers: [{ provide: RhombusSheetRef, useValue: ref }],
  });
  const fixture = TestBed.createComponent(HostComponent);
  if (configure) configure(fixture.componentInstance);
  fixture.detectChanges();
  return {
    fixture,
    host: fixture.componentInstance,
    el: fixture.nativeElement as HTMLElement,
    ref,
  };
}

describe('rhombus-sheet (chrome)', () => {
  it('renders the title as an <h2> with a stable id, wired as the label', () => {
    const { el, ref } = setup();
    const h2 = el.querySelector('.rhombus-sheet__title');
    expect(h2?.textContent?.trim()).toBe('Filters');
    const id = h2?.getAttribute('id');
    expect(id).toMatch(/^rhombus-sheet-title-/);
    expect(ref._setLabelledBy).toHaveBeenCalledWith(id);
  });

  it('does not wire a label when there is no title', () => {
    const { ref } = setup((host) => (host.title = ''));
    expect(ref._setLabelledBy).not.toHaveBeenCalled();
  });

  it('shows a dismiss button that closes the sheet', () => {
    const { el, ref } = setup();
    const dismiss = el.querySelector(
      '.rhombus-sheet__dismiss button'
    ) as HTMLButtonElement;
    expect(dismiss).not.toBeNull();
    expect(dismiss.getAttribute('aria-label')).toBe('Close');
    dismiss.click();
    expect(ref.close).toHaveBeenCalled();
  });

  it('renders the dismiss as a ghost icon button with the registered close glyph', () => {
    const { el } = setup();
    const host = el.querySelector('rhombus-button.rhombus-sheet__dismiss') as HTMLElement;
    expect(host).not.toBeNull();
    const button = host.querySelector('button') as HTMLButtonElement;
    expect(button.classList).toContain('rhombus-button--icon-button');
    expect(button.classList).toContain('rhombus-button--ghost');
    // An inline SVG from the registry: no "×" text glyph and no ligature word,
    // so it renders on a host without the Material Icons font.
    expect(host.querySelector('rhombus-icon svg')).not.toBeNull();
    expect(host.textContent?.trim()).toBe('');
  });

  it('hides the dismiss button when dismissible is false', () => {
    const { el } = setup((host) => (host.dismissible = false));
    expect(el.querySelector('.rhombus-sheet__dismiss')).toBeNull();
  });

  it('omits the header entirely with no title and no dismiss', () => {
    const { el } = setup((host) => {
      host.title = '';
      host.dismissible = false;
    });
    expect(el.querySelector('.rhombus-sheet__header')).toBeNull();
  });

  it('projects the body and the actions footer', () => {
    const { el } = setup();
    expect(el.querySelector('.rhombus-sheet__body')?.textContent).toContain(
      'Body content'
    );
    expect(el.querySelector('.rhombus-sheet__footer')?.textContent).toContain(
      'Cancel'
    );
  });

  it('closes the sheet from a [rhombusSheetClose] control', () => {
    const { el, ref } = setup();
    const cancel = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Cancel')
    ) as HTMLButtonElement;
    cancel.click();
    expect(ref.close).toHaveBeenCalled();
  });

  it('has no accessibility violations', async () => {
    const { el } = setup();
    expect(await axe(el)).toHaveNoViolations();
  });

  describe('the height of its header and footer, which the panel keeps clear of', () => {
    /** Of the last observer made: there is a new one when the header comes or goes. */
    let resize: () => void;
    let observed: Element[];
    const disconnect = jest.fn();
    beforeEach(() => {
      observed = [];
      disconnect.mockClear();
      // jsdom has no ResizeObserver, and no layout either.
      Object.assign(window, {
        ResizeObserver: class {
          constructor(callback: () => void) {
            resize = callback;
            observed = [];
          }
          observe = (el: Element) => observed.push(el);
          disconnect = disconnect;
        },
      });
      jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
        return this.matches('.rhombus-sheet__header') ? 80 : 73;
      });
    });
    afterEach(() => {
      jest.restoreAllMocks();
      delete (window as { ResizeObserver?: unknown }).ResizeObserver;
    });

    it('follows both, until the sheet is gone', () => {
      const { el, ref, fixture } = setup();
      expect(observed).toEqual(['header', 'footer'].map((bar) => el.querySelector(`.rhombus-sheet__${bar}`)));
      resize();
      expect(ref._setBarHeights).toHaveBeenLastCalledWith(80, 73);
      disconnect.mockClear();
      fixture.destroy();
      expect(disconnect).toHaveBeenCalledTimes(1);
    });

    it('is 0 for a header that is not there', () => {
      const { ref } = setup((host) => {
        host.title = '';
        host.dismissible = false;
      });
      resize();
      expect(ref._setBarHeights).toHaveBeenLastCalledWith(0, 73);
    });
  });

  it('renders and no-ops when used outside a sheet (no ref)', () => {
    // No RhombusSheetRef provided: the chrome injects it optionally and every
    // ref call short-circuits — it must still render and not throw.
    TestBed.configureTestingModule({});
    const fixture = TestBed.createComponent(NoRefHostComponent);
    expect(() => fixture.detectChanges()).not.toThrow();
    const el = fixture.nativeElement as HTMLElement;
    const dismiss = el.querySelector(
      '.rhombus-sheet__dismiss'
    ) as HTMLButtonElement;
    expect(() => dismiss.click()).not.toThrow();
  });
});

@Component({
  standalone: true,
  imports: [RhombusSheetComponent],
  template: `<rhombus-sheet title="Standalone"><p>Body</p></rhombus-sheet>`,
})
class NoRefHostComponent {}
