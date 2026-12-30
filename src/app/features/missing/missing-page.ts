import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Book } from '../../state/book';

@Component({
  selector: 'app-missing',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @let w = book.words();
    <main id="conteudo" tabindex="-1">
      <svg viewBox="0 0 600 160" aria-hidden="true"><path d="M-10 120C90 120 110 30 200 40s90 90 180 70" /><rect x="378" y="94" width="58" height="26" rx="6" /><rect x="436" y="102" width="44" height="10" rx="5" class="tip" /></svg>
      <h1>{{ w.missing.title }}</h1>
      <p>{{ w.missing.text }}</p>
      <p><a routerLink="/">{{ w.missing.back }}</a> <a routerLink="/perfil">{{ w.page.nav.profile }}</a> <a routerLink="/curriculo">{{ w.page.nav.cv }}</a></p>
      <p lang="en"><a routerLink="/en">Back to the start, in English</a> <a routerLink="/es" lang="es">Volver al principio, en español</a></p>
    </main>
  `,
  styles: `
    main { min-height: 100svh; display: flex; flex-direction: column; justify-content: center; padding: 2rem clamp(1.2rem, 8vw, 8rem); outline: none; }
    svg { width: min(34rem, 90%); overflow: visible; margin-left: calc(-1 * clamp(1.2rem, 8vw, 8rem)); }
    path { fill: none; stroke: #5fe0d2; stroke-width: 12; stroke-linecap: round; } rect { fill: #f4f8f9; } .tip { fill: #c9ccd2; }
    h1 { margin: 1rem 0 0.4rem; font: 640 clamp(1.8rem, 5vw, 3.8rem)/1.02 var(--sign); font-stretch: 114%; max-width: 14ch; text-wrap: balance; }
    p { font-size: 1.15rem; margin: 0.4rem 0; } a { color: #5fe0d2; margin-right: 1.4rem; display: inline-block; padding: 0.4rem 0; }
  `,
})
export class MissingPage { protected readonly book = inject(Book); }
