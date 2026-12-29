import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LANGUAGES } from '../../domain/content';
import { PATHS } from '../../domain/head';
import type { PhaseId } from '../../domain/journey';
import { Book } from '../../state/book';
import { Game } from '../../state/game';

/** Setlist, sound and résumé. Nothing else is always on the screen. */
@Component({
  selector: 'app-hud',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  templateUrl: './hud.html',
  styleUrl: './hud.css',
})
export class Hud {
  protected readonly book = inject(Book);
  protected readonly game = inject(Game);
  readonly playing = input.required<boolean>();
  readonly read = output<void>();
  readonly play = output<void>();
  private readonly list = viewChild.required<ElementRef<HTMLDialogElement>>('list');
  protected readonly phases = computed(() => (this.playing() ? this.game.road.phases() : (Object.keys(this.book.words().phases) as PhaseId[]).filter((p) => p !== 'titulo')));
  protected readonly along = computed(() => this.game.place() / this.game.road.length);
  protected readonly languages = LANGUAGES.map((id) => ({ id, path: '/' + PATHS.game[id].replace(/\/$/, ''), name: { pt: 'Português', en: 'English', es: 'Español' }[id] }));

  protected open(): void { this.list().nativeElement.showModal(); }
  protected close(): void { this.list().nativeElement.close(); }
  protected outside(event: MouseEvent): void { if (event.target === this.list().nativeElement) this.close(); }
  protected go(event: Event, phase: PhaseId): void {
    this.close();
    if (!this.playing()) return;
    event.preventDefault();
    this.game.goTo(this.game.road.startOf(phase) + (phase === 'titulo' ? 0 : 2.5));
  }
}
