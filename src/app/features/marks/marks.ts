import { ChangeDetectionStrategy, Component, ElementRef, inject, input, output, viewChild } from '@angular/core';
import { PLUG, looseAt, tallOf } from '../../domain/journey';
import type { Theater } from '../../ports/theater';
import { Book } from '../../state/book';
import { Game } from '../../state/game';

/** The longest pull that the plug asks for, in pixels. */
const HAUL = 190;

/** What the hand can touch, laid on top of the drawing: the loose plug of the cover. */
@Component({
  selector: 'app-marks',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './marks.html',
  styleUrl: './marks.css',
})
export class Marks {
  protected readonly book = inject(Book);
  protected readonly game = inject(Game);
  readonly started = input.required<boolean>();
  readonly plugged = output<void>();
  private readonly jack = viewChild<ElementRef<HTMLElement>>('jack');
  private drag: { x: number; y: number; to: readonly [number, number] } | null = null;
  /** From the plug to its socket, on the screen. */
  private way: readonly [number, number] = [80, 0];

  /** Called after each drawing. It only writes positions, and reads nothing from the page. */
  follow(theater: Theater, place: number): void {
    const jack = this.jack()?.nativeElement;
    if (!jack || place > 3) return;
    const pull = this.game.did('titulo', 'pull');
    const from = theater.point('titulo', looseAt(tallOf(innerWidth, innerHeight)));
    const to = theater.point('titulo', PLUG.in.at);
    if (!from || !to) return;
    this.way = [to.x - from.x, to.y - from.y];
    if (this.drag) this.drag.to = this.way;
    jack.style.visibility = 'visible';
    jack.style.transform = `translate3d(${from.x + (to.x - from.x) * pull}px, ${from.y + (to.y - from.y) * pull}px, 0)`;
  }

  protected grab(event: PointerEvent): void {
    event.preventDefault();
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    this.drag = { x: event.clientX, y: event.clientY, to: this.way };
  }
  protected pull(event: PointerEvent): void {
    if (!this.drag) return;
    // How far along the way to the socket the finger went. A short pull is enough.
    const { x, y, to: [dx, dy] } = this.drag;
    const far = Math.max(1, Math.hypot(dx, dy));
    const pull = Math.max(0, Math.min(1, ((event.clientX - x) * dx + (event.clientY - y) * dy) / far / Math.max(40, Math.min(HAUL, far))));
    this.game.act('titulo', 'pull', pull);
    if (pull >= 0.92) this.drop();
  }
  protected drop(): void {
    if (!this.drag) return;
    this.drag = null;
    if (this.game.did('titulo', 'pull') > 0.55) this.plugged.emit();
    else this.game.act('titulo', 'pull', 0);
  }
}
