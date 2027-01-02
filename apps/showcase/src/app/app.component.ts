import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import {
  RhombusAppShellComponent,
  RhombusIconComponent,
  RhombusMenuComponent,
  RhombusNavListComponent,
  RhombusModeMenuComponent,
  RhombusPalettePickerComponent,
  RhombusShellFooterDirective,
  RhombusThemeMenuComponent,
  type MenuItem,
  type RhombusNavSection,
} from '@rhombuskit/core';
import { AnalyticsService } from './shared/analytics.service';
import { CommandPaletteComponent } from './shared/command-palette.component';
import { COMPANY } from './shared/company';
import { NAV_GROUPS } from './shared/navigation';
import { ProfileToggleComponent } from './shared/profile-toggle.component';
import { communityThemeCss } from './pages/themes/community-themes';

/** The "learn" group split out of the sidebar into the header "Guides" menu. */
const GUIDES_GROUP = 'Get started';

/** The guides (Home dropped: the brand links to /), one list for both surfaces. */
const GUIDES = (NAV_GROUPS.find((g) => g.label === GUIDES_GROUP)?.items ?? []).filter(
  (item) => item.path !== '/',
);

/**
 * The showcase chrome dogfoods `<rhombus-app-shell>`: brand, the component nav,
 * a Cmd-K search trigger, and the theme menu are projected slots; the default
 * slot holds the router outlet. The shell owns the frame, the collapsible
 * sidenav, and the responsive overlay collapse — `[mobileBreakpoint]="959"`
 * reproduces the previous 960px breakpoint, and `closeOnNavigate` (default)
 * dismisses the overlay drawer after a mobile navigation.
 *
 * The IA splits the single shared `NAV_GROUPS` source (which still feeds the
 * Cmd-K palette and the MCP catalog) into two surfaces: the "Get started" guides
 * become a header `<rhombus-menu>` (dogfooding the menu's routerLink items), and
 * the component reference fills the sidenav via `<rhombus-nav-list>` — which both
 * tidies the long rail and puts the new nav-list in its natural habitat.
 *
 * Below 960px (the shell's drawer breakpoint) the header keeps only the brand, a
 * search icon and one combined `<rhombus-theme-menu>`: the guides move into the
 * drawer as a collapsed section, and the split mode / palette pickers step aside.
 * The swap is pure CSS, so the prerendered page is right on first paint.
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    RouterLink,
    RouterOutlet,
    RhombusAppShellComponent,
    RhombusIconComponent,
    RhombusMenuComponent,
    RhombusNavListComponent,
    RhombusShellFooterDirective,
    RhombusModeMenuComponent,
    RhombusPalettePickerComponent,
    RhombusThemeMenuComponent,
    CommandPaletteComponent,
    ProfileToggleComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <rhombus-app-shell [mobileBreakpoint]="959">
      <a shellBrand routerLink="/" class="showcase-shell__brand">RhombusKit</a>

      <rhombus-nav-list
        shellNav
        class="showcase-shell__nav-list showcase-shell__guides-nav"
        [sections]="guideSections()"
        ariaLabel="Guides"
      />

      <rhombus-nav-list
        shellNav
        class="showcase-shell__nav-list showcase-shell__components-nav"
        [sections]="navSections"
        ariaLabel="Components"
      />

      <rhombus-menu
        shellHeaderActions
        class="showcase-shell__guides"
        [items]="guideItems"
        ariaLabel="Guides menu"
      >
        <span>Guides</span>
        <rhombus-icon name="expand_more" [size]="18" />
      </rhombus-menu>

      <button
        shellHeaderActions
        type="button"
        class="showcase-shell__search"
        (click)="palette.openPalette()"
        aria-label="Search documentation"
      >
        <rhombus-icon name="search" [size]="18" />
        <span class="showcase-shell__search-label">Search</span>
        <kbd class="showcase-shell__search-kbd">⌘K</kbd>
      </button>

      <app-profile-toggle shellHeaderActions class="showcase-shell__profile" />
      <rhombus-mode-menu shellHeaderActions class="showcase-shell__theme-split" />
      <rhombus-palette-picker shellHeaderActions class="showcase-shell__theme-split" />
      <rhombus-theme-menu shellHeaderActions class="showcase-shell__theme-menu" />

      <router-outlet />
      <app-command-palette #palette />

      <div shellFooter class="showcase-shell__footer">
        <!-- The company's mark, in its own colours under every theme. -->
        <svg class="showcase-shell__mark" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="6" fill="#7c3aed" />
          <path
            d="M5 9.5 8.25 22.5 11.75 11.5 15.25 22.5 18.5 9.5M22 9.5V22.5H28"
            fill="none"
            stroke="#fff"
            stroke-width="2.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <div class="showcase-shell__footer-row">
          <div class="showcase-shell__maker">
            <p>
              RhombusKit is a
              <a [href]="company.url" target="_blank" rel="noopener">{{ company.name }}</a>
              project
            </p>
            <p>MIT licensed</p>
          </div>
          <a routerLink="/support" class="showcase-shell__sponsor">
            <rhombus-icon name="heart" size="sm" />
            Sponsor
          </a>
        </div>
      </div>
    </rhombus-app-shell>
  `,
  styleUrl: './app.component.scss',
})
export class AppComponent {
  protected readonly company = COMPANY;

  /** "Get started" guides → header menu (960px and up). */
  protected readonly guideItems: MenuItem[] = GUIDES.map((item) => ({
    label: item.label,
    routerLink: item.path,
  }));

  private readonly router = inject(Router);

  /** The current path, without query or fragment. */
  private readonly path = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  private readonly guideNavItems = GUIDES.map((item) => ({
    label: item.label,
    routerLink: item.path,
  }));

  /**
   * The same guides → a drawer section (below 960px). Collapsed like the desktop
   * menu, except on a guide page, where it opens so the current page shows. The
   * seed follows navigation; a section the visitor toggled keeps their choice.
   */
  protected readonly guideSections = computed<RhombusNavSection[]>(() => {
    const path = this.path().split(/[?#]/)[0];
    return [
      {
        heading: 'Guides',
        collapsible: true,
        expanded: GUIDES.some((g) => path === g.path || path.startsWith(`${g.path}/`)),
        items: this.guideNavItems,
      },
    ];
  });

  /** Every other group → the sidebar component reference. */
  protected readonly navSections: RhombusNavSection[] = NAV_GROUPS.filter(
    (g) => g.label !== GUIDES_GROUP,
  ).map((g) => ({
    heading: g.label,
    items: g.items.map((item) => ({ label: item.label, routerLink: item.path })),
  }));

  constructor() {
    // No-op on the server and until a GoatCounter endpoint is configured.
    inject(AnalyticsService).init();

    // Render the community-theme [data-theme] CSS into <head> during render —
    // on the SERVER too, so it lands in the prerendered HTML and a persisted
    // community theme is fully styled before first paint (no flash on hard
    // reload). The id guard keeps browser hydration from duplicating the
    // prerendered <style>; the rules apply on every page, app-wide.
    const doc = inject(DOCUMENT);
    const id = 'rk-community-themes';
    if (!doc.getElementById(id)) {
      const style = doc.createElement('style');
      style.id = id;
      style.textContent = communityThemeCss();
      doc.head.appendChild(style);
    }
  }
}
