# @rhombuskit/tokens

The framework-agnostic design-token foundation for [RhombusKit](https://rhombuskit.online).

A three-tier token system — palette **primitives** → semantic **CONTRACT** names →
light/dark **theme packs** — emitted as CSS custom properties, SCSS, and TypeScript.
Every other RhombusKit package resolves its colours, shadows, radii, and fonts from
these tokens, so theming the contract re-themes the whole kit.

## Install

```sh
pnpm add @rhombuskit/tokens
```

No peer dependencies — this package is plain CSS/SCSS/TS.

## Usage

Use these tokens with React, Vue, Svelte, Tailwind, or a plain HTML file —
there's no framework coupling. For the CSS/SCSS paths, set the theme pack on your
root element (this is also your dark-mode switch):

```html
<html data-theme="rhombus-light"><!-- or "rhombus-dark" --></html>
```

**Global CSS** (no build step — works straight from a CDN):

```css
@import '@rhombuskit/tokens/css';
/* ...or, with no install at all: */
/* @import 'https://cdn.jsdelivr.net/npm/@rhombuskit/tokens/dist/css/theme-rhombus.css'; */
```

**SCSS** (recommended — load this first so downstream `@use`s can read the vars):

```scss
@use '@rhombuskit/tokens/scss' as tokens;

.my-surface {
  background: var(--surface-0);
  color: var(--text-primary);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}
```

**TypeScript** (the raw primitives + theme packs, e.g. for tooling):

```ts
import { tokens } from '@rhombuskit/tokens';

tokens.primitives['violet-600']; // '#7c3aed'
tokens.themes['rhombus-dark']['--surface-0'];
```

**Tailwind CSS v4** — map the contract onto Tailwind's colours with `@theme
inline` (the `inline` keyword keeps the `var()` live, so utilities re-theme with
`data-theme` automatically — no `dark:` variants needed):

```css
@import 'tailwindcss';
@import '@rhombuskit/tokens/css';

@theme inline {
  --color-surface: var(--surface-0);
  --color-body: var(--text-primary);
  --color-border: var(--border);
  --color-accent: var(--text-accent);
}
```

Subpath exports: `./css`, `./css/primitives`, `./css/contract`, `./scss`, `./scss/*`.

The density level blocks (`:root[data-density='compact'|'comfortable']`) ride inside
`./css/primitives` and `./scss/primitives` — there is no separate density subpath.

More framework recipes (React, Tailwind, vanilla JS) and a live, no-build demo:
**[rhombuskit.online/tokens](https://rhombuskit.online/tokens)**.

## Theming

The token **names** are a stable contract; the **values** are a theme. Light and dark
ship in the box, switched via the `data-theme` attribute on `<html>`. To register your
own theme pack or override values, see the
[Theming guide](https://github.com/doug-williamson/RhombusKit/blob/main/docs/theming.md).

## What's in the box

Beyond the 60 semantic CONTRACT tokens, the package publishes a set of **theme-independent
primitives** — values that are the same in every theme:

| family | count | names |
| --- | --- | --- |
| Type scale | 65 | `--type-<role>-{size,line-height,weight,tracking}` over the 15 M3 roles, 2 prominent weights, 3 weight constants |
| Spacing | 11 | `--space-0` … `--space-16` (4px grid) |
| Corner radius | 7 | `--radius-none` … `--radius-full` (the M3 corner ramp) |
| State layers | 4 | `--state-{hover,focus,pressed,dragged}-opacity` |
| Motion | 12 | `--motion-duration-*`, `--motion-ease-*` (incl. the M3 `standard-` / `emphasized-` `decelerate` / `accelerate` names) |
| Border width | 2 | `--border-width`, `--border-width-strong` |
| Density | 5 | `--control-height-*`, `--field-height`, `--row-height` |

Live specimens for all of these are at
[rhombuskit.online/foundations](https://rhombuskit.online/foundations).

### Base tier: M3 colour roles

A second tier of semantic names carries the Material 3 colour roles: `--primary-container`,
`--secondary`, `--tertiary` and their `on-*` / `-container` pairs, `--error-container`, the
five `--surface-container-*` steps, `--surface-dim` / `--surface-bright`,
`--on-surface-variant`, `--outline-variant`, the three `--inverse-*` roles and `--scrim`
(25 in all).

Unlike the CONTRACT, a theme pack doesn't have to define them:

- The two RhombusKit packs set every role explicitly. The values are tonal colours
  generated from the brand violet with Material's colour utilities.
- Any other pack gets a default derived from its own CONTRACT colours, for example
  `--surface-container: var(--surface-1)`. A few mix two of them with
  `color-mix(in oklab, …)`, which needs Safari 16.2+, Chrome 111+ or Firefox 113+.

The defaults sit in a zero-specificity `:where(:root, [data-theme])` block. That means:

- **Any pack value wins.** A pack's `[data-theme="…"]` block beats the defaults in either
  stylesheet order.
- **Scoped themes resolve locally.** A theme on a subtree (`<section data-theme="…">`)
  gets roles derived from that subtree's colours, not the page's.
- **Pin a role inside its scope.** A `:root { --surface-container: … }` override does
  not reach into a nested `[data-theme]` subtree. To pin a role everywhere, define it in
  the pack itself.

### Slot tokens

Components and the Angular Material bridge read a third group of base-tier names instead
of literal values:

- `--rhombus-sys-<role>`: one per Material system colour role, plus the brand and plain
  font families.
- `--rhombus-<component>-<slot>`: a component property that Material 3 restyles, such as
  `--rhombus-button-shape` or `--rhombus-dialog-headline-size`.

Their defaults are the Classic look's values, and [Material 3](#profiles-m3) sets its own.
Like the roles, a slot resolves where the base block declares it: on `<html>` and on every
`[data-theme]` element. Two consequences:

- **Overriding a slot.** A `:root { --rhombus-button-shape: … }` override restyles the
  page, but not inside a nested `[data-theme]` scope, and not under Material 3 (its
  block outranks `:root`). See [Overriding under a profile](#overriding-under-a-profile).
- **Retinting a subtree.** A slot whose default reads a CONTRACT colour (most
  `--rhombus-sys-*` roles, for example) takes that colour from the nearest `[data-theme]`
  element or `<html>`. A CONTRACT override on any other element, such as
  `.sidebar { --border: … }`, no longer reaches what reads the slot. To retint a subtree,
  give it a `data-theme` and put the overrides on that element:
  `<aside data-theme="rhombus-light" class="sidebar">`.

### Profiles: m3

`data-profile="m3"` on `<html>` switches on the Material 3 look. In Angular,
`provideRhombusProfile('m3')` from `@rhombuskit/core` sets it for you. Without it you get
Classic, the look RhombusKit started with, which is deprecated and goes in 2.0: see
[Moving from Classic](https://github.com/doug-williamson/RhombusKit/blob/main/docs/theming.md#moving-from-classic).

The slot and motion block ships with the base tier (also in `./css/primitives` and
`./scss/primitives`, so a bring-your-own pack gets it); the retint ships with the
RhombusKit packs. There is nothing extra to import:

- **Slots** take their M3 values: fully rounded buttons, a 4px field corner, a
  headline-small dialog title, inverse-surface tooltips, and so on.
- **Motion** takes M3's easing curves and duration steps.
- **The RhombusKit packs' neutrals and error red** are retinted to M3's roles: every
  neutral surface, line, text and container colour, and `--error`. The
  [Theming guide](https://github.com/doug-williamson/RhombusKit/blob/main/docs/theming.md#profiles)
  lists the names. A third-party pack keeps its own colours but still gets the slots and
  motion.

#### Overriding under a profile

Material 3's blocks outrank `:root` and the packs, so an override on either does not apply
to a value they set:

- **A slot or motion value.** Repeat the profile's selector, in a stylesheet loaded
  after the tokens CSS (the selectors tie, so order decides). Include the nested-scope
  half if you use scoped themes:

  ```css
  :root[data-profile='m3'],
  :root[data-profile='m3'] [data-theme] {
    --rhombus-button-shape: var(--radius-md);
  }
  ```

- **A colour the retint sets.** On the RhombusKit packs it also replaces any you
  customised with `[data-theme='rhombus-light'] { … }` or `:root { … }`. Restate
  them under the profile × theme selector, after the tokens CSS:
  `:root[data-profile='m3'][data-theme='rhombus-light'] { --bg: …; }` (add
  `:root[data-profile='m3'] [data-theme='rhombus-light']` for scoped themes).
- **Third-party packs** are not retinted, so their colours need nothing.

## Stability

Token CONTRACT **names** are covered by semver and CI-guarded (a snapshot diff is a
review event); generated **values** are not. The published **primitive** names above are
frozen append-only on the same terms, guarded by `primitives.snapshot.json`.

**Base-tier** names (`BaseTokenName`) are a second tier of semantic tokens: the package
supplies a default for every one, so a theme pack *may* override them but never has to.
Adding a base name is therefore not breaking for third-party packs. Their names are frozen
append-only too, guarded by `base.snapshot.json`.

> The `--radius-*` **values** were retuned to the Material 3 corner ramp. The names did not
> change, so this is not a breaking change under the policy above — but if you referenced a
> rung for its pixel value, see the migration table in the
> [Theming guide](https://github.com/doug-williamson/RhombusKit/blob/main/docs/theming.md#corner-radius).

See the
[versioning & semver policy](https://github.com/doug-williamson/RhombusKit/blob/main/README.md#versioning--stability).

## License

MIT

---

RhombusKit is a [Williamson Labs](https://www.williamsonlabsllc.com) project.
