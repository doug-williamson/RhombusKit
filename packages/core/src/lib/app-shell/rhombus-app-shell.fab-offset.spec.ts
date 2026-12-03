import { setupAppShell } from './rhombus-app-shell.spec-helpers';

/** jsdom has no ResizeObserver: record what each one observes and fire on demand. */
class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  readonly observed: Element[] = [];
  disconnected = false;
  constructor(private readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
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
  fire(): void {
    this.callback([], this as unknown as ResizeObserver);
  }
}

/**
 * The shell publishes its bottom nav's height as `--rhombus-fab-offset-bottom`,
 * so a fixed FAB (labs `<rhombus-fab>`) sits above the nav instead of under it.
 * The bottom nav has no fixed height to `calc()` from (classic sizes it by its
 * content plus the safe-area inset), so it is measured.
 */
describe('rhombus-app-shell FAB offset', () => {
  let navHeight = 80;

  beforeEach(() => {
    navHeight = 80;
    FakeResizeObserver.instances = [];
    Object.assign(window, { ResizeObserver: FakeResizeObserver });
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const height = this.classList.contains('rhombus-app-shell__bottom-nav') ? navHeight : 0;
      return { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: height, width: 0, height } as DOMRect;
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete (window as { ResizeObserver?: unknown }).ResizeObserver;
  });

  const shellHost = (el: HTMLElement): HTMLElement => el.querySelector('rhombus-app-shell') as HTMLElement;
  const offset = (el: HTMLElement): string =>
    shellHost(el).style.getPropertyValue('--rhombus-fab-offset-bottom');

  it('sets --rhombus-fab-offset-bottom to the bottom nav height and follows it', () => {
    const { fixture, host, el } = setupAppShell();
    host.navMode.set('bottom');
    host.showBottomNav.set(true);
    fixture.detectChanges();
    const [ro] = FakeResizeObserver.instances;
    expect(ro.observed).toEqual([el.querySelector('.rhombus-app-shell__bottom-nav')]);

    ro.fire();
    fixture.detectChanges();
    expect(offset(el)).toBe('80px');

    navHeight = 114; // e.g. the safe-area inset grows on rotation
    ro.fire();
    fixture.detectChanges();
    expect(offset(el)).toBe('114px');
  });

  it('sets no offset without a bottom nav, and drops it when the nav goes', () => {
    const { fixture, host, el } = setupAppShell();
    fixture.detectChanges();
    expect(FakeResizeObserver.instances).toEqual([]);
    expect(offset(el)).toBe('');

    host.navMode.set('bottom');
    host.showBottomNav.set(true);
    fixture.detectChanges();
    const [ro] = FakeResizeObserver.instances;
    ro.fire();
    fixture.detectChanges();
    expect(offset(el)).toBe('80px');

    host.showBottomNav.set(false);
    fixture.detectChanges();
    expect(ro.disconnected).toBe(true);
    expect(offset(el)).toBe('');
  });
});
