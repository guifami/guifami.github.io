import { Injectable, computed, signal } from '@angular/core';
import type { Language, Words } from '../domain/content';
import { WORDS } from '../domain/words';

/** The language of the page. It comes from the address, never from a guess. */
@Injectable()
export class Book {
  readonly language = signal<Language>('pt');
  readonly words = computed(() => WORDS[this.language()]);
  say<T>(it: Words<T>): T {
    return it[this.language()];
  }
  readonly home = computed(() => ({ pt: '/', en: '/en', es: '/es' })[this.language()]);
  readonly resume = computed(() => ({ pt: '/resumo', en: '/en/resume', es: '/es/resumen' })[this.language()]);
  readonly pdf = computed(() => `pdf/${{ pt: 'guilherme-ruiz-curriculo', en: 'guilherme-ruiz-resume', es: 'guilherme-ruiz-curriculum' }[this.language()]}.pdf`);
}
