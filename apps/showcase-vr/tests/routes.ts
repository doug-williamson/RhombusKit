import { appRoutes } from '../../showcase/src/app/app.routes';

/**
 * Every component and labs page, derived from the showcase router config so a new
 * page is compared the moment its route exists. The `loadComponent` thunks are
 * never called here, so importing the route table pulls in no Angular code.
 */
export function componentPages(): { name: string; path: string }[] {
  const pages = ['components', 'labs'].flatMap((section) =>
    (appRoutes.find((r) => r.path === section)?.children ?? [])
      .filter((r) => r.path && !r.redirectTo)
      .map((r) => ({
        name: section === 'labs' ? `labs-${r.path}` : r.path!,
        path: `${section}/${r.path}`,
      })),
  );
  if (pages.length < 40) {
    throw new Error(`showcase-vr: expected at least 40 component pages, found ${pages.length}`);
  }
  return pages;
}
