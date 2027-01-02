import { TestBed } from '@angular/core/testing';
import RoadmapPageComponent from './roadmap-page.component';

describe('RoadmapPageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoadmapPageComponent],
    }).compileComponents();
  });

  function render() {
    const fixture = TestBed.createComponent(RoadmapPageComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the Components and Foundations tracks', () => {
    const el = render();
    const trackTitles = Array.from(el.querySelectorAll('.track__title')).map((t) =>
      t.textContent?.trim(),
    );
    expect(trackTitles).toEqual(['Components', 'Foundations']);
  });

  it('renders Now / Next / Considering columns in every track', () => {
    const el = render();
    for (const track of Array.from(el.querySelectorAll('.track'))) {
      const titles = Array.from(track.querySelectorAll('.board__title')).map((t) =>
        t.textContent?.trim(),
      );
      expect(titles).toEqual(['Shipping now', 'Up next', 'Considering']);
    }
  });

  it('renders roadmap cards with content', () => {
    const el = render();
    expect(el.querySelectorAll('.card').length).toBeGreaterThan(5);
  });

  it('leaves no column empty', () => {
    // Taking out what has shipped is how a column runs dry.
    const el = render();
    for (const column of Array.from(el.querySelectorAll('.board__col'))) {
      expect(column.querySelectorAll('.card').length).toBeGreaterThan(0);
    }
  });

  it('ties everything planned to a release, and nothing else', () => {
    const el = render();
    const tags = (column: string) =>
      Array.from(el.querySelectorAll(`.board__col[data-col="${column}"] .card`)).map(
        (card) => card.querySelector('.card__tag')?.textContent?.trim() ?? '',
      );
    for (const tag of [...tags('now'), ...tags('next')]) expect(tag).toMatch(/^v\d+\.\d+$/);
    for (const tag of tags('considering')) expect(tag).not.toMatch(/^v\d/);
  });

  it('gives every column header a unique id (no duplicate ids across tracks)', () => {
    const el = render();
    const ids = Array.from(el.querySelectorAll('.board__title')).map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('links a community-shaped Composite item to a prefilled component proposal', () => {
    const el = render();
    const components = el.querySelector('.track[data-track="components"]') as HTMLElement;
    const considering = components.querySelector(
      '.board__col[data-col="considering"]',
    ) as HTMLElement;
    const link = considering.querySelector('.card__link') as HTMLAnchorElement;
    expect(link.href).toContain('template=3-new-component-proposal.yml');
  });
});
