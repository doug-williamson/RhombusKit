import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  {
    path: 'components',
    children: [
      {
        path: 'button',
        title: 'Button',
        loadComponent: () => import('./pages/button/button-page.component'),
      },
      {
        path: 'badge',
        title: 'Badge',
        loadComponent: () => import('./pages/badge/badge-page.component'),
      },
      {
        path: 'card',
        title: 'Card',
        loadComponent: () => import('./pages/card/card-page.component'),
      },
      {
        path: 'chip',
        title: 'Chip',
        loadComponent: () => import('./pages/chip/chip-page.component'),
      },
      {
        path: 'tag',
        title: 'Tag',
        loadComponent: () => import('./pages/tag/tag-page.component'),
      },
      {
        path: 'icon',
        title: 'Icon',
        loadComponent: () => import('./pages/icon/icon-page.component'),
      },
      {
        path: 'divider',
        title: 'Divider',
        loadComponent: () => import('./pages/divider/divider-page.component'),
      },
      {
        path: 'checkbox',
        title: 'Checkbox',
        loadComponent: () => import('./pages/checkbox/checkbox-page.component'),
      },
      {
        path: 'radio',
        title: 'Radio',
        loadComponent: () => import('./pages/radio/radio-page.component'),
      },
      {
        path: 'segmented',
        title: 'Segmented',
        loadComponent: () => import('./pages/segmented/segmented-page.component'),
      },
      {
        path: 'switch',
        title: 'Switch',
        loadComponent: () => import('./pages/switch/switch-page.component'),
      },
      {
        path: 'slider',
        title: 'Slider',
        loadComponent: () => import('./pages/slider/slider-page.component'),
      },
      {
        path: 'input',
        title: 'Input',
        loadComponent: () => import('./pages/input/input-page.component'),
      },
      {
        path: 'textarea',
        title: 'Textarea',
        loadComponent: () => import('./pages/textarea/textarea-page.component'),
      },
      {
        path: 'select',
        title: 'Select',
        loadComponent: () => import('./pages/select/select-page.component'),
      },
      {
        path: 'date-picker',
        title: 'Date Picker',
        loadComponent: () =>
          import('./pages/date-picker/date-picker-page.component'),
      },
      {
        path: 'date-range-picker',
        title: 'Date Range Picker',
        loadComponent: () =>
          import('./pages/date-range-picker/date-range-picker-page.component'),
      },
      {
        path: 'autocomplete',
        title: 'Autocomplete',
        loadComponent: () =>
          import('./pages/autocomplete/autocomplete-page.component'),
      },
      {
        path: 'selection-list',
        title: 'Selection List',
        loadComponent: () =>
          import('./pages/selection-list/selection-list-page.component'),
      },
      {
        path: 'number-input',
        title: 'Number Input',
        loadComponent: () =>
          import('./pages/number-input/number-input-page.component'),
      },
      {
        path: 'quantity-input',
        title: 'Quantity Input',
        loadComponent: () =>
          import('./pages/quantity-input/quantity-input-page.component'),
      },
      {
        path: 'tag-input',
        title: 'Tag Input',
        loadComponent: () =>
          import('./pages/tag-input/tag-input-page.component'),
      },
      {
        path: 'data-table',
        title: 'Data Table',
        loadComponent: () =>
          import('./pages/data-table/data-table-page.component'),
      },
      {
        path: 'overflow-menu',
        title: 'Overflow Menu',
        loadComponent: () =>
          import('./pages/overflow-menu/overflow-menu-page.component'),
      },
      {
        path: 'tooltip',
        title: 'Tooltip',
        loadComponent: () => import('./pages/tooltip/tooltip-page.component'),
      },
      {
        path: 'toast',
        title: 'Toast',
        loadComponent: () => import('./pages/toast/toast-page.component'),
      },
      {
        path: 'dialog',
        title: 'Dialog',
        loadComponent: () => import('./pages/dialog/dialog-page.component'),
      },
      {
        path: 'confirm-dialog',
        title: 'Confirm Dialog',
        loadComponent: () =>
          import('./pages/confirm-dialog/confirm-dialog-page.component'),
      },
      {
        path: 'tabs',
        title: 'Tabs',
        loadComponent: () => import('./pages/tabs/tabs-page.component'),
      },
      {
        path: 'menu',
        title: 'Menu',
        loadComponent: () => import('./pages/menu/menu-page.component'),
      },
      {
        path: 'popover',
        title: 'Popover',
        loadComponent: () => import('./pages/popover/popover-page.component'),
      },
      {
        path: 'bottom-nav',
        title: 'Bottom nav',
        loadComponent: () =>
          import('./pages/bottom-nav/bottom-nav-page.component'),
      },
      {
        path: 'nav-list',
        title: 'Nav List',
        loadComponent: () =>
          import('./pages/nav-list/nav-list-page.component'),
      },
      {
        path: 'breadcrumbs',
        title: 'Breadcrumbs',
        loadComponent: () =>
          import('./pages/breadcrumbs/breadcrumbs-page.component'),
      },
      {
        path: 'pagination',
        title: 'Pagination',
        loadComponent: () =>
          import('./pages/pagination/pagination-page.component'),
      },
      {
        path: 'progress',
        title: 'Progress',
        loadComponent: () => import('./pages/progress/progress-page.component'),
      },
      {
        path: 'avatar',
        title: 'Avatar',
        loadComponent: () => import('./pages/avatar/avatar-page.component'),
      },
      {
        path: 'alert',
        title: 'Alert',
        loadComponent: () => import('./pages/alert/alert-page.component'),
      },
      {
        path: 'theme-toggle',
        title: 'Theme Toggle',
        loadComponent: () =>
          import('./pages/theme-toggle/theme-toggle-page.component'),
      },
      {
        path: 'app-shell',
        title: 'App Shell',
        loadComponent: () =>
          import('./pages/app-shell/app-shell-page.component'),
      },
      {
        path: 'page-header',
        title: 'Page Header',
        loadComponent: () =>
          import('./pages/page-header/page-header-page.component'),
      },
      {
        path: 'empty-state',
        title: 'Empty State',
        loadComponent: () =>
          import('./pages/empty-state/empty-state-page.component'),
      },
      {
        path: 'code-block',
        title: 'Code Block',
        loadComponent: () =>
          import('./pages/code-block/code-block-page.component'),
      },
      {
        path: 'accordion',
        title: 'Accordion',
        loadComponent: () =>
          import('./pages/accordion/accordion-page.component'),
      },
      {
        path: 'skeleton',
        title: 'Skeleton',
        loadComponent: () =>
          import('./pages/skeleton/skeleton-page.component'),
      },
      {
        path: 'stat',
        title: 'Stat',
        loadComponent: () => import('./pages/stat/stat-page.component'),
      },
      {
        path: 'sheet',
        title: 'Sheet',
        loadComponent: () => import('./pages/sheet/sheet-page.component'),
      },
      {
        path: 'stepper',
        title: 'Stepper',
        loadComponent: () => import('./pages/stepper/stepper-page.component'),
      },
      {
        path: 'reorder-list',
        title: 'Reorder List',
        loadComponent: () =>
          import('./pages/reorder-list/reorder-list-page.component'),
      },
      {
        path: 'carousel',
        title: 'Carousel',
        loadComponent: () => import('./pages/carousel/carousel-page.component'),
      },
      { path: '', redirectTo: 'button', pathMatch: 'full' },
    ],
  },
  {
    // @rhombuskit/core/labs: unstable primitives, outside /components (and so
    // outside CONTRAST_VERIFIED); contrast.spec and m3-quality.spec add them.
    path: 'labs',
    children: [
      {
        path: 'top-app-bar',
        title: 'Top App Bar',
        loadComponent: () => import('./pages/labs/top-app-bar/top-app-bar-page.component'),
      },
      {
        path: 'fab',
        title: 'FAB',
        loadComponent: () => import('./pages/labs/fab/fab-page.component'),
      },
      {
        path: 'search-bar',
        title: 'Search Bar',
        loadComponent: () => import('./pages/labs/search-bar/search-bar-page.component'),
      },
      {
        path: 'icon-toggle',
        title: 'Icon Toggle',
        loadComponent: () => import('./pages/labs/icon-toggle/icon-toggle-page.component'),
      },
      { path: '', redirectTo: 'top-app-bar', pathMatch: 'full' },
    ],
  },
  {
    path: 'migrate',
    title: 'Migrate from Angular Material',
    loadComponent: () => import('./pages/migrate/migrate-page.component'),
  },
  {
    path: 'roadmap',
    title: 'Roadmap',
    loadComponent: () => import('./pages/roadmap/roadmap-page.component'),
  },
  {
    path: 'theming',
    title: 'Theming',
    loadComponent: () => import('./pages/theming/theming-page.component'),
  },
  {
    path: 'themes',
    title: 'Themes',
    loadComponent: () => import('./pages/themes/themes-page.component'),
  },
  {
    path: 'tokens',
    title: 'Design Tokens',
    loadComponent: () => import('./pages/tokens/tokens-page.component'),
  },
  {
    path: 'foundations',
    title: 'Foundations',
    loadComponent: () => import('./pages/foundations/foundations-page.component'),
  },
  {
    path: 'accessibility',
    title: 'Accessibility',
    loadComponent: () => import('./pages/accessibility/accessibility-page.component'),
  },
  {
    path: 'motion',
    title: 'Motion',
    loadComponent: () => import('./pages/motion/motion-page.component'),
  },
  {
    path: 'density',
    title: 'Density',
    loadComponent: () => import('./pages/density/density-page.component'),
  },
  {
    path: 'theme-builder',
    title: 'Theme Builder',
    loadComponent: () => import('./pages/theme-builder/theme-builder-page.component'),
  },
  {
    path: 'support',
    title: 'Support',
    loadComponent: () => import('./pages/support/support-page.component'),
  },
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/home/home-page.component'),
  },
  {
    path: '**',
    title: 'Page not found',
    loadComponent: () => import('./pages/not-found/not-found-page.component'),
  },
];
