/**
 * Single source of truth for the showcase's navigation. Consumed by the app
 * shell sidebar (`app.component`) and the Cmd-K command palette so the two can
 * never drift.
 */
export interface NavItem {
  path: string;
  label: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Get started',
    items: [
      { path: '/', label: 'Home' },
      { path: '/roadmap', label: 'Roadmap' },
      { path: '/migrate', label: 'Migrate from Material' },
      { path: '/theming', label: 'Theming' },
      { path: '/tokens', label: 'Design tokens' },
      { path: '/foundations', label: 'Foundations' },
      { path: '/themes', label: 'Themes' },
      { path: '/motion', label: 'Motion' },
      { path: '/density', label: 'Density' },
      { path: '/theme-builder', label: 'Theme Builder' },
      { path: '/accessibility', label: 'Accessibility' },
      { path: '/support', label: 'Support' },
    ],
  },
  {
    label: 'Primitives',
    items: [
      { path: '/components/button', label: 'Button' },
      { path: '/components/badge', label: 'Badge' },
      { path: '/components/card', label: 'Card' },
      { path: '/components/chip', label: 'Chip' },
      { path: '/components/tag', label: 'Tag' },
      { path: '/components/icon', label: 'Icon' },
      { path: '/components/divider', label: 'Divider' },
    ],
  },
  {
    label: 'Forms',
    items: [
      { path: '/components/checkbox', label: 'Checkbox' },
      { path: '/components/radio', label: 'Radio Group' },
      { path: '/components/segmented', label: 'Segmented' },
      { path: '/components/switch', label: 'Switch' },
      { path: '/components/slider', label: 'Slider' },
      { path: '/components/input', label: 'Input' },
      { path: '/components/textarea', label: 'Textarea' },
      { path: '/components/select', label: 'Select' },
      { path: '/components/autocomplete', label: 'Autocomplete' },
      { path: '/components/selection-list', label: 'Selection List' },
      { path: '/components/number-input', label: 'Number Input' },
      { path: '/components/quantity-input', label: 'Quantity Input' },
      { path: '/components/date-picker', label: 'Date Picker' },
      { path: '/components/date-range-picker', label: 'Date Range Picker' },
      { path: '/components/tag-input', label: 'Tag Input' },
    ],
  },
  {
    label: 'Data & overlays',
    items: [
      { path: '/components/data-table', label: 'Data Table' },
      { path: '/components/overflow-menu', label: 'Overflow Menu' },
      { path: '/components/tooltip', label: 'Tooltip' },
      { path: '/components/toast', label: 'Toast' },
      { path: '/components/dialog', label: 'Dialog' },
      { path: '/components/confirm-dialog', label: 'Confirm Dialog' },
      { path: '/components/sheet', label: 'Sheet' },
      { path: '/components/reorder-list', label: 'Reorder List' },
    ],
  },
  {
    label: 'Navigation',
    items: [
      { path: '/components/tabs', label: 'Tabs' },
      { path: '/components/stepper', label: 'Stepper' },
      { path: '/components/menu', label: 'Menu' },
      { path: '/components/popover', label: 'Popover' },
      { path: '/components/bottom-nav', label: 'Bottom Nav' },
      { path: '/components/nav-list', label: 'Nav List' },
      { path: '/components/breadcrumbs', label: 'Breadcrumbs' },
      { path: '/components/pagination', label: 'Pagination' },
    ],
  },
  {
    label: 'Status & layout',
    items: [
      { path: '/components/progress', label: 'Progress' },
      { path: '/components/skeleton', label: 'Skeleton' },
      { path: '/components/stat', label: 'Stat' },
      { path: '/components/avatar', label: 'Avatar' },
      { path: '/components/alert', label: 'Alert' },
    ],
  },
  {
    label: 'Layout & theming',
    items: [
      { path: '/components/app-shell', label: 'App Shell' },
      { path: '/components/theme-toggle', label: 'Theme Controls' },
    ],
  },
  {
    label: 'Content',
    items: [
      { path: '/components/accordion', label: 'Accordion' },
      { path: '/components/carousel', label: 'Carousel' },
      { path: '/components/page-header', label: 'Page Header' },
      { path: '/components/empty-state', label: 'Empty State' },
      { path: '/components/code-block', label: 'Code Block' },
    ],
  },
  {
    // @rhombuskit/core/labs: unstable, no semver. Kept out of llms.txt and the MCP
    // guide list (tools/generate-llms.mjs, tools/generate-mcp-data.mjs).
    label: 'Labs',
    items: [
      { path: '/labs/top-app-bar', label: 'Top App Bar' },
      { path: '/labs/fab', label: 'FAB' },
      { path: '/labs/search-bar', label: 'Search Bar' },
      { path: '/labs/icon-toggle', label: 'Icon Toggle' },
    ],
  },
];

/** Flattened page list with each item's group label, for search. */
export const NAV_COMMANDS: (NavItem & { group: string })[] = NAV_GROUPS.flatMap(
  (g) => g.items.map((i) => ({ ...i, group: g.label }))
);
