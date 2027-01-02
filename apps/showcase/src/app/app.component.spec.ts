import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      // A catch-all, componentless route so tests can navigate to any page.
      providers: [provideNoopAnimations(), provideRouter([{ path: '**', children: [] }])],
    }).compileComponents();
  });

  it('renders the dogfooded rhombus-app-shell chrome', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('rhombus-app-shell')).toBeTruthy();
    expect(el.querySelector('.showcase-shell__brand')?.textContent).toContain(
      'RhombusKit',
    );
  });

  it('lists each component page in the sidebar nav-list, including App Shell', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const links = Array.from(
      el.querySelectorAll('.showcase-shell__components-nav a'),
    ).map((a) => a.textContent?.trim());

    expect(links).toContain('Button');
    expect(links).toContain('App Shell');
    // The "Get started" guides moved out of the component reference.
    expect(links).not.toContain('Theming');
  });

  it('moves the guides into a header Guides menu', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.showcase-shell__guides')?.textContent).toContain(
      'Guides',
    );
  });

  it('also lists the guides as a collapsed drawer section, for narrow screens', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const nav = el.querySelector('.showcase-shell__guides-nav');

    const toggle = nav?.querySelector('button.rhombus-nav-list__heading');
    expect(toggle?.textContent).toContain('Guides');
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');

    const links = Array.from(nav?.querySelectorAll('a') ?? []).map((a) => [
      a.textContent?.trim(),
      a.getAttribute('href'),
    ]);
    expect(links).toHaveLength(11);
    expect(links).toContainEqual(['Theming', '/theming']);
    // Home stays out: the brand links to /.
    expect(links.map(([label]) => label)).not.toContain('Home');
  });

  it('opens the drawer Guides section on a guide page, so the current page shows', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const router = TestBed.inject(Router);
    const toggle = () =>
      (fixture.nativeElement as HTMLElement).querySelector(
        '.showcase-shell__guides-nav button.rhombus-nav-list__heading',
      );

    await router.navigateByUrl('/theming?tab=usage');
    fixture.detectChanges();
    expect(toggle()?.getAttribute('aria-expanded')).toBe('true');

    await router.navigateByUrl('/components/button');
    fixture.detectChanges();
    expect(toggle()?.getAttribute('aria-expanded')).toBe('false');
  });

  it('says in the footer who makes the kit, and links to them', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const footer = (fixture.nativeElement as HTMLElement).querySelector('.showcase-shell__footer');

    const lines = Array.from(footer?.querySelectorAll('p') ?? []).map((p) =>
      p.textContent?.trim().replace(/\s+/g, ' '),
    );
    expect(lines).toEqual(['RhombusKit is a Williamson Labs project', 'MIT licensed']);

    const company = footer?.querySelector('p a');
    expect(company?.textContent).toBe('Williamson Labs');
    expect(company?.getAttribute('href')).toBe('https://www.williamsonlabsllc.com');
    // The mark repeats the name beside it, so screen readers skip it.
    expect(footer?.querySelector('.showcase-shell__mark')?.getAttribute('aria-hidden')).toBe('true');
    expect(footer?.querySelector('.showcase-shell__sponsor')?.getAttribute('href')).toBe('/support');
  });

  it('projects one combined theme menu beside the split mode and palette pickers', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('rhombus-theme-menu.showcase-shell__theme-menu')).toBeTruthy();
    expect(el.querySelectorAll('.showcase-shell__theme-split')).toHaveLength(2);
  });
});
