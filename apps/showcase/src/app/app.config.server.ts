import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
import { provideServerRendering, RenderMode, withAppShell, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(
      withRoutes([{ path: '**', renderMode: RenderMode.Prerender }]),
      // Angular's page for an address that has none of its own. project.json has the
      // build write it to 404.html, the file a static host looks for.
      withAppShell(() => import('./pages/not-found/not-found-page.component')),
    ),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
