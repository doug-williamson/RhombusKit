import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appRoutes } from '../../app.routes';
import { RhombusTitleStrategy } from '../../shared/rhombus-title.strategy';

describe('NotFoundPageComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(appRoutes),
        { provide: TitleStrategy, useClass: RhombusTitleStrategy },
      ],
    });
  });

  it('is what the router shows for an address with no page', async () => {
    const harness = await RouterTestingHarness.create('/no/such/page');
    const page = harness.routeNativeElement as HTMLElement;
    expect(page.querySelector('h1')?.textContent).toBe('Page not found');
    expect(TestBed.inject(Title).getTitle()).toBe('Page not found · RhombusKit');
  });

  it('offers real links to pages that exist', async () => {
    const harness = await RouterTestingHarness.create('/no/such/page');
    const page = harness.routeNativeElement as HTMLElement;
    const links = Array.from(page.querySelectorAll('a[href]')).map((a) => a.getAttribute('href') ?? '');
    expect(links).toEqual(['/', '/components/button']);
    for (const link of links) {
      await harness.navigateByUrl(link);
      expect((harness.routeNativeElement as HTMLElement).querySelector('h1')?.textContent).not.toBe(
        'Page not found',
      );
    }
  });
});
