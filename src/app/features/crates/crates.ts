import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CRATES } from '../../generated/content';
import { Book } from '../../state/book';
import { Repos } from '../repos/repos';

const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** The other repositories, in crates. What the visitor types only filters: it is never shown as anything but text. */
@Component({
  selector: 'app-crates',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Repos],
  template: `
    @let w = book.words();
    <form (submit)="$event.preventDefault()">
      <label><span>{{ w.crates.search }}</span><input type="search" autocomplete="off" [value]="text()" (input)="text.set($any($event.target).value)" /></label>
      <label><span class="sr">{{ w.crates.all }}</span>
        <select (change)="language.set($any($event.target).value)">
          <option value="">{{ w.crates.all }}</option>
          @for (it of languages; track it) {<option [value]="it">{{ it }}</option>}
        </select>
      </label>
    </form>
    <p class="count" role="status">{{ found().length ? w.crates.found(found().length) : w.crates.none }}</p>
    <ul>
      @for (crate of found(); track crate.repo) {
        <li [class.first]="crate.highlight">
          <h4>{{ crate.name }}</h4>
          <span class="spine">{{ crate.language }}, {{ crate.year }}@if (crate.highlight) {<b>. {{ w.crates.highlight }}</b>}</span>
          <p>{{ book.say(crate.about) }}</p>
          <app-repos [repos]="[{ name: crate.repo, side: crate.side }]" [of]="crate.name" />
          @if (crate.site) {<p class="doors"><a [href]="crate.site" target="_blank" rel="noopener">{{ w.open }}<span class="sr">: {{ crate.name }}, {{ w.newTab }}</span></a></p>}
        </li>
      }
    </ul>
  `,
  styleUrl: './crates.css',
})
export class Crates {
  protected readonly book = inject(Book);
  protected readonly text = signal('');
  protected readonly language = signal('');
  protected readonly languages = [...new Set(CRATES.map((c) => c.language))].sort();
  protected readonly found = computed(() => {
    const words = plain(this.text()).split(/\s+/).filter(Boolean);
    return CRATES.filter((c) => !this.language() || c.language === this.language())
      .filter((c) => { const all = plain([c.name, c.repo, c.language, c.year, ...c.tech, this.book.words().sides[c.side], this.book.say(c.about)].join(' ')); return words.every((w) => all.includes(w)); })
      .toSorted((a, b) => Number(!!b.highlight) - Number(!!a.highlight));
  });
}
