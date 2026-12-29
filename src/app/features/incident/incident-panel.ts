import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { BROKEN, type Incident, STARTS, type Start, TRAIL, advance, approve, begin, finding, lookAgain, trouble } from '../../domain/incident';
import { Book } from '../../state/book';
import { Game } from '../../state/game';

/** The boss of the way. The visitor decides where the AI begins, and nothing is fixed without a person. */
@Component({
  selector: 'app-incident',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let w = book.words().incident;
    @let it = incident();
    <div aria-live="polite">
      @switch (it.stage) {
        @case ('broken') {
          <p class="ask">{{ w.alarm }}</p>
          <div class="ways">@for (start of starts; track start) {<button type="button" (click)="go(start)">{{ w.starts[start] }}</button>}</div>
        }
        @case ('fixed') { <p class="ask">{{ w.done }}</p><button type="button" class="quiet" (click)="set(broken)">{{ w.replay }}</button> }
        @default {
          <p class="ask">{{ it.asked && it.stage === 'found' ? w.again : w.trail }}</p>
          <ol>
            @for (service of it.route.slice(0, it.seen); track service) {
              <li [class]="finding(service)"><b>{{ w.services[service] }}</b> {{ w[finding(service)] }}</li>
            }
          </ol>
          @if (it.stage === 'found') {
            <p>{{ w.fix }}</p>
            <div class="ways"><button type="button" (click)="set(approve(it))">{{ w.approve }}</button><button type="button" class="quiet" (click)="again()">{{ w.refuse }}</button></div>
          }
        }
      }
    </div>
    <p class="note">{{ w.note }}</p>
  `,
  styleUrl: './incident-panel.css',
})
export class IncidentPanel {
  protected readonly book = inject(Book);
  private readonly game = inject(Game);
  protected readonly starts = STARTS;
  protected readonly broken = BROKEN;
  protected readonly finding = finding;
  protected readonly approve = approve;
  protected readonly incident = signal<Incident>(BROKEN);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    effect(() => {
      const it = this.incident();
      untracked(() => {
        this.game.act('pix', 'fixed', it.stage === 'fixed' ? 1 : 0);
        this.game.act('pix', 'trouble', trouble(it));
        this.game.act('pix', 'at', it.seen ? TRAIL.indexOf(it.route[it.seen - 1]) + 1 : 0);
      });
    });
  }
  protected set(it: Incident): void {
    clearTimeout(this.timer);
    this.incident.set(it);
  }
  protected go(start: Start): void {
    this.set(begin(start));
    this.walk();
  }
  protected again(): void {
    this.set(lookAgain(this.incident()));
    this.walk();
  }
  private walk(): void {
    this.timer = setTimeout(() => {
      this.incident.update(advance);
      if (this.incident().stage === 'tracing') this.walk();
    }, 850);
  }
}
