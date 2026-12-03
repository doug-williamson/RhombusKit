/** Block-axis overflow values that make an element a scroll container. */
const SCROLLING = new Set(['auto', 'scroll', 'overlay']);

/**
 * The element that scrolls `el` on the block axis: its nearest ancestor whose
 * computed `overflow-y` is `auto`, `scroll` or `overlay`. Returns `null` when no
 * ancestor below `<body>` scrolls, meaning the viewport (the document) does.
 *
 * Overflow is read from style, not from whether content overflows right now:
 * an app-shell content area is the scroll container before its content grows.
 *
 * @internal Shared by the labs primitives that react to scrolling.
 */
export function findScrollContainer(el: Element): HTMLElement | null {
  const doc = el.ownerDocument;
  const view = doc.defaultView;
  if (!view) return null;
  for (let node = el.parentElement; node; node = node.parentElement) {
    if (node === doc.body || node === doc.documentElement) return null;
    if (SCROLLING.has(view.getComputedStyle(node).overflowY)) return node;
  }
  return null;
}
