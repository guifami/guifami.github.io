import type { Routes } from '@angular/router';
import type { Language } from './domain/content';
import { GamePage } from './features/game/game-page';

const resume = () => import('./features/resume/resume-page').then((m) => m.ResumePage);
const missing = () => import('./features/missing/missing-page').then((m) => m.MissingPage);
const say = (language: Language, page: 'game' | 'resume' | 'missing') => ({ language, page });

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: GamePage, data: say('pt', 'game') },
  { path: 'en', component: GamePage, data: say('en', 'game') },
  { path: 'es', component: GamePage, data: say('es', 'game') },
  { path: 'resumo', loadComponent: resume, data: say('pt', 'resume') },
  { path: 'en/resume', loadComponent: resume, data: say('en', 'resume') },
  { path: 'es/resumen', loadComponent: resume, data: say('es', 'resume') },
  { path: '404', loadComponent: missing, data: say('pt', 'missing') },
  { path: '**', loadComponent: missing, data: say('pt', 'missing') },
];
