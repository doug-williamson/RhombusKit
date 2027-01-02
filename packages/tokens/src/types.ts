// Hand-authored — do not generate this file.
// When adding a new semantic token: add to CONTRACT, add values to every theme pack,
// rerun the generator. The build will type-fail if a pack is missing the name.
//
// STABILITY (frozen at 1.0): the token NAMES below are part of the public API.
// They are APPEND-ONLY within a major version — renaming or removing a name is a
// breaking change requiring a major bump. The generated CSS *values* are NOT
// covered by semver (only the names are). This is enforced by
// `tools/verify-tokens.mjs` against the committed `contract.snapshot.json`;
// an intentional change is recorded with `--update-snapshot`.
//
// Consumers extend the system with their OWN tokens/themes via ThemeRegistry
// augmentation + provideRhombusTheme({ light, dark }) — that is the sanctioned
// extensibility path, not a change to this CONTRACT.

export const CONTRACT = [
  // Backgrounds
  '--bg',
  '--bg-subtle',
  '--surface-0',
  '--surface-1',
  '--surface-2',
  '--surface-3',

  // Text
  '--text-primary',
  '--text-secondary',
  '--text-muted',
  '--text-disabled',
  '--text-accent',
  '--text-on-accent',

  // Borders
  '--border',
  '--border-strong',
  '--border-accent',

  // Focus (two-layer: solid outline + soft glow halo)
  '--focus-ring',
  '--focus-border',

  // Error
  '--error',
  '--error-bg',

  // Buttons
  '--btn-primary-bg',
  '--btn-primary-text',
  '--btn-primary-hover',

  // Nav
  '--nav-active-bg',
  '--nav-active-text',

  // Switch / slide-toggle track (independent of button colours so a toggle
  // reads as a toggle, not a button)
  '--switch-track-off',
  '--switch-track-on',

  // Tooltip (inverse overlay surface — dark on light themes, light on dark)
  '--tooltip-bg',
  '--tooltip-text',

  // Toast (transient snackbar; one tinted bg/text pair per severity, selected
  // by the panelClass the toast service applies)
  '--toast-info-bg',
  '--toast-info-text',
  '--toast-success-bg',
  '--toast-success-text',
  '--toast-warning-bg',
  '--toast-warning-text',
  '--toast-error-bg',
  '--toast-error-text',

  // Shadows
  '--shadow-sm',
  '--shadow-md',
  '--shadow-lg',
  '--shadow-xl',
  '--shadow-btn-primary',

  // Font families (CONTRACT aliases of font-family-* primitives)
  '--font-sans',
  '--font-mono',
  '--font-prose',

  // Status
  '--status-draft-bg',
  '--status-draft-text',
  '--status-published-bg',
  '--status-published-text',
  '--status-scheduled-bg',
  '--status-scheduled-text',
  '--status-archived-bg',
  '--status-archived-text',

  // Ink (theme-INVARIANT inverse surface — identical value in light and dark,
  // mirroring Material's inverse roles). For decorative UI that must stay dark in
  // both themes: code-editor mockups, inverted callouts, screenshots.
  '--ink-surface',
  '--ink-on-surface',

  // Code / syntax highlighting (mapped onto highlight.js token classes by the
  // code-block component; one hue per lexical role, AA on --surface-0 in both
  // themes). Append-only like the rest of the contract.
  '--code-keyword',
  '--code-string',
  '--code-function',
  '--code-number',
  '--code-comment',
  '--code-punctuation',
] as const;

export type SemanticTokenName = (typeof CONTRACT)[number];

// BASE TIER. CONTRACT above is the THEME tier: every pack must define every
// name, so adding one breaks every third-party pack (a major). BASE names are
// the second tier: `spec/base.ts` gives every one a default, which the generator
// emits in a specificity-0 `:where(:root, [data-theme])` block, and a pack may
// override any subset. New colour roles and slot tokens land here, so they are
// additive for consumers.
//
// The base block re-declares on every `[data-theme]` element, so a default that
// derives from CONTRACT names (`var(--surface-1)`) re-resolves inside a scoped
// theme subtree instead of carrying the page theme's value into it.
//
// Same stability rule as CONTRACT: names are APPEND-ONLY within a major,
// enforced by `tools/verify-tokens.mjs` against `base.snapshot.json`.
export const BASE = [
  // M3 colour roles. The RhombusKit packs carry tonal values generated from the
  // brand seed (spec/m3/scheme.generated.ts); any other pack gets a fallback
  // derived from its own CONTRACT colours (spec/base.ts).
  '--primary-container',
  '--on-primary-container',
  '--secondary',
  '--on-secondary',
  '--secondary-container',
  '--on-secondary-container',
  '--tertiary',
  '--on-tertiary',
  '--tertiary-container',
  '--on-tertiary-container',
  '--error-container',
  '--on-error-container',
  '--surface-container-lowest',
  '--surface-container-low',
  '--surface-container',
  '--surface-container-high',
  '--surface-container-highest',
  '--surface-dim',
  '--surface-bright',
  '--on-surface-variant',
  '--outline-variant',
  '--inverse-surface',
  '--inverse-on-surface',
  '--inverse-primary',

  // Modal backdrop. The same value in every pack (M3's scrim is plain black;
  // the 32% alpha is baked in so it is usable as a background directly).
  '--scrim',

  // System slots (spec/slots.ts): one per --mat-sys-* colour role and font family
  // the material-preset bridge sets. Defaults are what the bridge set before
  // slots existed; the m3 profile maps each onto its M3 role.
  '--rhombus-sys-primary',
  '--rhombus-sys-on-primary',
  '--rhombus-sys-primary-container',
  '--rhombus-sys-on-primary-container',
  '--rhombus-sys-secondary',
  '--rhombus-sys-on-secondary',
  '--rhombus-sys-secondary-container',
  '--rhombus-sys-on-secondary-container',
  '--rhombus-sys-surface',
  '--rhombus-sys-on-surface',
  '--rhombus-sys-surface-variant',
  '--rhombus-sys-on-surface-variant',
  '--rhombus-sys-background',
  '--rhombus-sys-surface-container',
  '--rhombus-sys-surface-container-high',
  '--rhombus-sys-outline',
  '--rhombus-sys-outline-variant',
  '--rhombus-sys-error',
  '--rhombus-sys-error-container',
  '--rhombus-sys-on-error',
  '--rhombus-sys-on-error-container',
  '--rhombus-sys-shadow',
  '--rhombus-sys-secondary-fixed-dim',
  '--rhombus-sys-tertiary',
  '--rhombus-sys-on-tertiary',
  '--rhombus-sys-tertiary-container',
  '--rhombus-sys-on-tertiary-container',
  '--rhombus-sys-surface-container-lowest',
  '--rhombus-sys-surface-container-low',
  '--rhombus-sys-surface-container-highest',
  '--rhombus-sys-surface-dim',
  '--rhombus-sys-surface-bright',
  '--rhombus-sys-inverse-surface',
  '--rhombus-sys-inverse-on-surface',
  '--rhombus-sys-inverse-primary',
  '--rhombus-sys-scrim',
  '--rhombus-sys-brand-family',
  '--rhombus-sys-plain-family',

  // Component slots (spec/slots.ts): component properties that differ between
  // profiles. Defaults are today's classic values.
  '--rhombus-button-shape',
  '--rhombus-icon-button-shape',
  '--rhombus-field-shape',
  '--rhombus-field-outline-color',
  '--rhombus-field-hover-outline-color',
  '--rhombus-chip-shape',
  '--rhombus-chip-selected-shape',
  '--rhombus-chip-height',
  '--rhombus-dialog-headline-size',
  '--rhombus-dialog-headline-line-height',
  '--rhombus-dialog-headline-weight',
  '--rhombus-dialog-headline-tracking',
  '--rhombus-dialog-container-color',
  '--rhombus-card-title-size',
  '--rhombus-card-title-line-height',
  '--rhombus-card-title-weight',
  '--rhombus-card-title-tracking',
  '--rhombus-card-elevated-container-color',
  '--rhombus-card-filled-container-color',
  '--rhombus-card-outline-color',
  '--rhombus-tab-label-weight',
  '--rhombus-segmented-height',
  '--rhombus-segmented-selected-container-color',
  '--rhombus-segmented-selected-label-color',
  '--rhombus-tooltip-container-color',
  '--rhombus-tooltip-label-color',
  '--rhombus-menu-container-color',
  '--rhombus-progress-track-color',
  '--rhombus-divider-color',
  // W2A button: hover lift, disabled treatment, lg height (m3: field height),
  // the off-ramp sm label and off-grid lg block padding, ghost icon colour.
  '--rhombus-button-hover-shadow',
  '--rhombus-button-disabled-opacity',
  '--rhombus-button-height-lg',
  '--rhombus-button-label-size-sm',
  '--rhombus-button-padding-block-lg',
  '--rhombus-icon-button-color',
  // W2A bottom nav: bar height, container and hairline, item geometry and
  // colours, the pill indicator, and the label text style.
  '--rhombus-bottom-nav-height',
  '--rhombus-bottom-nav-container-color',
  '--rhombus-bottom-nav-divider-width',
  '--rhombus-bottom-nav-item-gap',
  '--rhombus-bottom-nav-item-padding-block',
  '--rhombus-bottom-nav-item-color',
  '--rhombus-bottom-nav-active-color',
  '--rhombus-bottom-nav-indicator-color',
  '--rhombus-bottom-nav-indicator-icon-color',
  '--rhombus-bottom-nav-indicator-padding-block',
  '--rhombus-bottom-nav-indicator-padding-inline',
  '--rhombus-bottom-nav-label-size',
  '--rhombus-bottom-nav-label-line-height',
  '--rhombus-bottom-nav-label-weight',
  '--rhombus-bottom-nav-label-tracking',
  // W2A sheet: container colour, header divider, the bottom sheet's top corners,
  // max width and drag handle, the title text style, and the gap between buttons.
  '--rhombus-sheet-container-color',
  '--rhombus-sheet-divider-width',
  '--rhombus-sheet-bottom-shape',
  '--rhombus-sheet-bottom-max-width',
  '--rhombus-sheet-handle-display',
  '--rhombus-sheet-handle-color',
  '--rhombus-sheet-title-size',
  '--rhombus-sheet-title-line-height',
  '--rhombus-sheet-title-weight',
  '--rhombus-sheet-title-tracking',
  '--rhombus-sheet-actions-gap',
  // W2A page header: divider, bottom margin, title and description text styles.
  '--rhombus-page-header-divider-width',
  '--rhombus-page-header-margin-bottom',
  '--rhombus-page-header-title-size',
  '--rhombus-page-header-title-line-height',
  '--rhombus-page-header-title-weight',
  '--rhombus-page-header-title-tracking',
  '--rhombus-page-header-description-size',
  '--rhombus-page-header-description-line-height',
  '--rhombus-page-header-description-weight',
  '--rhombus-page-header-description-tracking',
  // W2A alert: corner, severity stripe, the error pair, text and title styles.
  '--rhombus-alert-shape',
  '--rhombus-alert-stripe-width',
  '--rhombus-alert-error-container-color',
  '--rhombus-alert-error-label-color',
  '--rhombus-alert-text-size',
  '--rhombus-alert-text-line-height',
  '--rhombus-alert-text-weight',
  '--rhombus-alert-text-tracking',
  '--rhombus-alert-title-size',
  '--rhombus-alert-title-line-height',
  '--rhombus-alert-title-weight',
  '--rhombus-alert-title-tracking',
  '--rhombus-alert-title-spacing',
  // W2A segmented: shape, unselected label and outline colours, the sm and
  // group label sizes, and the two off-grid gaps.
  '--rhombus-segmented-shape',
  '--rhombus-segmented-label-color',
  '--rhombus-segmented-outline-color',
  '--rhombus-segmented-label-size-sm',
  '--rhombus-segmented-group-label-size',
  '--rhombus-segmented-group-label-spacing',
  '--rhombus-segmented-icon-gap',
  // W2A tag: the md / sm label text styles and the two off-grid paddings.
  '--rhombus-tag-label-md-size',
  '--rhombus-tag-label-md-line-height',
  '--rhombus-tag-label-md-weight',
  '--rhombus-tag-label-md-tracking',
  '--rhombus-tag-label-sm-size',
  '--rhombus-tag-label-sm-line-height',
  '--rhombus-tag-label-sm-weight',
  '--rhombus-tag-label-sm-tracking',
  '--rhombus-tag-padding-inline-md',
  '--rhombus-tag-padding-block-sm',
  // W2A nav list: item shape, icon gap and active state, the item / heading /
  // badge text styles, and the heading's case and colour.
  '--rhombus-nav-list-item-shape',
  '--rhombus-nav-list-item-gap',
  '--rhombus-nav-list-active-container-color',
  '--rhombus-nav-list-active-label-color',
  '--rhombus-nav-list-active-weight',
  '--rhombus-nav-list-item-size',
  '--rhombus-nav-list-item-line-height',
  '--rhombus-nav-list-item-weight',
  '--rhombus-nav-list-item-tracking',
  '--rhombus-nav-list-heading-size',
  '--rhombus-nav-list-heading-line-height',
  '--rhombus-nav-list-heading-weight',
  '--rhombus-nav-list-heading-tracking',
  '--rhombus-nav-list-heading-transform',
  '--rhombus-nav-list-heading-color',
  '--rhombus-nav-list-badge-size',
  '--rhombus-nav-list-badge-line-height',
  '--rhombus-nav-list-badge-weight',
  '--rhombus-nav-list-badge-tracking',
  // W2A segmented group label: completes its text style (the size is above).
  '--rhombus-segmented-group-label-line-height',
  '--rhombus-segmented-group-label-weight',
  '--rhombus-segmented-group-label-tracking',
  // W2A menu family: the text trigger's border, shape, gap, padding and label,
  // the icon trigger's size, and the selection list's group label.
  '--rhombus-menu-trigger-border-width',
  '--rhombus-menu-trigger-shape',
  '--rhombus-menu-trigger-icon-gap',
  '--rhombus-menu-trigger-padding-block',
  '--rhombus-menu-trigger-label-size',
  '--rhombus-menu-trigger-label-line-height',
  '--rhombus-menu-trigger-label-weight',
  '--rhombus-menu-trigger-label-tracking',
  '--rhombus-menu-icon-trigger-size',
  '--rhombus-selection-list-label-size',
  '--rhombus-selection-list-label-line-height',
  '--rhombus-selection-list-label-weight',
  '--rhombus-selection-list-label-tracking',
  '--rhombus-selection-list-label-transform',
  // W2A overlays: the dialog's title spacing, supporting text and action gap.
  '--rhombus-dialog-title-spacing',
  '--rhombus-dialog-supporting-text-size',
  '--rhombus-dialog-supporting-text-line-height',
  '--rhombus-dialog-supporting-text-weight',
  '--rhombus-dialog-supporting-text-tracking',
  '--rhombus-dialog-actions-gap',
  // W2A layout and status: the divider label, the empty state's heading and body,
  // and breadcrumb text.
  '--rhombus-divider-label-size',
  '--rhombus-divider-label-line-height',
  '--rhombus-divider-label-weight',
  '--rhombus-divider-label-tracking',
  '--rhombus-empty-state-icon-color',
  '--rhombus-empty-state-heading-size',
  '--rhombus-empty-state-heading-line-height',
  '--rhombus-empty-state-heading-weight',
  '--rhombus-empty-state-heading-tracking',
  '--rhombus-empty-state-body-size',
  '--rhombus-empty-state-body-line-height',
  '--rhombus-empty-state-body-weight',
  '--rhombus-empty-state-body-tracking',
  '--rhombus-breadcrumbs-text-size',
  '--rhombus-breadcrumbs-text-line-height',
  '--rhombus-breadcrumbs-text-weight',
  '--rhombus-breadcrumbs-text-tracking',
  // W2A accordion: the title, description and content text.
  '--rhombus-accordion-title-size',
  '--rhombus-accordion-title-line-height',
  '--rhombus-accordion-title-weight',
  '--rhombus-accordion-title-tracking',
  '--rhombus-accordion-description-size',
  '--rhombus-accordion-description-line-height',
  '--rhombus-accordion-description-weight',
  '--rhombus-accordion-description-tracking',
  '--rhombus-accordion-content-size',
  '--rhombus-accordion-content-line-height',
  '--rhombus-accordion-content-weight',
  '--rhombus-accordion-content-tracking',
] as const;

export type BaseTokenName = (typeof BASE)[number];

export interface ThemePack {
  name: string;
  values: Record<SemanticTokenName, string>;
}
