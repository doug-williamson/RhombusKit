/*
 * Public API surface of @rhombuskit/core/labs.
 *
 * Labs primitives are unstable: no semver guarantee, and nothing here is
 * re-exported from @rhombuskit/core. A primitive graduates to the main entry
 * with a `feat:` re-export once a consumer has adopted it.
 *
 * Labs code imports the kit only through the public `@rhombuskit/core` barrel,
 * never a relative path into `../src` (that would bundle a second copy).
 */
export { RhombusFabComponent, type FabColor, type FabSize } from './lib/fab/rhombus-fab.component';
export {
  RhombusIconToggleComponent,
  type IconToggleSize,
  type IconToggleVariant,
} from './lib/icon-toggle/rhombus-icon-toggle.component';
export { RhombusSearchBarComponent } from './lib/search-bar/rhombus-search-bar.component';
export {
  RhombusTopAppBarComponent,
  type TopAppBarScrollTarget,
  type TopAppBarVariant,
} from './lib/top-app-bar/rhombus-top-app-bar.component';
