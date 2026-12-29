import { ChangeDetectionStrategy, Component, DOCUMENT, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router, RouterOutlet } from '@angular/router';
import type { Language } from './domain/content';
import { headFor } from './domain/head';
import { Book } from './state/book';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  template: `<a class="skip" [href]="here() + '#conteudo'" (click)="skip($event)">{{ book.words().skip }}</a><router-outlet />`,
})
export class App {
  protected readonly book = inject(Book);
  private readonly document = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly router = inject(Router);

  constructor() {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) this.dress(this.leaf(this.router.routerState.root));
    });
  }
  protected here(): string {
    return this.router.url.split('#')[0].slice(1);
  }
  protected skip(event: Event): void {
    event.preventDefault();
    const it = this.document.getElementById('conteudo');
    it?.focus();
  }
  private leaf(route: ActivatedRoute): ActivatedRoute {
    return route.firstChild ? this.leaf(route.firstChild) : route;
  }
  /** Title, language, description, picture and translations of each page. */
  private dress(route: ActivatedRoute): void {
    const { language, page } = route.snapshot.data as { language: Language; page: 'game' | 'resume' | 'missing' };
    this.book.language.set(language);
    const head = headFor(page, language);
    const root = this.document.documentElement;
    root.lang = this.book.words().lang;
    root.setAttribute('data-page', page);
    this.title.setTitle(head.title);
    for (const tag of head.meta) this.meta.updateTag(tag, tag.property ? `property="${tag.property}"` : `name="${tag.name}"`);
    this.document.head.querySelectorAll('[data-head]').forEach((it) => it.remove());
    for (const it of head.links) {
      const link = this.document.createElement('link');
      link.setAttribute('data-head', '');
      for (const [name, value] of Object.entries(it)) link.setAttribute(name, value);
      this.document.head.appendChild(link);
    }
    if (head.person) {
      const script = this.document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-head', '');
      script.textContent = JSON.stringify(head.person);
      this.document.head.appendChild(script);
    }
  }
}
