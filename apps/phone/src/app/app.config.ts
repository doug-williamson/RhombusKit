import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideRhombusIcons, provideRhombusProfile } from '@rhombuskit/core';
import { provideRhombusTheme } from '@rhombuskit/theme-engine';

const icon = (path: string) =>
  `<svg viewBox="0 0 24 24" fill="currentColor"><path d="${path}" /></svg>`;

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter([]),
    provideRhombusTheme(),
    provideRhombusProfile('m3'),
    // The app's own icons. The ones the kit draws by itself are not listed.
    provideRhombusIcons({
      touch: icon('M5 7h14a5 5 0 0 1 0 10H5A5 5 0 0 1 5 7z'),
      fields: icon('M3 6h18v12H3zM5 8v8h14V8z'),
      list: icon('M4 6h16v2H4zM4 11h16v2H4zM4 16h16v2H4z'),
      layers: icon('M12 3 22 9 12 15 2 9zM4.5 12.5 12 17l7.5-4.5L22 14l-10 6L2 14z'),
      dots: icon('M4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4z'),
      person: icon('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20v-2c0-2.7 5.3-4 8-4s8 1.3 8 4v2z'),
      add: icon('M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z'),
      star: icon('M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1z'),
      delete: icon('M6 8h12l-1 13H7zM9 3h6l1 2h4v2H4V5h4z'),
    }),
  ],
};
