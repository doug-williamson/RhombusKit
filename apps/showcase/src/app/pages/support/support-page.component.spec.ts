import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import SupportPageComponent from './support-page.component';

describe('SupportPageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupportPageComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  function render() {
    const fixture = TestBed.createComponent(SupportPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the heading and lead', () => {
    const el = render();
    expect(el.querySelector('h1')?.textContent).toContain('Support RhombusKit');
  });

  it('names the company behind the kit, and links to it', () => {
    const lead = render().querySelector('.support__lead');
    expect(lead?.textContent?.trim().replace(/\s+/g, ' ')).toMatch(
      /^RhombusKit is a Williamson Labs project, built and maintained by one person/,
    );
    expect(lead?.querySelector('a')?.getAttribute('href')).toBe('https://www.williamsonlabsllc.com');
  });

  it('links the primary CTA to GitHub Sponsors', () => {
    const el = render();
    const cta = el.querySelector('.support__sponsor') as HTMLAnchorElement;
    expect(cta.href).toContain('github.com/sponsors/');
  });

  it('also surfaces no-cost ways to help', () => {
    const el = render();
    expect(el.textContent).toContain('Not in a position to sponsor');
  });

  it('shows the sponsors invitation state when there are no sponsors', () => {
    const el = render();
    const sponsors = el.querySelector('.support__sponsors') as HTMLElement;
    expect(sponsors).toBeTruthy();
    expect(sponsors.textContent).toContain('No sponsors yet');
  });
});
