import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { type Finding, compare } from '../../domain/vacancy';
import { FACTS, SKILLS } from '../../generated/content';
import { Book } from '../../state/book';

@Component({
  selector: 'app-vacancy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let w = book.words().vacancy;
    <section aria-labelledby="v">
      <h2 id="v">{{ w.title }}</h2>
      <p id="v-hint">{{ w.hint }}</p>
      <form (submit)="run($event, box.value)">
        <label for="v-box">{{ w.field }}</label>
        <textarea #box id="v-box" rows="7" maxlength="40000" aria-describedby="v-hint" spellcheck="false"></textarea>
        <button type="submit">{{ w.run }}</button>
      </form>
      <div role="status">
        @if (found(); as all) {
          @if (all.length) {
            @for (kind of kinds; track kind) {
              <h3 [class]="kind">{{ w[kind] }}</h3>
              <ul>
                @for (it of lists()[kind]; track it.name.pt) {
                  <li><b>{{ book.say(it.name) }}</b>@if (it.evidence.length) {<span>. {{ w.evidence }}: @for (e of it.evidence; track $index; let last = $last) {{{ book.say(e) }}{{ last ? '' : ', ' }}}</span>}</li>
                } @empty {<li class="none">{{ w.none }}</li>}
              </ul>
            }
          } @else {<p>{{ w.empty }}</p>}
        }
      </div>
    </section>
  `,
  styles: `
    h2 { margin: 0 0 0.4rem; font: 660 1.4rem/1.1 var(--sign); font-stretch: 110%; }
    p { margin: 0 0 0.8rem; max-width: 60ch; }
    form { display: grid; gap: 0.5rem; justify-items: start; }
    label { font-weight: 650; }
    textarea { width: 100%; padding: 0.7rem 0.8rem; border: 2px solid #57606c; border-radius: 0.55rem; background: #fff; color: #10293a; resize: vertical; }
    button { min-height: 2.75rem; padding: 0 1.3rem; border: 0; border-radius: 0.55rem; background: #10293a; color: #f4f8f9; font-weight: 700; cursor: pointer; }
    h3 { margin: 1.3rem 0 0.3rem; font: 800 1.2rem/1.1 var(--sign); } .met { color: #1d6b34; } .partial { color: #8a4b00; } .missing { color: #b3170c; }
    ul { margin: 0; padding-left: 1.1rem; } li + li { margin-top: 0.2rem; } .none { list-style: none; margin-left: -1.1rem; color: #4d5560; }
  `,
})
export class Vacancy {
  protected readonly book = inject(Book);
  protected readonly kinds = ['met', 'partial', 'missing'] as const;
  protected readonly found = signal<Finding[] | null>(null);
  protected readonly lists = computed(() => Object.groupBy(this.found() ?? [], (f) => f.kind));
  protected run(event: Event, text: string): void {
    event.preventDefault();
    this.found.set(compare(text, FACTS, SKILLS));
  }
}
