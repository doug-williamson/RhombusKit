import type { BaseTokenName } from '../types';

/**
 * Slot tokens: the base-tier names that components and the material-preset
 * bridge read instead of literals, so a profile can restyle them in one place.
 *
 * - `--rhombus-sys-<role>`: one per `--mat-sys-*` colour role (and the two font
 *   families) the bridge sets.
 * - `--rhombus-<component>-<slot>`: a component property that differs between
 *   profiles (a shape, a container colour, a text style).
 *
 * Every slot has a `classic` value, which is its base-tier default and equals
 * what rendered before the slot existed, so routing a consumer through it
 * changes nothing. A slot with an `m3` value is restyled by the m3 profile.
 */
export interface SlotDef {
  classic: string;
  m3?: string;
}

type SlotName = Extract<BaseTokenName, `--rhombus-${string}`>;

/** A text style's four properties, as `var()`s or literals. */
export interface TextSlotValues {
  size: string;
  lineHeight: string;
  weight: string;
  tracking: string;
}

const TEXT_PROPS = {
  size: 'size',
  lineHeight: 'line-height',
  weight: 'weight',
  tracking: 'tracking',
} as const satisfies Record<keyof TextSlotValues, string>;

type TextSlotName<P extends string> = `--rhombus-${P}-${(typeof TEXT_PROPS)[keyof TextSlotValues]}`;

/** One component slot, `--rhombus-<name>`. */
export function slot<N extends string>(name: N, classic: string, m3?: string): Record<`--rhombus-${N}`, SlotDef> {
  return { [`--rhombus-${name}`]: m3 === undefined ? { classic } : { classic, m3 } } as Record<`--rhombus-${N}`, SlotDef>;
}

/** One system slot, `--rhombus-sys-<role>`. */
function sys<R extends string>(role: R, classic: string, m3?: string): Record<`--rhombus-sys-${R}`, SlotDef> {
  return slot(`sys-${role}`, classic, m3);
}

/**
 * A text style as four slots, `--rhombus-<name>-{size,line-height,weight,tracking}`.
 * Classic keeps today's values; m3 reads the four `--type-<m3Role>-*` primitives.
 */
export function textSlot<P extends string>(
  name: P,
  classic: TextSlotValues,
  m3Role: string,
): Record<TextSlotName<P>, SlotDef> {
  const out: Record<string, SlotDef> = {};
  for (const key of Object.keys(TEXT_PROPS) as (keyof TextSlotValues)[]) {
    const prop = TEXT_PROPS[key];
    out[`--rhombus-${name}-${prop}`] = { classic: classic[key], m3: `var(--type-${m3Role}-${prop})` };
  }
  return out as Record<TextSlotName<P>, SlotDef>;
}

/**
 * System slots. Classic = the bridge's right-hand side before W1. The m3 column
 * maps each to its Material 3 role; roles with no base-tier name map to the
 * CONTRACT name the m3 profile retints (surface → `--bg`, on-surface →
 * `--text-primary`, outline → `--border-strong`). `sys-primary` /
 * `sys-on-primary` differ per theme, so the profile's theme blocks set them.
 *
 * The M3-only roles (tertiary, the extra surface steps, inverse, scrim) default
 * to the role itself: the bridge declares their `--mat-sys-*` names only under
 * the m3 profile, because declaring them in classic would replace the values
 * `mat.theme()` sets.
 */
const sysSlots = {
  ...sys('primary', 'var(--btn-primary-bg)'),
  ...sys('on-primary', 'var(--btn-primary-text)'),
  ...sys('primary-container', 'var(--surface-2)', 'var(--primary-container)'),
  ...sys('on-primary-container', 'var(--text-primary)', 'var(--on-primary-container)'),
  ...sys('secondary', 'var(--text-secondary)', 'var(--secondary)'),
  ...sys('on-secondary', 'var(--bg)', 'var(--on-secondary)'),
  ...sys('secondary-container', 'var(--surface-1)', 'var(--secondary-container)'),
  ...sys('on-secondary-container', 'var(--text-primary)', 'var(--on-secondary-container)'),
  ...sys('surface', 'var(--surface-0)', 'var(--bg)'),
  ...sys('on-surface', 'var(--text-primary)'),
  ...sys('surface-variant', 'var(--surface-1)', 'var(--surface-container-highest)'),
  ...sys('on-surface-variant', 'var(--text-secondary)', 'var(--on-surface-variant)'),
  ...sys('background', 'var(--bg)'),
  ...sys('surface-container', 'var(--surface-1)', 'var(--surface-container)'),
  ...sys('surface-container-high', 'var(--surface-2)', 'var(--surface-container-high)'),
  ...sys('outline', 'var(--border)', 'var(--border-strong)'),
  ...sys('outline-variant', 'var(--border)', 'var(--outline-variant)'),
  ...sys('error', 'var(--error)'),
  ...sys('error-container', 'var(--error-bg)', 'var(--error-container)'),
  ...sys('on-error', 'var(--bg)'),
  ...sys('on-error-container', 'var(--error)', 'var(--on-error-container)'),
  ...sys('shadow', 'var(--shadow-md)'),
  ...sys('secondary-fixed-dim', 'var(--focus-ring)'),
  ...sys('tertiary', 'var(--tertiary)'),
  ...sys('on-tertiary', 'var(--on-tertiary)'),
  ...sys('tertiary-container', 'var(--tertiary-container)'),
  ...sys('on-tertiary-container', 'var(--on-tertiary-container)'),
  ...sys('surface-container-lowest', 'var(--surface-container-lowest)'),
  ...sys('surface-container-low', 'var(--surface-container-low)'),
  ...sys('surface-container-highest', 'var(--surface-container-highest)'),
  ...sys('surface-dim', 'var(--surface-dim)'),
  ...sys('surface-bright', 'var(--surface-bright)'),
  ...sys('inverse-surface', 'var(--inverse-surface)'),
  ...sys('inverse-on-surface', 'var(--inverse-on-surface)'),
  ...sys('inverse-primary', 'var(--inverse-primary)'),
  ...sys('scrim', 'var(--scrim)'),
  ...sys('brand-family', 'var(--font-sans)'),
  ...sys('plain-family', 'var(--font-sans)'),
};

/**
 * Component slots. Classic = what the bridge and component SCSS render today;
 * m3 = the profile's value. Heights stay on the density-driven
 * `--control-height-*` primitives in both profiles, so density keeps working
 * under m3.
 */
const componentSlots = {
  ...slot('button-shape', 'var(--radius-sm)', 'var(--radius-full)'),
  ...slot('icon-button-shape', 'var(--radius-sm)', 'var(--radius-full)'),
  ...slot('field-shape', 'var(--radius-sm)', 'var(--radius-xs)'),
  ...slot('field-outline-color', 'var(--border)', 'var(--border-strong)'),
  ...slot('field-hover-outline-color', 'var(--border-strong)', 'var(--text-primary)'),
  ...slot('chip-shape', 'var(--radius-full)', 'var(--radius-sm)'),
  ...slot('chip-selected-shape', 'var(--rhombus-chip-shape)', 'var(--radius-full)'),
  ...slot('chip-height', 'var(--control-height-sm)', 'var(--control-height-sm)'),
  ...textSlot(
    'dialog-headline',
    {
      size: '1.125rem',
      lineHeight: 'var(--type-headline-small-line-height)',
      weight: '600',
      tracking: 'var(--type-headline-small-tracking)',
    },
    'headline-small',
  ),
  ...slot('dialog-container-color', 'var(--surface-0)', 'var(--surface-container-high)'),
  ...textSlot(
    'card-title',
    {
      size: 'var(--type-title-medium-size)',
      lineHeight: 'var(--type-title-medium-line-height)',
      weight: '600',
      tracking: 'var(--type-title-medium-tracking)',
    },
    'title-medium',
  ),
  ...slot('card-elevated-container-color', 'var(--surface-0)', 'var(--surface-container-low)'),
  ...slot('card-filled-container-color', 'var(--surface-1)', 'var(--surface-container-highest)'),
  ...slot('card-outline-color', 'var(--border)', 'var(--outline-variant)'),
  ...slot('tab-label-weight', 'var(--type-body-medium-weight)', 'var(--type-title-small-weight)'),
  ...slot('segmented-height', 'var(--control-height-md)', 'var(--control-height-md)'),
  ...slot('segmented-selected-container-color', 'var(--nav-active-bg)', 'var(--secondary-container)'),
  ...slot('segmented-selected-label-color', 'var(--nav-active-text)', 'var(--on-secondary-container)'),
  ...slot('tooltip-container-color', 'var(--tooltip-bg)', 'var(--inverse-surface)'),
  ...slot('tooltip-label-color', 'var(--tooltip-text)', 'var(--inverse-on-surface)'),
  ...slot('menu-container-color', 'var(--surface-0)', 'var(--surface-container)'),
  ...slot('progress-track-color', 'var(--surface-2)', 'var(--secondary-container)'),
  ...slot('divider-color', 'var(--border)', 'var(--outline-variant)'),
  // Button. M3 buttons don't lift on hover, and use Material's own disabled
  // colours (on-surface at 12% / 38%) instead of fading the whole button. The lg
  // button matches a text field's height (density-driven in both profiles). 13px
  // (sm label) is off the type ramp and 10px (lg block padding) off the grid, so
  // tokens own them; m3 takes the role / grid step.
  ...slot('button-hover-shadow', 'var(--shadow-sm)', 'none'),
  ...slot('button-disabled-opacity', '0.4', '1'),
  ...slot('button-height-lg', 'var(--control-height-lg)', 'var(--field-height)'),
  ...slot('button-label-size-sm', '0.8125rem', 'var(--type-label-large-size)'),
  ...slot('button-padding-block-lg', '0.625rem', 'var(--space-2)'),
  // A ghost icon button's glyph: the accent in classic, on-surface-variant in m3.
  ...slot('icon-button-color', 'var(--text-accent)', 'var(--on-surface-variant)'),
  // Bottom nav. The height is the items' min-height (classic: a 44px touch
  // target; m3: the 64px flexible bar, whose content centres, so the block
  // padding goes). The indicator slots style the pill (indicator="pill", and every
  // bar under m3, which has no colour-only state): m3 makes it a 64x32 --secondary
  // pill (R13: --secondary-container on surface-container is about 1.1:1). The
  // label never set its weight or tracking, so classic's are `initial` (they
  // inherit, as before); m3 takes label-medium.
  ...slot('bottom-nav-height', '2.75rem', '4rem'),
  ...slot('bottom-nav-container-color', 'var(--surface-1)', 'var(--surface-container)'),
  ...slot('bottom-nav-divider-width', 'var(--border-width)', '0'),
  ...slot('bottom-nav-item-gap', '0.125rem', 'var(--space-1)'),
  ...slot('bottom-nav-item-padding-block', '0.375rem', '0'),
  ...slot('bottom-nav-item-color', 'var(--text-secondary)', 'var(--on-surface-variant)'),
  ...slot('bottom-nav-active-color', 'var(--nav-active-text)', 'var(--secondary)'),
  ...slot('bottom-nav-indicator-color', 'var(--nav-active-bg)', 'var(--secondary)'),
  ...slot('bottom-nav-indicator-icon-color', 'var(--nav-active-text)', 'var(--on-secondary)'),
  ...slot('bottom-nav-indicator-padding-block', '0.125rem', 'var(--space-1)'),
  ...slot('bottom-nav-indicator-padding-inline', '0.875rem', 'var(--space-5)'),
  ...textSlot(
    'bottom-nav-label',
    { size: '0.6875rem', lineHeight: '1', weight: 'initial', tracking: 'initial' },
    'label-medium',
  ),
  // Sheet. m3 makes the bottom sheet M3's modal bottom sheet: 28px top corners,
  // at most 40rem wide (centred), a drag handle, surface-container-low, no
  // header divider, a title-large heading, 8px between action buttons. The handle is
  // rendered in both profiles and hidden in classic; its classic colour is the
  // classic analogue.
  ...slot('sheet-container-color', 'var(--surface-0)', 'var(--surface-container-low)'),
  ...slot('sheet-divider-width', 'var(--border-width)', '0'),
  ...slot('sheet-bottom-shape', '0', 'var(--radius-xl)'),
  ...slot('sheet-bottom-max-width', '100vw', '40rem'),
  ...slot('sheet-handle-display', 'none', 'block'),
  ...slot(
    'sheet-handle-color',
    'color-mix(in srgb, var(--text-secondary) 40%, transparent)',
    'color-mix(in srgb, var(--on-surface-variant) 40%, transparent)',
  ),
  ...textSlot(
    'sheet-title',
    { size: '1.125rem', lineHeight: '1.3', weight: '600', tracking: 'initial' },
    'title-large',
  ),
  ...slot('sheet-actions-gap', 'var(--space-3)', 'var(--space-2)'),
  // Page header. m3 drops the divider, tightens the bottom margin to space-4
  // and sets the title / description on headline-medium / body-large.
  // The description's classic weight and tracking are inherited today.
  ...slot('page-header-divider-width', 'var(--border-width)', '0'),
  ...slot('page-header-margin-bottom', 'var(--space-10)', 'var(--space-4)'),
  ...textSlot(
    'page-header-title',
    { size: '1.75rem', lineHeight: '1.2', weight: '600', tracking: '-0.025em' },
    'headline-medium',
  ),
  ...textSlot(
    'page-header-description',
    { size: '1rem', lineHeight: '1.6', weight: 'initial', tracking: 'initial' },
    'body-large',
  ),
  // Alert. m3 drops the severity stripe, takes the medium corner, sets the
  // title / message on title-small / body-medium, and paints error alerts in
  // the error-container pair. The title's 0.15rem gap is off the grid.
  ...slot('alert-shape', 'var(--radius-lg)', 'var(--radius-md)'),
  ...slot('alert-stripe-width', 'calc(var(--border-width) * 3)', '0'),
  ...slot('alert-error-container-color', 'var(--toast-error-bg)', 'var(--error-container)'),
  ...slot('alert-error-label-color', 'var(--toast-error-text)', 'var(--on-error-container)'),
  ...textSlot(
    'alert-text',
    { size: '0.875rem', lineHeight: '1.5', weight: 'initial', tracking: 'initial' },
    'body-medium',
  ),
  ...textSlot(
    'alert-title',
    { size: '0.875rem', lineHeight: '1.5', weight: '600', tracking: 'initial' },
    'title-small',
  ),
  ...slot('alert-title-spacing', '0.15rem', 'var(--space-1)'),
  // Segmented. m3 is M3's segmented button: a full pill outlined in the outline
  // role, on-surface labels, label-large text (13px, sm's label and the group
  // label's, is off the ramp). The 6px label gap and icon gap are off the grid.
  // The group label never set a line-height, so its classic one is `initial`.
  // The classic shape is what Material's corner-extra-large resolves to today.
  ...slot('segmented-shape', 'var(--radius-xl)', 'var(--radius-full)'),
  ...slot('segmented-label-color', 'var(--text-secondary)', 'var(--text-primary)'),
  ...slot('segmented-outline-color', 'var(--border)', 'var(--border-strong)'),
  ...slot('segmented-label-size-sm', '0.8125rem', 'var(--type-label-large-size)'),
  ...textSlot('segmented-group-label', { size: '0.8125rem', lineHeight: 'initial', weight: '500', tracking: 'initial' }, 'label-large'),
  ...slot('segmented-group-label-spacing', '0.375rem', 'var(--space-2)'),
  ...slot('segmented-icon-gap', '0.375rem', 'var(--space-2)'),
  // Tag. m3 sets the labels on label-medium / label-small (weight 500, not 600,
  // and a 16px line instead of 1); the off-grid paddings (10px md inline, 2px sm
  // block) take the nearest grid step that keeps the pill compact.
  ...textSlot('tag-label-md', { size: '0.75rem', lineHeight: '1', weight: '600', tracking: 'initial' }, 'label-medium'),
  ...textSlot('tag-label-sm', { size: '0.6875rem', lineHeight: '1', weight: '600', tracking: 'initial' }, 'label-small'),
  ...slot('tag-padding-inline-md', '0.625rem', 'var(--space-3)'),
  ...slot('tag-padding-block-sm', '0.125rem', '0'),
  // Nav list. m3 is M3's navigation drawer: full-pill items on label-large with
  // the secondary-container active pair (no bold), a 12px icon gap, label-small
  // count badges. Its section headings are M3's too, sentence-case title-small. That
  // is the items' label-large by another name (14px/20px/500), so they take the accent
  // colour as well, or they would read as one more row to click. A part the component
  // never set is `initial` in classic: the slot is then invalid, so the property
  // inherits exactly as before. Items and headings can be <button>s, whose UA (or a
  // host reset) gave those parts, so the component declares them under m3 only.
  ...slot('nav-list-item-shape', 'var(--radius-md)', 'var(--radius-full)'),
  ...slot('nav-list-item-gap', '0.625rem', 'var(--space-3)'),
  ...slot('nav-list-active-container-color', 'var(--nav-active-bg)', 'var(--secondary-container)'),
  ...slot('nav-list-active-label-color', 'var(--nav-active-text)', 'var(--on-secondary-container)'),
  ...slot('nav-list-active-weight', '600', 'var(--type-label-large-weight)'),
  ...textSlot('nav-list-item', { size: '0.875rem', lineHeight: '1.25', weight: 'initial', tracking: 'initial' }, 'label-large'),
  ...textSlot('nav-list-heading', { size: '0.6875rem', lineHeight: 'initial', weight: '600', tracking: '0.08em' }, 'title-small'),
  ...slot('nav-list-heading-transform', 'uppercase', 'none'),
  ...slot('nav-list-heading-color', 'var(--text-secondary)', 'var(--text-accent)'),
  ...textSlot('nav-list-badge', { size: '0.6875rem', lineHeight: '1', weight: '600', tracking: 'initial' }, 'label-small'),
  // Menu. m3 makes the text trigger an M3 text button: borderless, a full pill,
  // label-large, and block padding that centres the label in a control-height-md
  // box (density-driven). The trigger is a <button> whose line-height, weight and
  // tracking came from the UA (or a host reset), so classic declares none of them
  // (`initial`; set under m3 only). The icon trigger takes M3's 40px icon button.
  ...slot('menu-trigger-border-width', 'var(--border-width)', '0'),
  ...slot('menu-trigger-shape', 'var(--radius-lg)', 'var(--radius-full)'),
  ...slot('menu-trigger-icon-gap', '0.375rem', 'var(--space-2)'),
  ...slot(
    'menu-trigger-padding-block',
    '0.4rem',
    'calc((var(--control-height-md) - var(--type-label-large-line-height)) / 2)',
  ),
  ...textSlot('menu-trigger-label', { size: '0.875rem', lineHeight: 'initial', weight: 'initial', tracking: 'initial' }, 'label-large'),
  ...slot('menu-icon-trigger-size', '2.25rem', 'var(--control-height-md)'),
  // Selection list. m3 sets the group label as a sentence-case title-small
  // heading; its line-height was never set, so classic's is `initial`.
  ...textSlot('selection-list-label', { size: '0.8125rem', lineHeight: 'initial', weight: '600', tracking: '0.02em' }, 'title-small'),
  ...slot('selection-list-label-transform', 'uppercase', 'none'),
  // Dialog. m3 follows the M3 dialog: 16px from headline to supporting text, a
  // body-medium supporting text, and 8px between action buttons. The supporting
  // text's weight and tracking were inherited, so classic's are `initial`.
  ...slot('dialog-title-spacing', 'var(--space-3)', 'var(--space-4)'),
  ...textSlot('dialog-supporting-text', { size: '0.875rem', lineHeight: '1.6', weight: 'initial', tracking: 'initial' }, 'body-medium'),
  ...slot('dialog-actions-gap', 'var(--space-3)', 'var(--space-2)'),
  // Layout and status. m3 sets the labelled divider's label as label-medium, the
  // empty state's heading and body as title-small / body-medium, and breadcrumbs
  // as body-medium. A line-height, weight or tracking a component never set is
  // `initial` in classic (inherited, as before).
  ...textSlot('divider-label', { size: '0.8125rem', lineHeight: '1', weight: '500', tracking: 'initial' }, 'label-medium'),
  ...slot('empty-state-icon-color', 'var(--text-disabled)', 'var(--on-surface-variant)'),
  ...textSlot('empty-state-heading', { size: '0.875rem', lineHeight: 'initial', weight: '500', tracking: 'initial' }, 'title-small'),
  ...textSlot('empty-state-body', { size: '0.8125rem', lineHeight: '1.5', weight: 'initial', tracking: 'initial' }, 'body-medium'),
  ...textSlot('breadcrumbs-text', { size: '0.875rem', lineHeight: 'initial', weight: 'initial', tracking: 'initial' }, 'body-medium'),
  // Accordion. m3 sets Material's expansion-panel roles: a title-medium title, a
  // body-medium description and body-large content. The trigger inherits its font,
  // so any part the component never set is `initial` (inherits).
  ...textSlot('accordion-title', { size: 'initial', lineHeight: 'initial', weight: '600', tracking: 'initial' }, 'title-medium'),
  ...textSlot('accordion-description', { size: '0.8125rem', lineHeight: 'initial', weight: 'initial', tracking: 'initial' }, 'body-medium'),
  ...textSlot('accordion-content', { size: 'initial', lineHeight: '1.6', weight: 'initial', tracking: 'initial' }, 'body-large'),
};

/** Every slot, keyed by its full custom-property name. */
export const slotDefs: Record<SlotName, SlotDef> = { ...sysSlots, ...componentSlots };

/** Base-tier defaults for the slots: their classic values. */
export const slotDefaults = Object.fromEntries(
  Object.entries(slotDefs).map(([name, def]) => [name, def.classic]),
) as Record<SlotName, string>;

/** The m3 profile's value for every slot it restyles. */
export const slotM3 = Object.fromEntries(
  Object.entries(slotDefs).flatMap(([name, def]) => (def.m3 === undefined ? [] : [[name, def.m3]])),
) as Partial<Record<BaseTokenName, string>>;
