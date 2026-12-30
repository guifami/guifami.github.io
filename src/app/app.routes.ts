import type { Routes } from '@angular/router';
import { LANGUAGES } from './domain/content';
import { PATHS, type PageName } from './domain/head';
import { GamePage } from './features/game/game-page';

const LAZY = {
  profile: () => import('./features/profile/profile-page').then((m) => m.ProfilePage),
  brief: () => import('./features/brief/brief-page').then((m) => m.BriefPage),
  cv: () => import('./features/cv/cv-page').then((m) => m.CvPage),
};
const missing = () => import('./features/missing/missing-page').then((m) => m.MissingPage);
const at = (page: PageName, language: (typeof LANGUAGES)[number]) => ({ path: PATHS[page][language].replace(/\/$/, ''), data: { language, page } });

export const routes: Routes = [
  ...LANGUAGES.map((l) => ({ ...at('game', l), pathMatch: 'full' as const, component: GamePage })),
  ...(['profile', 'brief', 'cv'] as const).flatMap((page) => LANGUAGES.map((l) => ({ ...at(page, l), loadComponent: LAZY[page] }))),
  { ...at('missing', 'pt'), loadComponent: missing },
  { ...at('missing', 'pt'), path: '**', loadComponent: missing },
];
