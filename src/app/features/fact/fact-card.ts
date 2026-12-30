import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BRANDS, brandOf } from '../../domain/brands';
import { type Fact, writeDate } from '../../domain/content';
import { MARKS } from '../../domain/themes';
import { FACTS, SKILLS, SOURCES } from '../../generated/content';
import { Book } from '../../state/book';
import { Brand } from '../brand/brand';
import { Repos } from '../repos/repos';
import { Paper } from './paper';
import { Video } from './video';

/** One fact, as a tag that hangs in the world. The same HTML is the document that everybody else reads. */
@Component({
  selector: 'app-fact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Brand, Video, NgOptimizedImage, RouterLink, Repos, Paper],
  templateUrl: './fact-card.html',
  styleUrl: './fact-card.css',
  host: { '[class.small]': 'fact().small', '[class.mine]': 'mine()', '[class.deed]': "fact().kind === 'career' || fact().kind === 'education'", '[style.--own]': 'fact().color ?? own()', '[style.--mark]': 'mark()' },
})
export class FactCard {
  protected readonly book = inject(Book);
  readonly fact = input.required<Fact>();
  protected readonly title = computed(() => this.book.say(this.fact().title));
  protected readonly short = computed(() => this.book.say(this.fact().short));
  protected readonly brand = computed(() => brandOf(this.fact()));
  protected readonly own = computed(() => { const id = this.brand(); return id ? BRANDS[id].color : null; });
  protected readonly mark = computed(() => { const id = this.brand(); return (this.fact().kind === 'career' && id && MARKS[id]) || null; });
  protected readonly points = computed(() => { const it = this.fact().points; return it ? this.book.say(it) : []; });
  protected readonly tech = computed(() => (this.fact().points ? SKILLS.filter((s) => s.group && this.fact().tech?.includes(s.id)) : []));
  protected readonly metric = computed(() => { const it = this.fact().metric; return it ? { value: this.book.say(it.value), label: this.book.say(it.label) } : null; });
  protected readonly detail = computed(() => { const it = this.fact().detail; return it ? this.book.say(it) : []; });
  /** The repository of this very site: its card is a sign, and the code is the only door. */
  protected readonly mine = computed(() => { const { site, repos } = this.fact(); return site ? null : (repos?.[0].name ?? null); });
  protected readonly paper = computed(() => { const it = this.fact().certificate; return it ? { ...it, label: this.book.say(it.label), alt: this.book.say(it.alt), note: it.note ? this.book.say(it.note) : '' } : null; });
  protected readonly date = computed(() => { const it = this.fact().date; return it ? writeDate(it, this.book.language()) : ''; });
  protected readonly videos = computed(() => (this.fact().videos ?? []).map((v) => ({ id: v.id, url: v.url, title: this.book.say(v.title) })));
  protected readonly sources = computed(() => this.fact().sources.map((id) => ({ name: this.book.say(SOURCES[id]), url: SOURCES[id].url })));
  protected readonly links = computed(() => (this.fact().links ?? []).map((l) => ({ url: l.url, label: this.book.say(l.label) })).filter((l) => !this.sources().some((s) => s.url === l.url)));
  protected readonly related = computed(() => FACTS.find((f) => f.id === this.fact().related));
}
