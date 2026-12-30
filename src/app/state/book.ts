import { Injectable, computed, signal } from '@angular/core';
import type { Language, Words } from '../domain/content';
import { linkTo } from '../domain/head';
import { WORDS } from '../domain/words';

/** The language of the page. It comes from the address, never from a guess. */
@Injectable()
export class Book {
  readonly language = signal<Language>('pt');
  readonly words = computed(() => WORDS[this.language()]);
  say<T>(it: Words<T>): T {
    return it[this.language()];
  }
  readonly home = computed(() => linkTo('game', this.language()));
  readonly profile = computed(() => linkTo('profile', this.language()));
  readonly brief = computed(() => linkTo('brief', this.language()));
  readonly cv = computed(() => linkTo('cv', this.language()));
}
