import { appRoutes } from '../../showcase/src/app/app.routes';

/**
 * Every `/components/<slug>` page, derived from the showcase router config so
 * a new component page is captured the moment its route exists. The
 * `loadComponent` thunks are never called here, so importing the route table
 * pulls in no Angular code.
 */
export function componentSlugs(): string[] {
  const components = appRoutes.find((r) => r.path === 'components');
  const slugs = (components?.children ?? [])
    .map((r) => r.path ?? '')
    .filter((p) => p !== '');
  if (slugs.length < 40) {
    throw new Error(
      `showcase-vr: expected at least 40 component routes, found ${slugs.length}`,
    );
  }
  return slugs;
}
