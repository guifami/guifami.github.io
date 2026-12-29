import { type ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection } from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { BrowserKeeper } from './infrastructure/browser-keeper';
import { LazyTheater } from './infrastructure/lazy-theater';
import { WebSound } from './infrastructure/web-sound';
import { Keeper } from './ports/keeper';
import { Sound } from './ports/sound';
import { Theater } from './ports/theater';
import { Book } from './state/book';
import { Game } from './state/game';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideClientHydration(),
    provideRouter(routes),
    { provide: Keeper, useClass: BrowserKeeper },
    { provide: Sound, useClass: WebSound },
    { provide: Theater, useClass: LazyTheater },
    Book,
    Game,
  ],
};
