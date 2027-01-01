export type Rgba = [red: number, green: number, blue: number, alpha: number];

/** What the checks that run inside the page share. */
export interface PageTools {
  /** Any CSS colour, color-mix() included, as sRGB with alpha from 0 to 1. `none` is transparent. */
  rgba(css: string): Rgba;
  /** The colour you see when one lies over another, solid one. */
  over(top: Rgba, under: Rgba): Rgba;
  /** WCAG contrast, from 1 to 21. */
  ratio(a: Rgba, b: Rgba): number;
  hex(colour: Rgba): string;
  /**
   * What an element sits on, down to the first solid layer. Null over an image or
   * gradient. With a point, only the ancestors that reach it count.
   */
  backdrop(el: Element | null, at?: [x: number, y: number]): Rgba | null;
  /** With every ancestor's opacity multiplied in. */
  opacity(el: Element): number;
  /** What looks focused: an open list's active option, or else the focused element. */
  focused(): Element;
  /** The nearest kit element, or the kit class on a Material one. Null outside the kit. */
  component(el: Element, roots: Element[]): string | null;
}

declare global {
  interface Window {
    pageTools: PageTools;
  }
}

/**
 * Puts the tools on `window`. Playwright sends only a function's own source to the
 * page, so a check can't import them. Call it through `page.addInitScript`.
 */
export function installPageTools(): void {
  const colours = new Map<string, Rgba>();
  let pen: CanvasRenderingContext2D | undefined;
  const rgba = (css: string): Rgba => {
    let c = colours.get(css);
    if (!c) {
      pen ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', {
        willReadFrequently: true,
      })!;
      pen.clearRect(0, 0, 1, 1);
      // What isn't a colour would leave the last one in place.
      pen.fillStyle = 'transparent';
      pen.fillStyle = css;
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
      colours.set(css, (c = [r, g, b, a / 255]));
    }
    return c;
  };
  const over = ([r, g, b, a]: Rgba, [x, y, z]: Rgba): Rgba => [
    r * a + x * (1 - a),
    g * a + y * (1 - a),
    b * a + z * (1 - a),
    1,
  ];
  const luminance = (c: Rgba): number => {
    const [r, g, b] = c.slice(0, 3).map((v) => {
      const s = v / 255;
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  window.pageTools = {
    rgba,
    over,
    ratio(a, b) {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (hi + 0.05) / (lo + 0.05);
    },
    hex: (c) =>
      `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`,
    backdrop(el, at) {
      const layers: Rgba[] = [];
      for (let e = el; e; e = e.parentElement) {
        // The body's colour fills the window, even past the body's own edges.
        if (at && !e.contains(document.body)) {
          const box = e.getBoundingClientRect();
          const [x, y] = at;
          if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
        }
        const style = getComputedStyle(e);
        if (style.backgroundImage !== 'none') return null;
        const c = rgba(style.backgroundColor);
        if (c[3] > 0) layers.push(c);
        if (c[3] === 1) break;
      }
      return layers.reduceRight<Rgba>((under, c) => over(c, under), [255, 255, 255, 1]);
    },
    opacity(el) {
      let o = 1;
      for (let e: Element | null = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
      return o;
    },
    focused() {
      const el = document.activeElement!;
      return document.getElementById(el.getAttribute('aria-activedescendant') ?? '') ?? el;
    },
    component(el, roots) {
      for (let e: Element | null = el; e; e = e.parentElement) {
        if (e.matches('.cdk-overlay-pane')) return 'overlay';
        if (e.tagName.startsWith('RHOMBUS-')) return e.tagName.toLowerCase();
        const block = [...e.classList].find((c) => /^rhombus-[a-z-]+$/.test(c) && !c.includes('__'));
        if (block) return block;
        if (roots.includes(e)) return null;
      }
      return null;
    },
  };
}
