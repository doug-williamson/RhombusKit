import { Injectable, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

interface RhombusGlyph {
  viewBox: string;
  path: string;
}

/**
 * Built-in default glyphs the library renders inline (Material Icons "filled",
 * 24px), keyed by their Material ligature name. Pre-seeded into every
 * {@link RhombusIconRegistry} so the library's own components render without
 * any consumer registration and without the Material Icons font.
 *
 * Guarantee: every icon name a kit template or an `*Icon` input default hands
 * to `<rhombus-icon>` is a key of this map. `kit-glyph-coverage.spec.ts` scans
 * the authored templates and enforces it, so a new component that asks for an
 * unregistered glyph fails `nx test core` instead of printing the literal word
 * on a font-less host. A consumer's own `provideRhombusIcons()` registration
 * runs after this seeding and wins, so seeding a name is never breaking.
 *
 * Path data is from Google's Material Icons (Apache License 2.0) — see
 * THIRD_PARTY_NOTICES.md.
 */
const RHOMBUS_DEFAULT_GLYPHS: Record<string, RhombusGlyph> = {
  more_vert: {
    viewBox: '0 0 24 24',
    path: 'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
  },
  light_mode: {
    viewBox: '0 0 24 24',
    path: 'M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13l2 0c.55 0 1-.45 1-1s-.45-1-1-1l-2 0c-.55 0-1 .45-1 1s.45 1 1 1zm18 0l2 0c.55 0 1-.45 1-1s-.45-1-1-1l-2 0c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37c-.39-.39-1.03-.39-1.41 0-.39.39-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0 .39-.39.39-1.03 0-1.41l-1.06-1.06zm1.06-10.96c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36c.39-.39.39-1.03 0-1.41-.39-.39-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z',
  },
  dark_mode: {
    viewBox: '0 0 24 24',
    path: 'M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9c0-.46-.04-.92-.1-1.36-.98 1.37-2.58 2.26-4.4 2.26-2.98 0-5.4-2.42-5.4-5.4 0-1.81.89-3.42 2.26-4.4-.44-.06-.9-.1-1.36-.1z',
  },
  contrast: {
    viewBox: '0 0 24 24',
    path: 'M12 22c5.52 0 10-4.48 10-10S17.52 2 12 2 2 6.48 2 12s4.48 10 10 10zm1-17.93c3.94.49 7 3.85 7 7.93s-3.05 7.44-7 7.93V4.07z',
  },
  // The sheet's dismiss (and any other kit close action).
  close: {
    viewBox: '0 0 24 24',
    path: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  },
  // The search bar's leading icon (labs).
  search: {
    viewBox: '0 0 24 24',
    path: 'M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  },
  // Trend arrows for the Stat KPI tile (decorative, but themed so they render on
  // a font-less host). Reused by any future data-viz primitive.
  trending_up: {
    viewBox: '0 0 24 24',
    path: 'M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6z',
  },
  trending_down: {
    viewBox: '0 0 24 24',
    path: 'M16 18l2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6z',
  },
  trending_flat: {
    viewBox: '0 0 24 24',
    path: 'M22 12l-4-4v3H3v2h15v3z',
  },
  // Stepper step-state indicators (Material "filled"). The `number` state renders
  // the step index as text, so only edit/done/error need a glyph.
  edit: {
    viewBox: '0 0 24 24',
    path: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  },
  done: {
    viewBox: '0 0 24 24',
    path: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
  },
  error: {
    viewBox: '0 0 24 24',
    path: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z',
  },
  // Reorder list functional affordances (Material "filled"). drag_indicator is
  // the grab handle; the arrows label the move-up / move-down buttons.
  drag_indicator: {
    viewBox: '0 0 24 24',
    path: 'M11 18c0 1.1-.9 2-2 2s-2-.9-2-2 .9-2 2-2 2 .9 2 2zm-2-8c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0-6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm6 4c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
  },
  arrow_upward: {
    viewBox: '0 0 24 24',
    path: 'M4 12l1.41 1.41L11 7.83V20h2V7.83l5.58 5.59L20 12l-8-8-8 8z',
  },
  arrow_downward: {
    viewBox: '0 0 24 24',
    path: 'M20 12l-1.41-1.41L13 16.17V4h-2v12.17l-5.58-5.59L4 12l8 8 8-8z',
  },
  // Disclosure chevron: accordion-panel, nav-list (section, disclosure and
  // parent-row toggles). Rotated by CSS for the open state.
  chevron_right: {
    viewBox: '0 0 24 24',
    path: 'M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
  },
  // nav-list `locked` item marker.
  lock: {
    viewBox: '0 0 24 24',
    path: 'M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z',
  },
  // palette-picker's default trigger glyph.
  palette: {
    viewBox: '0 0 24 24',
    path: 'M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z',
  },
  // empty-state's default icon.
  inbox: {
    viewBox: '0 0 24 24',
    path: 'M19 3H4.99c-1.11 0-1.98.89-1.98 2L3 19c0 1.1.88 2 1.99 2H19c1.1 0 2-.9 2-2V5c0-1.11-.9-2-2-2zm0 12h-4c0 1.66-1.35 3-3 3s-3-1.34-3-3H4.99V5H19v10z',
  },
  // tag-input's remove button.
  cancel: {
    viewBox: '0 0 24 24',
    path: 'M12 2C6.47 2 2 6.47 2 12s4.47 10 10 10 10-4.47 10-10S17.53 2 12 2zm5 13.59L15.59 17 12 13.41 8.41 17 7 15.59 10.59 12 7 8.41 8.41 7 12 10.59 15.59 7 17 8.41 13.41 12 17 15.59z',
  },
  // code-block's copy button. It turns into `done` once the code is copied.
  content_copy: {
    viewBox: '0 0 24 24',
    path: 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z',
  },
};

/**
 * Wrap raw glyph path data in a width/height-less, `currentColor` SVG string so
 * `<rhombus-icon>` can size it via CSS and inherit text colour.
 */
function glyphToSvg(glyph: RhombusGlyph): string {
  return `<svg viewBox="${glyph.viewBox}" fill="currentColor" focusable="false"><path d="${glyph.path}"/></svg>`;
}

/**
 * Name → inline-SVG registry backing `<rhombus-icon>`. Mirrors the shape of an
 * Angular Material `addSvgIconLiteral` map: register an icon set once (typically
 * via {@link provideRhombusIcons}) and reference each entry by name.
 *
 * The library's built-in glyphs are pre-seeded, so the frame components render
 * with no consumer setup. SVG literals are stored as trusted HTML
 * (`DomSanitizer.bypassSecurityTrustHtml`), exactly as `MatIconRegistry` does —
 * register only static, bundled, trusted SVG strings, never markup derived from
 * user input.
 */
@Injectable({ providedIn: 'root' })
export class RhombusIconRegistry {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly icons = new Map<string, SafeHtml>();

  constructor() {
    for (const [name, glyph] of Object.entries(RHOMBUS_DEFAULT_GLYPHS)) {
      this.register(name, glyphToSvg(glyph));
    }
  }

  /** Register one icon by name, or a whole name → SVG-literal map at once. */
  register(name: string, svg: string): void;
  register(icons: Record<string, string>): void;
  register(nameOrIcons: string | Record<string, string>, svg?: string): void {
    if (typeof nameOrIcons === 'string') {
      this.icons.set(
        nameOrIcons,
        this.sanitizer.bypassSecurityTrustHtml(svg ?? '')
      );
      return;
    }
    for (const [name, literal] of Object.entries(nameOrIcons)) {
      this.icons.set(name, this.sanitizer.bypassSecurityTrustHtml(literal));
    }
  }

  /** The trusted SVG registered for `name`, or `undefined` if there is none. */
  get(name: string): SafeHtml | undefined {
    return this.icons.get(name);
  }

  /** Whether `name` resolves to a registered inline SVG. */
  has(name: string): boolean {
    return this.icons.has(name);
  }
}
