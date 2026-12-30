import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LANGUAGES } from '../../domain/content';
import { type PageName, linkTo } from '../../domain/head';
import { Book } from '../../state/book';

const NAMES = { pt: 'Português', en: 'English', es: 'Español' } as const;

/** The top of the pages to read: his name, the three pages, the game and the languages. */
@Component({
  selector: 'app-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    @let w = book.words();
    <header>
      <a class="who" [routerLink]="book.profile()">{{ w.name }}</a>
      <nav class="pages" [attr.aria-label]="w.name">
        @for (it of pages(); track it.id) {<a [routerLink]="it.path" [attr.aria-current]="it.id === page() ? 'page' : null">{{ w.page.nav[it.id] }}</a>}
      </nav>
      <nav class="langs" [attr.aria-label]="w.language">
        @for (it of languages(); track it.id) {<a [routerLink]="it.path" [attr.lang]="it.id" [attr.hreflang]="it.id" [attr.aria-label]="it.name" [attr.aria-current]="book.language() === it.id ? 'true' : null">{{ it.short }}</a>}
      </nav>
    </header>
  `,
  styleUrl: './bar.css',
})
export class Bar {
  protected readonly book = inject(Book);
  readonly page = input.required<PageName>();
  protected readonly pages = computed(() => (['profile', 'brief', 'cv', 'game'] as const).map((id) => ({ id, path: linkTo(id, this.book.language()) })));
  protected readonly languages = computed(() => LANGUAGES.map((id) => ({ id, short: id.toUpperCase(), name: `${id.toUpperCase()}, ${NAMES[id]}`, path: linkTo(this.page(), id) })));
}
