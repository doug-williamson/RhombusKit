/**
 * Shared bits for the `@rhombuskit/core/labs` pages: a phone-sized scroll frame
 * for the scroll-driven demos, and filler rows to scroll.
 *
 * `.labs-frame` has a `transform`, which makes it the containing block for
 * `position: fixed` descendants, so a `<rhombus-fab>` pins to the frame's corner
 * instead of the viewport's. `.labs-frame__scroll` is the frame's scroll
 * container: the top app bar and the FAB find it as their scroll root.
 */
export const LABS_DEMO_STYLES = `
  .showcase-section__lead {
    color: var(--text-secondary);
    margin: 0 0 1rem 0;
    max-width: 70ch;
  }

  .labs-frame {
    position: relative;
    max-width: 26rem;
    height: 22rem;
    overflow: hidden;
    border: var(--border-width) solid var(--border);
    border-radius: var(--radius-md);
    background-color: var(--bg);
    transform: translateZ(0);
    /* The frame is the FAB's corner, not the showcase shell's bottom nav. */
    --rhombus-fab-offset-bottom: initial;
  }

  .labs-frame__scroll {
    height: 100%;
    overflow-y: auto;
  }

  .labs-frame__content {
    display: grid;
    gap: 0.75rem;
    padding: 1rem 1rem 6rem;
  }

  .labs-frame__action {
    justify-self: start;
  }

  .labs-frame__row {
    margin: 0;
    padding: 0.75rem 1rem;
    border-radius: var(--radius-sm);
    background-color: var(--surface-1);
    color: var(--text-primary);
  }
`;

/** Rows to scroll under a bar or past a FAB. */
export const LABS_DEMO_ROWS: readonly string[] = Array.from(
  { length: 14 },
  (_, i) => `Session ${i + 1} · ${['Push', 'Pull', 'Legs'][i % 3]} day`,
);
