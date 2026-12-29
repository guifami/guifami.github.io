import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output, signal, viewChild, viewChildren } from '@angular/core';
import type { SetId } from '../../domain/journey';
import { PLUG } from '../../domain/journey';
import { PICKS, SOURCES } from '../../generated/content';
import type { Theater } from '../../ports/theater';
import { Book } from '../../state/book';
import { Game } from '../../state/game';

/** From how far something of the world can be touched. */
const REACH = 7;
/** The longest pull that the plug asks for, in pixels. */
const HAUL = 190;
interface Mark { id: string; set: SetId; at: readonly [number, number, number] }

/** What the hand can touch, laid on top of the drawing: the loose plug and the hidden picks. */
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
  private readonly spots = viewChildren<ElementRef<HTMLElement>>('spot');
  private readonly jack = viewChild<ElementRef<HTMLElement>>('jack');
  private readonly all: readonly (Mark & { place: number })[] = PICKS.map((p) => ({ id: p.id, set: p.set, at: [p.x, p.y, 0.1] as const, place: this.game.road.of(p.set, p.x) }));
  protected readonly shown = computed(() => this.all.filter((m) => Math.abs(m.place - this.game.place()) < REACH && !this.game.picks().includes(m.id)));
  protected readonly told = signal<(typeof PICKS)[number] | null>(null);
  protected readonly toldSource = computed(() => { const it = this.told(); return it ? SOURCES[it.source] : null; });
  private hush?: ReturnType<typeof setTimeout>;
  private drag: { x: number; y: number; to: readonly [number, number] } | null = null;
  /** From the plug to the amplifier, on the screen. */
  private way: readonly [number, number] = [80, 0];

  /** Called after each drawing. It only writes positions, and reads nothing from the page. */
  follow(theater: Theater, place: number): void {
    const shown = this.shown();
    this.spots().forEach((spot, i) => {
      const mark = shown[i];
      const p = mark && theater.point(mark.set, mark.at);
      // While its scene is on the way, there is no place for it.
      spot.nativeElement.style.visibility = p ? 'visible' : 'hidden';
      if (p) spot.nativeElement.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
    });
    const jack = this.jack()?.nativeElement;
    if (!jack || place > 3) return;
    const pull = this.game.did('titulo', 'pull');
    const from = theater.point('titulo', PLUG.loose);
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
    // How far along the way to the amplifier the finger went. On a phone the amplifier is almost out of the picture, so a short pull is enough.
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
  protected touch(mark: Mark): void {
    this.game.take(mark.id);
    this.told.set(PICKS.find((p) => p.id === mark.id)!);
    clearTimeout(this.hush);
    this.hush = setTimeout(() => this.told.set(null), 9000);
  }
}
