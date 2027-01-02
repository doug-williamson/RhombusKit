# @rhombuskit/core

The Angular component library at the heart of [RhombusKit](https://rhombuskit.online).

Standalone, signal-based, `OnPush` Angular 21 components — thin, themeable wrappers over
Angular Material plus a few bespoke pieces — all styled through the
[RhombusKit token contract](https://www.npmjs.com/package/@rhombuskit/tokens) and built
to **WCAG 2.1 AA** (axe-checked in CI, contrast verified in both themes).

Buttons, cards, badges, chips, form fields (input/textarea/select), checkbox, radio,
switch, tabs, menu, breadcrumbs, pagination, data table, dialog, tooltip, toast, alert,
avatar, spinner/progress, app shell, and more.

## Install

```sh
pnpm add @rhombuskit/core @rhombuskit/material-preset
```

`@rhombuskit/tokens` and `@rhombuskit/theme-engine` come along as dependencies; add
`@rhombuskit/material-preset` for the Material → token bridge. Peer dependencies:
`@angular/{core,common,cdk,forms,material,router}@^21` and `rxjs@^7.8`.
`highlight.js@^11` is an **optional** peer (only `<rhombus-code-block>` uses it).

## Setup

**1. Global styles** (`styles.scss`) — order matters:

```scss
@use '@rhombuskit/tokens/scss' as tokens;             // CONTRACT custom properties
@use '@rhombuskit/material-preset/scss' as preset;    // Material → token bridge
@use '@rhombuskit/core/scss' as core;                 // directive/component globals

// Opt in to the Material bridge on the element that carries data-theme (v1.9+).
:root {
  @include preset.material-bridge();
}
```

Your own component styles can use the same type and spacing helpers the kit
uses. Unknown roles, steps or text slots fail the build:

```scss
@use '@rhombuskit/core/scss/type';
@use '@rhombuskit/core/scss/space';

.my-card__title {
  @include type.type(title-medium);       // size, line-height, weight, tracking
  padding: space.space(2) space.space(4); // the 4px grid: space(4) is 16px
}
```

**2. Providers** (`app.config.ts`):

```ts
import { provideRhombusIcons, provideRhombusProfile } from '@rhombuskit/core';
import { provideRhombusTheme } from '@rhombuskit/theme-engine';
// import { provideRhombusDensity } from '@rhombuskit/core';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRhombusTheme(), // defaults to rhombus-light / rhombus-dark / system
    provideRhombusProfile('m3'), // Material 3 shapes, type, motion and greys
    provideRhombusIcons({}), // your inline-SVG icon set (built-in glyphs are pre-seeded)
    // Optional app-wide density (compact | default | comfortable). Needs the
    // Material bridge above for Material-backed controls; register it here in
    // bootstrapApplication — route-level registration is ignored (warns in dev).
    // provideRhombusDensity('compact'),
  ],
};
```

That is exactly what `ng add @rhombuskit/core` wires. An app that leaves out
`provideRhombusProfile('m3')` gets **Classic**, the look RhombusKit started with.
Classic is deprecated and goes in 2.0: see
[Moving from Classic](https://github.com/doug-williamson/RhombusKit/blob/main/docs/theming.md#moving-from-classic).

RhombusKit needs **no
animations provider**: every transition is a CSS transition driven by the
motion tokens, `@angular/animations` is not a peer dependency, and Angular
Material 21 does not require it either.

**3. Flash-free theme** — drop `THEME_INIT_SCRIPT` into `<head>` (see
[@rhombuskit/theme-engine](https://www.npmjs.com/package/@rhombuskit/theme-engine)).

## Usage

Components are standalone — import the ones you use:

```ts
import { RhombusButtonComponent, RhombusInputComponent } from '@rhombuskit/core';
```

```html
<rhombus-button variant="primary" leadingIcon="edit">Edit post</rhombus-button>

<rhombus-input label="Email" type="email" [control]="email">
  <span rhombusError>Enter a valid email.</span>
</rhombus-input>
```

Form components are reactive-forms-first: pass a `FormControl` via `[control]`.

## Reference

The **live showcase at [rhombuskit.online](https://rhombuskit.online)** is the
component reference — every component has a page with variants, states, and
accessibility notes. The CI-guarded **public-surface contract** (every export with its
signatures) lives in
[`etc/core.api.md`](https://github.com/doug-williamson/RhombusKit/blob/main/etc/core.api.md).

For theming and custom themes, see the
[Theming guide](https://github.com/doug-williamson/RhombusKit/blob/main/docs/theming.md).

## Stability

Named exports, public input/output names, component selectors, and SCSS subpath exports
are covered by semver. See the
[versioning & semver policy](https://github.com/doug-williamson/RhombusKit/blob/main/README.md#versioning--stability).

## Labs

`@rhombuskit/core/labs` is a secondary entry point for primitives that are still
being proven in a consumer app:

```ts
import { … } from '@rhombuskit/core/labs';
```

Labs is **not covered by semver**: anything in it can change or go in any release.
Nothing in it is re-exported from `@rhombuskit/core`. A labs primitive graduates
to the main entry, with a `feat:` re-export, once a consumer has adopted it; its
labs export then goes in a later release. The labs surface is still snapshotted
in [`etc/core-labs.api.md`](https://github.com/doug-williamson/RhombusKit/blob/main/etc/core-labs.api.md),
so changes to it are visible in review.

## License

MIT

---

RhombusKit is a [Williamson Labs](https://www.williamsonlabsllc.com) project.
