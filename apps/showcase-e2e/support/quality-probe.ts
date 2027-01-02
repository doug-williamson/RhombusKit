import type { Rgba } from './page-tools';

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
 * Looks for what axe can't judge. Runs inside the page, where page-tools.ts must be
 * installed, and can use nothing else from outside itself.
 *
 *   contrast    text and icons below WCAG AA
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
  const { rgba, over, ratio, hex, backdrop, opacity, component } = window.pageTools;
  const roots = [...document.querySelectorAll(rootSelector)];
  const isCode = roots.some((root) => root.matches('rhombus-code-block'));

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
    const owner = component(el, roots);
    if (!owner || (el.closest('code, pre, rhombus-code-block') && !isCode) || !visible(el)) continue;
    // Faded out entirely: an inactive slide, a title waiting to collapse.
    if (opacity(el) < 0.05) continue;
    seen++;
    const style = getComputedStyle(el);
    // An icon goes by its place, not by the <rhombus-icon> that draws it.
    const part = `${owner} ${named(el.closest('rhombus-icon') ?? el)}`;

    // Material paints some parts in a pseudo-element, such as a switch's track.
    for (const box of [style, getComputedStyle(el, '::before'), getComputedStyle(el, '::after')]) {
      if (box !== style && /^(none|normal)$/.test(box.content)) continue;
      checkSlate(`${part} background`, box.backgroundColor);
      if (box.borderTopWidth !== '0px') checkSlate(`${part} border`, box.borderTopColor);
    }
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
        tooFaint('contrast', `${part} text`, fg, on, large ? 3 : 4.5, text.slice(0, 30));
      }
    }

    if (el.matches('rhombus-icon svg') && !disabled(el)) {
      const on = backdrop(el);
      const name = el.closest('rhombus-icon')!.getAttribute('name');
      for (const shape of el.querySelectorAll('*')) {
        const { fill, stroke } = getComputedStyle(shape);
        const ink = rgba(fill === 'none' ? stroke : fill);
        if (on && ink[3] > 0) {
          const fg = over([ink[0], ink[1], ink[2], ink[3] * opacity(shape)], on);
          tooFaint('contrast', `${part} icon`, fg, on, 3, name ?? '');
        }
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
