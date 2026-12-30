import { DOCUMENT, DestroyRef, Injectable, inject } from '@angular/core';
import { Game } from '../../state/game';

/** Metres per second with a key held down. */
const PACE = 3.6;
/** The same, for who pressed twice and kept it held. */
const RUN = 6.4;
/** Two presses closer than this, in milliseconds, are one gesture. */
const TWICE = 320;
const FORWARD = new Set(['ArrowRight', 'KeyD']);
const BACK = new Set(['ArrowLeft', 'KeyA']);

/** Keys, finger and gamepad. All of them only scroll the page: the browser is still the owner of the scroll. */
@Injectable()
export class Controls {
  private readonly document = inject(DOCUMENT);
  private readonly game = inject(Game);
  private readonly held = new Set<string>();
  private readonly end = new AbortController();
  private drag: { x: number; y: number; id: number; side: boolean } | null = null;
  private fling = 0;
  private rest = 0;
  private aim: number | null = null;
  /** The last key that went down, and when: the second time in a row makes everybody run. */
  private tap = { code: '', at: -Infinity };
  private runs = false;
  private speed = PACE;
  private pressed = false;
  private touch: (what: string) => void = () => undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.end.abort());
  }

  listen(touch: (what: string) => void): void {
    this.touch = touch;
    const { document } = this;
    const { signal } = this.end;
    const busy = (target: EventTarget | null) => target instanceof HTMLElement && !!target.closest('input, textarea, select, dialog, [role=slider]');
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || busy(e.target)) return;
      if (FORWARD.has(e.code) || BACK.has(e.code)) {
        if (!e.repeat && !this.held.has(e.code)) {
          this.runs = this.tap.code === e.code && e.timeStamp - this.tap.at < TWICE;
          this.tap = { code: e.code, at: e.timeStamp };
        }
        this.held.add(e.code);
        this.aim = null;
        e.preventDefault();
      }
      if (e.code === 'Space' && (e.target === document.body || (e.target as HTMLElement).id === 'conteudo')) { e.preventDefault(); if (!e.repeat) touch('act'); }
    }, { signal });
    document.addEventListener('keyup', (e) => this.held.delete(e.code), { signal });
    document.defaultView!.addEventListener('blur', () => this.held.clear(), { signal });
    document.addEventListener('wheel', () => (this.aim = null), { signal, passive: true });
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || busy(e.target) || (e.target as HTMLElement).closest('a, button, summary, app-fact, .jack')) return;
      this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId, side: false };
      this.fling = 0;
      this.aim = null;
    }, { signal });
    document.addEventListener('pointermove', (e) => {
      const { drag } = this;
      if (!drag || drag.id !== e.pointerId) return;
      const [dx, dy] = [drag.x - e.clientX, drag.y - e.clientY];
      // Up and down belongs to the browser. Sideways, the finger pulls the world.
      if (!drag.side && Math.abs(dx) < 8 + Math.abs(dy)) return;
      drag.side = true;
      this.move(dx * 1.6);
      this.fling = dx * 1.6 * 60;
      [drag.x, drag.y] = [e.clientX, e.clientY];
    }, { signal });
    const up = () => (this.drag = null);
    document.addEventListener('pointerup', up, { signal });
    document.addEventListener('pointercancel', up, { signal });
  }

  /** Walks a few metres alone, to show how it is done. */
  glide(metres: number): void {
    this.aim = this.game.road.scrollTo(this.game.place() + metres);
  }

  /** Whether the page is walking alone. */
  get gliding(): boolean {
    return this.aim !== null;
  }

  push(dt: number): void {
    const window = this.document.defaultView!;
    let way = ([...this.held].some((k) => FORWARD.has(k)) ? 1 : 0) - ([...this.held].some((k) => BACK.has(k)) ? 1 : 0);
    const pad = window.navigator.getGamepads?.().find((p) => p?.connected);
    if (pad) {
      const stick = pad.axes[0] ?? 0;
      if (Math.abs(stick) > 0.2) way = stick;
      if (pad.buttons[15]?.pressed) way = 1;
      if (pad.buttons[14]?.pressed) way = -1;
      const now = !!pad.buttons[0]?.pressed;
      if (now && !this.pressed) this.touch('act');
      this.pressed = now;
    }
    if (!way) this.runs = false;
    // From the walk to the run, and back, in a fraction of a second.
    this.speed += ((this.runs ? RUN : PACE) - this.speed) * (1 - Math.exp(-dt * 7));
    if (way) this.move(way * this.speed * this.game.leg().pace * dt);
    else if (this.aim !== null) {
      const gap = this.aim - window.scrollY;
      if (gap < 3) this.aim = null;
      else this.move(Math.min(gap, 2.6 * this.game.leg().pace * dt));
    } else if (!this.drag && Math.abs(this.fling) > 20) {
      this.move(this.fling * dt);
      this.fling *= Math.exp(-dt * 4);
    }
  }
  /** The browser only scrolls whole pixels, so the rest waits for the next frame. */
  private move(pixels: number): void {
    const all = pixels + this.rest;
    const whole = Math.trunc(all);
    this.rest = all - whole;
    if (whole) this.document.defaultView!.scrollBy({ top: whole, behavior: 'instant' });
  }
}
