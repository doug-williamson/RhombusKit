// packages/core/src/lib/bottom-nav/rhombus-bottom-nav.type-fixture.spec.ts
import { RhombusBottomNavComponent, type RhombusBottomNavItem } from './rhombus-bottom-nav.component';

describe('rhombus-bottom-nav input surface (type fixture)', () => {
  it('exposes items, activeId, indicator, ariaLabel, activeChange', () => {
    const c = {} as RhombusBottomNavComponent;
    void c.items;
    void c.activeId;
    void c.indicator;
    void c.ariaLabel;
    void c.activeChange;
    // @ts-expect-error there is no `active` input — it is `activeId`
    void c.active;
    expect(true).toBe(true);
  });

  it('accepts an optional activeIcon glyph name on an item', () => {
    const item: RhombusBottomNavItem = { id: 'home', label: 'Home', icon: 'home', activeIcon: 'home_filled' };
    // @ts-expect-error activeIcon is a glyph name, not a number
    const bad: RhombusBottomNavItem = { id: 'x', label: 'X', icon: 'x', activeIcon: 1 };
    expect([item.activeIcon, bad.id]).toEqual(['home_filled', 'x']);
  });
});
