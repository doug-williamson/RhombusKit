/** One thing that looks wrong, at its worst, in one part of one component. */
export interface Finding {
  check: 'contrast' | 'outline' | 'slate' | 'off-centre';
  /** Component and element, e.g. `rhombus-alert .rhombus-alert__title text`. */
  part: string;
  /** A contrast ratio, a slate shade, or pixels off centre. */
  value: number;
  /** What a person needs to find it. */
  detail: string;
}

/**
 * Looks for what axe can't judge. Runs inside the page, so it must stay
 * self-contained: Playwright sends its source across.
 *
 *   contrast    text and icon glyphs below WCAG AA
 *   outline     a field, checkbox or radio border below 3:1 (WCAG 1.4.11)
 *   slate       a Classic grey that the M3 profile forgot to replace
 *   off-centre  an icon more than 0.75px from the middle of its button
 *
 * Only what a kit component renders inside `rootSelector` counts, not the docs
 * page around it. Code blocks are skipped unless they are the root, since every
 * docs page has them. `seen` is how many elements were checked, so that a check
 * of nothing can't pass.
 */
export function probe(rootSelector: string): { seen: number; findings: Finding[] } {
  type Rgba = [number, number, number, number];
  const roots = [...document.querySelectorAll(rootSelector)];
  const isCode = roots.some((root) => root.matches('rhombus-code-block'));

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  const colours = new Map<string, Rgba>();
  /** Any CSS colour, color-mix() included, as sRGB with alpha from 0 to 1. */
  const rgba = (css: string): Rgba => {
    let c = colours.get(css);
    if (!c) {
      pen.clearRect(0, 0, 1, 1);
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
  const ratio = (a: Rgba, b: Rgba): number => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  const hex = (c: Rgba): string =>
    `#${c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

  /** What an element sits on, down to the first solid layer. Null over an image or gradient. */
  const backdrop = (el: Element | null): Rgba | null => {
    const layers: Rgba[] = [];
    for (let e = el; e; e = e.parentElement) {
      const style = getComputedStyle(e);
      if (style.backgroundImage !== 'none') return null;
      const c = rgba(style.backgroundColor);
      if (c[3] > 0) layers.push(c);
      if (c[3] === 1) break;
    }
    return layers.reduceRight<Rgba>((under, c) => over(c, under), [255, 255, 255, 1]);
  };
  const opacity = (el: Element): number => {
    let o = 1;
    for (let e: Element | null = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
    return o;
  };
  /** The nearest kit element, or the kit class on a Material one. */
  const component = (el: Element): string | null => {
    for (let e: Element | null = el; e; e = e.parentElement) {
      if (e.matches('.cdk-overlay-pane')) return 'overlay';
      if (e.tagName.startsWith('RHOMBUS-')) return e.tagName.toLowerCase();
      const block = [...e.classList].find((c) => /^rhombus-[a-z-]+$/.test(c) && !c.includes('__'));
      if (block) return block;
      if (roots.includes(e)) return null;
    }
    return null;
  };
  const named = (el: Element): string => {
    for (let e: Element | null = el, i = 0; e && i < 4; e = e.parentElement, i++) {
      const c = [...e.classList].find((x) => /^(rhombus-|mat-mdc|mdc-)/.test(x));
      if (c) return `.${c}`;
    }
    return el.tagName.toLowerCase();
  };
  const visible = (el: Element): boolean => {
    const { width, height } = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return (
      width > 2 && height > 2 && style.visibility !== 'hidden' && !/rect\(0|inset\(50/.test(style.clip + style.clipPath)
    );
  };
  // WCAG exempts disabled controls. Named one by one, because Material also writes
  // "-disabled" for animations, sorting and tooltips, on things that are not.
  const disabled = (el: Element) =>
    !!el.closest(
      ':disabled, [aria-disabled="true"], [class*="--disabled"], .mat-form-field-disabled, .mat-mdc-radio-disabled, .mat-mdc-checkbox-disabled',
    );
  const isIcon = (el: Element) => /Material/.test(getComputedStyle(el).fontFamily);

  const found = new Map<string, Finding>();
  const report = (f: Finding, worse: (now: number, before: number) => boolean) => {
    const key = `${f.check} ${f.part}`;
    const before = found.get(key);
    if (!before || worse(f.value, before.value)) found.set(key, f);
  };
  const tooFaint = (check: 'contrast' | 'outline', part: string, fg: Rgba, bg: Rgba, need: number, what: string) => {
    const exact = ratio(fg, bg);
    if (exact >= need) return;
    const value = +exact.toFixed(2);
    const detail = `${value}:1, needs ${need}:1, ${hex(fg)} on ${hex(bg)}${what && ` "${what}"`}`;
    report({ check, part, value, detail }, (now, before) => now < before);
  };

  const SLATE: Record<string, number> = {
    '#f8fafc': 50, '#f1f5f9': 100, '#e2e8f0': 200, '#cbd5e1': 300, '#94a3b8': 400, '#64748b': 500,
    '#475569': 600, '#334155': 700, '#1e293b': 800, '#0f172a': 900, '#020617': 950,
  };
  const checkSlate = (part: string, css: string) => {
    const c = rgba(css);
    const shade = SLATE[hex(c)];
    if (c[3] < 0.9 || !shade) return;
    report({ check: 'slate', part, value: shade, detail: `slate-${shade} ${hex(c)}` }, () => false);
  };

  let seen = 0;
  for (const el of roots.flatMap((root) => [...root.querySelectorAll('*')])) {
    const owner = component(el);
    if (!owner || (el.closest('code, pre, rhombus-code-block') && !isCode) || !visible(el)) continue;
    // Faded out entirely: an inactive slide, a title waiting to collapse.
    if (opacity(el) < 0.05) continue;
    seen++;
    const style = getComputedStyle(el);
    const part = `${owner} ${named(el)}`;

    checkSlate(`${part} background`, style.backgroundColor);
    if (style.borderTopWidth !== '0px') checkSlate(`${part} border`, style.borderTopColor);
    if (el.namespaceURI?.endsWith('svg') && style.fill !== 'none') checkSlate(`${part} fill`, style.fill);

    const text = [...el.childNodes]
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.nodeValue!.trim())
      .join(' ')
      .trim();
    if (text) {
      checkSlate(`${part} text`, style.color);
      const on = backdrop(el);
      const ink = rgba(style.color);
      // A select hides its placeholder behind the resting label.
      const resting = ink[3] === 0 && el.matches('.mat-mdc-select-placeholder');
      if (on && !resting && !disabled(el)) {
        const size = parseFloat(style.fontSize);
        const large = size >= 24 || (size >= 18.66 && +style.fontWeight >= 700);
        const fg = over([ink[0], ink[1], ink[2], ink[3] * opacity(el)], on);
        tooFaint('contrast', `${part} ${isIcon(el) ? 'icon' : 'text'}`, fg, on, large || isIcon(el) ? 3 : 4.5, text.slice(0, 30));
      }
    }

    if (el.matches('.mat-mdc-notch-piece, .mdc-checkbox__background, .mdc-radio__outer-circle')) {
      const on = backdrop(el.parentElement);
      const line = rgba(style.borderTopColor);
      if (on && style.borderTopWidth !== '0px' && line[3] > 0 && !disabled(el)) {
        tooFaint('outline', part, over(line, on), on, 3, '');
      }
    }

    if (el.matches('button, a[href], [role="button"]')) {
      const icon = [...el.querySelectorAll('mat-icon, svg')].find(visible);
      const labelled = [...el.querySelectorAll('*'), el].some(
        (e) =>
          !e.closest('mat-icon, svg, rhombus-icon') &&
          visible(e) &&
          [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.nodeValue!.trim()),
      );
      if (icon && !labelled && !el.matches('[role="switch"]')) {
        const [b, i] = [el, icon].map((e) => e.getBoundingClientRect());
        const dx = i.x + i.width / 2 - (b.x + b.width / 2);
        const dy = i.y + i.height / 2 - (b.y + b.height / 2);
        const off = Math.max(Math.abs(dx), Math.abs(dy));
        if (off > 0.75) {
          const detail = `${dx.toFixed(2)}px across, ${dy.toFixed(2)}px down`;
          report({ check: 'off-centre', part, value: +off.toFixed(2), detail }, (now, before) => now > before);
        }
      }
    }
  }
  return { seen, findings: [...found.values()] };
}
