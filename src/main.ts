import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';
import { stuck } from './app/infrastructure/fresh';

bootstrapApplication(App, appConfig).then(
  () => document.documentElement.setAttribute('data-awake', ''),
  (error) => {
    console.error(error);
    stuck();
  },
);
