import { findScrollContainer } from './scroll-container';

/** A chain html > body > …ancestors > target, each ancestor with an inline overflow-y. */
function chain(...overflows: string[]): HTMLElement {
  let parent: HTMLElement = document.body;
  for (const overflowY of overflows) {
    const el = document.createElement('div');
    el.style.overflowY = overflowY;
    parent.appendChild(el);
    parent = el;
  }
  const target = document.createElement('span');
  parent.appendChild(target);
  return target;
}

describe('findScrollContainer', () => {
  afterEach(() => (document.body.innerHTML = ''));

  it('returns the nearest ancestor that scrolls on the block axis', () => {
    const target = chain('auto', 'visible', 'scroll', 'visible');
    const found = findScrollContainer(target);
    expect(found?.style.overflowY).toBe('scroll');
    expect(found?.contains(target)).toBe(true);
  });

  it('treats auto, scroll and overlay as scrolling, visible and hidden and clip as not', () => {
    for (const value of ['auto', 'scroll', 'overlay']) {
      expect(findScrollContainer(chain(value, 'visible'))?.style.overflowY).toBe(value);
    }
    for (const value of ['visible', 'hidden', 'clip']) {
      expect(findScrollContainer(chain(value))).toBeNull();
    }
  });

  it('never returns the element itself', () => {
    const target = chain('visible');
    target.style.overflowY = 'auto';
    expect(findScrollContainer(target)).toBeNull();
  });

  it('returns null (the viewport) when only the body or root element scrolls', () => {
    document.body.style.overflowY = 'auto';
    document.documentElement.style.overflowY = 'scroll';
    expect(findScrollContainer(chain('visible'))).toBeNull();
    document.body.style.overflowY = '';
    document.documentElement.style.overflowY = '';
  });

  it('returns null for a detached element', () => {
    expect(findScrollContainer(document.createElement('div'))).toBeNull();
  });
});
