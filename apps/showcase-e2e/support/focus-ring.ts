import { expect, type Page } from '@playwright/test';
import { LOOKS, setLook } from './looks';

export interface Focus {
  /** The focused control: component, element and name, e.g. `rhombus-button button 'Save'`. */
  control: string;
  /** Why a person can't see its focus ring, or null if they can. */
  problem: string | null;
}

/**
 * Looks at the ring on the focused control. Runs inside the page, where
 * page-tools.ts must be installed, and can use nothing else from outside itself.
 *
 * A ring is an outline, Material's own indicator (a ::before with a border), or a
 * text field's outline or underline. It counts when it is on something visible, no
 * parent crops it, no sticky bar covers it (WCAG 2.4.11), and it is 3:1 against what
 * it sits on (WCAG 1.4.11).
 */
export function focusRing(rootSelector: string): Focus {
  const { rgba, over, ratio, backdrop, opacity, focused, component } = window.pageTools;
  const root = document.querySelector(rootSelector)!;
  const el = focused();

  type Point = [x: number, y: number];
  interface Ring {
    on: Element;
    /** Drawn by a child of `on`, so `on` can crop it too. */
    inside?: boolean;
    colour: string;
    /** The middle of each side. */
    sides: Point[];
  }
  const rings: Ring[] = [];
  const px = parseFloat;
  const box = (left: number, top: number, right: number, bottom: number): Point[] => {
    const [x, y] = [(left + right) / 2, (top + bottom) / 2];
    return [[x, top], [right, y], [x, bottom], [left, y]];
  };

  // Its own outline, or that of the kit wrapper that wears the ring for it.
  for (const on of [el, el.closest('.rhombus-chip, .rhombus-search-bar')]) {
    if (!on) continue;
    const s = getComputedStyle(on);
    const width = px(s.outlineWidth);
    if (s.outlineStyle === 'none' || width < 1) continue;
    const r = on.getBoundingClientRect();
    const out = px(s.outlineOffset) + width / 2;
    rings.push({ on, colour: s.outlineColor, sides: box(r.left - out, r.top - out, r.right + out, r.bottom + out) });
  }

  // Material's. It sits beside a hidden input, not inside it, so start from the control.
  const control = el.closest('mat-checkbox, mat-radio-button, mat-slider, mat-slide-toggle') ?? el;
  for (const on of [control, ...control.querySelectorAll('.mat-focus-indicator')]) {
    const s = getComputedStyle(on, '::before');
    const width = px(s.borderTopWidth);
    if (s.content === 'none' || s.display === 'none' || s.borderTopStyle === 'none' || width < 2) continue;
    const r = on.getBoundingClientRect();
    const edge = (side: 'Left' | 'Top' | 'Right' | 'Bottom') =>
      px(s[side.toLowerCase() as 'left']) + px(s[`margin${side}`]) + width / 2;
    rings.push({
      on,
      inside: true,
      colour: s.borderTopColor,
      sides: box(r.left + edge('Left'), r.top + edge('Top'), r.right - edge('Right'), r.bottom - edge('Bottom')),
    });
  }

  const field = el.closest('.mat-mdc-form-field.mat-focused');
  if (field && el.matches('input, textarea, select, [role="combobox"]')) {
    const notch = field.querySelector('.mdc-notched-outline__leading');
    const line = field.querySelector('.mdc-line-ripple');
    const r = (notch?.parentElement ?? line)!.getBoundingClientRect();
    const s = notch ? getComputedStyle(notch) : getComputedStyle(line!, '::after');
    if (notch && px(s.borderTopWidth) >= 2) {
      rings.push({ on: field, colour: s.borderTopColor, sides: box(r.left + 1, r.top + 1, r.right - 1, r.bottom - 1) });
    } else if (line && px(s.borderBottomWidth) >= 2 && +s.opacity > 0.9) {
      rings.push({ on: field, colour: s.borderBottomColor, sides: [[(r.left + r.right) / 2, r.bottom - 1]] });
    }
  }

  const cropped = ([x, y]: Point, { on, inside }: Ring): boolean => {
    let position = 'static';
    for (let e: Element | null = on; e && e !== document.body; e = e.parentElement) {
      const s = getComputedStyle(e);
      // A positioned element escapes the parents that don't hold it in place.
      const holds =
        position === 'static' || s.transform !== 'none' || (position === 'absolute' && s.position !== 'static');
      if (!holds) continue;
      if (s.overflow !== 'visible' && (e !== on || inside)) {
        const r = e.getBoundingClientRect();
        if (x < r.left || x > r.right || y < r.top || y > r.bottom) return true;
      }
      position = /absolute|fixed/.test(s.position) ? s.position : 'static';
    }
    return false;
  };
  /** By a bar that stays put while the control scrolls behind it, such as a sheet's footer. */
  const covered = ([x, y]: Point, { on }: Ring): boolean => {
    // Just inside the control: what is hit outside it may as well lie behind the ring.
    const r = on.getBoundingClientRect();
    const within = (at: number, start: number, end: number) => Math.min(Math.max(at, start + 1), end - 1);
    let e = document.elementFromPoint(within(x, r.left, r.right), within(y, r.top, r.bottom));
    for (; e && !e.contains(el); e = e.parentElement) {
      if (/sticky|fixed/.test(getComputedStyle(e).position)) return true;
    }
    return false;
  };
  const judge = (ring: Ring): string | null => {
    const { on, colour, sides } = ring;
    const r = on.getBoundingClientRect();
    if (opacity(on) < 0.05 || r.width < 2 || r.height < 2) return 'its ring is on something invisible';
    const shown = sides.filter((side) => !cropped(side, ring));
    // One side may meet the edge of a scrolling area.
    const enough = Math.max(1, sides.length - 1);
    if (shown.length < enough) return 'its ring is cropped';
    if (shown.filter((side) => !covered(side, ring)).length < enough) return 'its ring is behind a bar';
    const contrast = Math.min(
      ...shown.map((side) => {
        const under = backdrop(on, side);
        return under ? ratio(over(rgba(colour), under), under) : Infinity;
      }),
    );
    return contrast < 3 ? `its ring is ${contrast.toFixed(2)}:1` : null;
  };

  const verdicts = rings.map(judge);
  const label = el.getAttribute('aria-label') || (el as HTMLInputElement).labels?.[0]?.textContent || el.textContent;
  const name = label?.trim().replace(/\s+/g, ' ').slice(0, 30);
  return {
    control: [component(el, [root]) ?? 'page', el.tagName.toLowerCase(), name && `'${name}'`].filter(Boolean).join(' '),
    problem: verdicts.includes(null) ? null : (verdicts[0] ?? 'it has no ring'),
  };
}

/** Tabs through `root` from the top. See `walk`. */
export async function tabThrough(page: Page, root: string): Promise<string[]> {
  await page.evaluate((selector) => {
    const start = document.createElement('span');
    start.tabIndex = -1;
    document.querySelector(selector)!.prepend(start);
    start.focus();
  }, root);
  return walk(page, root, 'Tab');
}

/** A sheet learns how tall its header is once a frame, and a new look can change that. */
const nextFrame = (page: Page): Promise<void> =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done))));

/**
 * Presses `key` until focus leaves `root`, comes back around or stays put, and checks
 * each stop in every look. Returns what is wrong, by control.
 */
export async function walk(page: Page, root: string, key: 'Tab' | 'Shift+Tab' | 'ArrowDown'): Promise<string[]> {
  // Nothing may be read halfway through a colour change.
  await page.addStyleTag({ content: '*, ::before, ::after { transition: none !important; }' });
  await page.evaluate(() => document.querySelectorAll('[data-seen]').forEach((el) => el.removeAttribute('data-seen')));
  await setLook(page, LOOKS[0]);

  const problems = new Map<string, Set<string>>();
  let stops = 0;
  for (; stops < 200; stops++) {
    await nextFrame(page);
    await page.keyboard.press(key);
    const done = await page.evaluate((selector) => {
      const el = window.pageTools.focused();
      const seen = el.hasAttribute('data-seen');
      el.setAttribute('data-seen', '');
      return seen || !document.querySelector(selector)!.contains(el);
    }, root);
    if (done) break;
    for (const look of LOOKS) {
      await setLook(page, look);
      let focus = await page.evaluate(focusRing, root);
      // Material marks some controls as focused a moment late.
      for (let i = 0; focus.problem && look === LOOKS[0] && i < 6; i++) {
        await page.waitForTimeout(50);
        focus = await page.evaluate(focusRing, root);
      }
      if (!focus.problem) continue;
      const found = `${focus.control}: ${focus.problem}`;
      problems.set(found, (problems.get(found) ?? new Set()).add(look.name));
    }
    await setLook(page, LOOKS[0]);
  }

  expect(stops, `${key} never got out of ${root}`).toBeLessThan(200);
  const focusable = page
    .locator(root)
    .first()
    .locator('button:enabled, a[href], input:enabled, textarea:enabled, [tabindex="0"], mat-option');
  if (stops === 0) await expect(focusable, `${key} never got into ${root}`).toHaveCount(0);
  return [...problems].map(
    ([problem, looks]) => `${problem}${looks.size < LOOKS.length ? ` (${[...looks].join(', ')})` : ''}`,
  );
}
