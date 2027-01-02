import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { TitleStrategy, provideRouter } from '@angular/router';
import { provideRhombusDensity, provideRhombusIcons, provideRhombusProfile } from '@rhombuskit/core';
import { provideRhombusThemes } from '@rhombuskit/theme-engine';
import { appRoutes } from './app.routes';
import { COMMUNITY_REGISTERED_THEMES } from './pages/themes/community-themes';
import { SHOWCASE_ICONS } from './shared/icons';
import { RhombusTitleStrategy } from './shared/rhombus-title.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(appRoutes),
    { provide: TitleStrategy, useClass: RhombusTitleStrategy },
    // Register the community presets so the theme menu reflects them, mode/palette
    // switching works, and the choice persists across reload (Phase 5). Their CSS
    // is injected app-wide in AppComponent.
    provideRhombusThemes(...COMMUNITY_REGISTERED_THEMES),
    // No icon font here: what the kit doesn't draw, this does.
    provideRhombusIcons(SHOWCASE_ICONS),
    // Passing 'default' explicitly is documentation-by-example: the provider is
    // eager and writes through the injected DOCUMENT, so every prerendered page
    // now emits data-density="default" on <html> — the /density page reflects it
    // and the geometry baseline observes it.
    provideRhombusDensity('default'),
    // Material 3. index.html carries the same data-profile, so a page that isn't
    // prerendered has it before Angular starts.
    provideRhombusProfile('m3'),
  ],
};
