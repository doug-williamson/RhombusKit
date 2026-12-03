import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { axe } from '../../../../src/testing/axe';
import {
  RhombusTopAppBarComponent,
  TopAppBarScrollTarget,
  TopAppBarVariant,
} from './rhombus-top-app-bar.component';

/** jsdom has no IntersectionObserver: record each one and let the test drive it. */
class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  readonly observed: Element[] = [];
  disconnected = false;
  constructor(
    private readonly callback: IntersectionObserverCallback,
    readonly options: IntersectionObserverInit = {},
  ) {
    FakeIntersectionObserver.instances.push(this);
  }
  observe(el: Element): void {
    this.observed.push(el);
  }
  unobserve(): void {
    /* not needed by these specs */
  }
  disconnect(): void {
    this.disconnected = true;
  }
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  /** Report the sentinel as (not) intersecting the root. */
  emit(isIntersecting: boolean): void {
    const entry = { isIntersecting, target: this.observed[0] } as IntersectionObserverEntry;
    this.callback([entry], this as unknown as IntersectionObserver);
  }
  static get live(): FakeIntersectionObserver {
    const live = FakeIntersectionObserver.instances.filter((o) => !o.disconnected);
    expect(live.length).toBe(1);
    return live[0];
  }
}

/** jsdom has no ResizeObserver either. */
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  constructor(private readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }
  observe(): void {
    /* not needed by these specs */
  }
  unobserve(): void {
    /* not needed by these specs */
  }
  disconnect(): void {
    /* not needed by these specs */
  }
  fire(): void {
    this.callback([], this as unknown as ResizeObserver);
  }
}

let rowHeight = 64;

@Component({
  imports: [RhombusTopAppBarComponent],
  template: `
    <div class="scroller" style="overflow-y: auto">
      <div class="panel" #panel style="overflow-y: scroll"></div>
      <rhombus-top-app-bar [variant]="variant()" title="Workouts" [scrollTarget]="target()">
        <button slot="leading" type="button" aria-label="Back">B</button>
        <button slot="actions" type="button" aria-label="Search">S</button>
        <span slot="supporting">Week 3</span>
      </rhombus-top-app-bar>
    </div>
  `,
})
class HostComponent {
  readonly variant = signal<TopAppBarVariant>('small');
  readonly target = signal<TopAppBarScrollTarget>(undefined);
}

describe('RhombusTopAppBarComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let bar: HTMLElement;

  const q = (sel: string): HTMLElement | null => bar.querySelector(sel);
  /** Title text nodes a screen reader can reach. */
  const visibleTitles = (): Element[] =>
    Array.from(bar.querySelectorAll('.rhombus-top-app-bar__title, .rhombus-top-app-bar__compact-title')).filter(
      (el) => !el.closest('[aria-hidden="true"]'),
    );

  async function render(variant: TopAppBarVariant = 'small'): Promise<void> {
    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    host.variant.set(variant);
    fixture.detectChanges();
    await fixture.whenStable();
    // The row is measured after the first render; the observer follows on the next pass.
    fixture.detectChanges();
    bar = fixture.nativeElement.querySelector('rhombus-top-app-bar');
  }

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  beforeEach(() => {
    rowHeight = 64;
    FakeIntersectionObserver.instances = [];
    FakeResizeObserver.instances = [];
    Object.assign(window, {
      IntersectionObserver: FakeIntersectionObserver,
      ResizeObserver: FakeResizeObserver,
    });
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const height = this.classList.contains('rhombus-top-app-bar__row') ? rowHeight : 0;
      return { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: height, width: 0, height } as DOMRect;
    });
    TestBed.configureTestingModule({ imports: [HostComponent] });
  });

  afterEach(() => jest.restoreAllMocks());

  it('is a small bar by default, reflected to data-variant', async () => {
    await render();
    expect(bar.classList).toContain('rhombus-top-app-bar');
    expect(bar.getAttribute('data-variant')).toBe('small');
  });

  it('keeps the title input off the host title attribute (no tooltip over the whole bar)', async () => {
    await render();
    expect(bar.hasAttribute('title')).toBe(false);
  });

  it('renders the title once, in the row, for small and center', async () => {
    for (const variant of ['small', 'center'] as const) {
      await render(variant);
      expect(bar.getAttribute('data-variant')).toBe(variant);
      expect(q('.rhombus-top-app-bar__expanded')).toBeNull();
      const titles = visibleTitles();
      expect(titles.map((t) => t.textContent?.trim())).toEqual(['Workouts']);
      expect(titles[0].closest('.rhombus-top-app-bar__row')).not.toBeNull();
    }
  });

  it('renders medium and large titles in the expanded area, the row copy hidden from AT', async () => {
    for (const variant of ['medium', 'large'] as const) {
      await render(variant);
      const titles = visibleTitles();
      expect(titles.map((t) => t.textContent?.trim())).toEqual(['Workouts']);
      expect(titles[0].closest('.rhombus-top-app-bar__expanded')).not.toBeNull();
      const compact = q('.rhombus-top-app-bar__compact-title');
      expect(compact?.textContent?.trim()).toBe('Workouts');
      expect(compact?.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('projects leading, actions and supporting content into their places', async () => {
    await render('large');
    expect(q('.rhombus-top-app-bar__leading [aria-label="Back"]')).not.toBeNull();
    expect(q('.rhombus-top-app-bar__actions [aria-label="Search"]')).not.toBeNull();
    expect(q('.rhombus-top-app-bar__expanded [slot="supporting"]')?.textContent).toBe('Week 3');
  });

  it('flips scrolled when the sentinel leaves or re-enters the root below the pinned row', async () => {
    await render();
    const component = fixture.debugElement.query(By.directive(RhombusTopAppBarComponent))
      .componentInstance as RhombusTopAppBarComponent;
    const io = FakeIntersectionObserver.live;
    expect(io.observed).toEqual([q('.rhombus-top-app-bar__sentinel')]);
    expect(component.scrolled()).toBe(false);

    io.emit(false);
    await settle();
    expect(component.scrolled()).toBe(true);
    expect(bar.hasAttribute('data-scrolled')).toBe(true);

    io.emit(true);
    await settle();
    expect(component.scrolled()).toBe(false);
    expect(bar.hasAttribute('data-scrolled')).toBe(false);
  });

  it('observes in the nearest scroll container by default', async () => {
    await render();
    expect(FakeIntersectionObserver.live.options.root).toBe(fixture.nativeElement.querySelector('.scroller'));
  });

  it('observes in scrollTarget when given, and in the viewport for window', async () => {
    await render();
    const panel = fixture.nativeElement.querySelector('.panel') as HTMLElement;
    host.target.set(panel);
    await settle();
    expect(FakeIntersectionObserver.live.options.root).toBe(panel);

    host.target.set('window');
    await settle();
    expect(FakeIntersectionObserver.live.options.root).toBeNull();
  });

  it('insets the root by the pinned row height, rounded down, and follows it when it changes', async () => {
    rowHeight = 64.6;
    await render();
    expect(FakeIntersectionObserver.live.options.rootMargin).toBe('-64px 0px 0px 0px');

    // e.g. a phone rotating: env(safe-area-inset-top) changes the row height.
    rowHeight = 111;
    FakeResizeObserver.instances.forEach((ro) => ro.fire());
    await settle();
    expect(FakeIntersectionObserver.live.options.rootMargin).toBe('-111px 0px 0px 0px');
  });

  it('disconnects its observer when destroyed', async () => {
    await render();
    const io = FakeIntersectionObserver.live;
    fixture.destroy();
    expect(io.disconnected).toBe(true);
  });

  it('has no accessibility violations, collapsed or expanded', async () => {
    for (const variant of ['small', 'large'] as const) {
      await render(variant);
      expect(await axe(fixture.nativeElement)).toHaveNoViolations();
    }
  });
});
