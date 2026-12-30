import { tallOf } from '../app/domain/journey.ts';
import type { Frame } from '../app/ports/theater.ts';
import { PLACES } from './places.ts';
import { TIERS } from './print.ts';
import { World } from './world.ts';

type Level = keyof typeof TIERS;
const RATIOS = [2, 1.5, 1.25, 1, 0.8, 0.66];

/** Keeps the world of Three.js at the pace of the machine: it brings what is near, forgets what is far, and draws less when it has to. */
export class ThreeTheater {
  private world?: World;
  private observer?: ResizeObserver;
  private step = 0;
  private slow = 0;
  private last = 0;
  private frames = 0;
  private spent = 0;
  private level: Level = 'high';
  private tall = 0;
  private readonly canvas: HTMLCanvasElement;
  private readonly base: string;
  private readonly keep: (level: string) => void;
  /** Called once, when this canvas cannot draw anymore. */
  private readonly fell: (error: unknown) => void;
  private readonly probe = Object.assign(document.createElement('canvas'), { width: 24, height: 14 }).getContext('2d', { willReadFrequently: true });
  private opened = false;
  private broken: unknown;
  private seen = false;
  private webgl = false;
  private empty = 0;
  private faults = 0;

  constructor(canvas: HTMLCanvasElement, base: string, level: string | null, keep: (level: string) => void, fell: (error: unknown) => void) {
    this.canvas = canvas;
    this.base = base;
    this.keep = keep;
    this.fell = fell;
    const phone = matchMedia('(pointer: coarse)').matches;
    this.level = level && level in TIERS ? (level as Level) : phone ? 'middle' : 'high';
    const ratio = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
    this.step = Math.max(0, RATIOS.findIndex((r) => r <= ratio));
  }

  /** With WebGPU when there is one, or straight with WebGL 2, the older way that every browser knows. */
  async open(place: number, webgl: boolean): Promise<void> {
    this.webgl = webgl;
    this.world = await World.open(this.canvas, this.base, PLACES, TIERS[this.level], webgl);
    this.world.renderer.onDeviceLost = (info: { message: string }) => this.fall(new Error(info.message));
    this.observer = new ResizeObserver(() => this.fit());
    this.observer.observe(this.canvas);
    this.fit();
    await this.world.load(this.around(place)[0]);
    if (this.broken) throw this.broken;
    this.opened = true;
    this.visit(place);
  }
  private fit(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.tall = tallOf(w, h);
    // Never more points than a good screen of a computer.
    const ratio = Math.min(RATIOS[this.step], Math.sqrt(3_400_000 / (w * h)));
    this.world?.resize(w, h, ratio);
  }
  /** The set of this place first, then the ones that come next. */
  private around(place: number): string[] {
    const i = Math.max(0, PLACES.findLastIndex((p) => place >= p.from));
    const here = PLACES[i];
    const late = place - here.from > here.act.length * 0.35;
    return [i, i + 1, i - 1, ...(late ? [i + 2] : [])].filter((k) => PLACES[k]).map((k) => PLACES[k].id);
  }
  private visiting = '';
  private visit(place: number): void {
    const wanted = this.around(place);
    const key = wanted.join();
    if (key === this.visiting) return;
    this.visiting = key;
    void (async () => {
      let missing = false;
      for (const id of wanted) {
        if (this.visiting !== key) return;
        await this.world?.load(id).catch((error) => {
          console.warn(`The set ${id} did not come. It will be asked for again.`, error);
          this.world?.drop(id);
          missing = true;
        });
      }
      if (missing) setTimeout(() => this.visiting === key && (this.visiting = ''), 2000);
      const i = PLACES.findIndex((p) => p.id === wanted[0]);
      if (this.visiting === key) PLACES.forEach((p, k) => Math.abs(k - i) > 2 && this.world?.drop(p.id));
    })();
  }

  draw(frame: Frame): boolean {
    const { world } = this;
    if (!world) return false;
    this.visit(frame.place);
    let drawn = false;
    try {
      drawn = world.frame(frame.place, { pulse: frame.pulse, rest: frame.rest, way: frame.way, speed: frame.speed, tall: this.tall }, frame.states as Record<string, Record<string, number>>);
      this.faults = 0;
    } catch (error) {
      if (++this.faults === 20) this.fall(error);
      return false;
    }
    if (drawn && !this.seen && !this.look()) return false;
    this.pace(drawn);
    return drawn;
  }
  /** Some machines say that they drew, and the screen stays with one flat colour. Before the title gives its place, somebody has to look. */
  private look(): boolean {
    const { probe } = this;
    let [low, high] = [255, 0];
    try {
      probe!.drawImage(this.canvas, 0, 0, 24, 14);
      const { data } = probe!.getImageData(0, 0, 24, 14);
      for (let i = 0; i < data.length; i++) if (i % 4 < 3) [low, high] = [Math.min(low, data[i]), Math.max(high, data[i])];
    } catch {
      high = 255;
    }
    this.seen = high - low > 8;
    // Without WebGPU there is no other way to try, and the one who looked may be wrong.
    if (!this.seen && ++this.empty === 60) {
      if (this.webgl) this.seen = true;
      else this.fall(new Error('Nothing appeared on the canvas'));
    }
    return this.seen;
  }
  private fall(error: unknown): void {
    this.broken ??= error;
    if (this.opened) this.fell(error);
  }
  /** Looks at the clock, and gives up points before giving up fluidity. */
  private pace(drawn: boolean): void {
    const now = performance.now();
    const ms = now - this.last;
    this.last = now;
    if (!drawn || ms > 250) return;
    this.frames++;
    this.spent += ms;
    if (this.frames < 45) return;
    const mean = this.spent / this.frames;
    this.frames = this.spent = 0;
    this.slow = mean > 21 ? this.slow + 1 : 0;
    if (this.slow < 2) return;
    this.slow = 0;
    if (this.step < RATIOS.length - 1) { this.step++; this.fit(); }
    else if (this.level !== 'low') { this.level = this.level === 'high' ? 'middle' : 'low'; this.keep(this.level); }
  }
  progress(place: number, ahead: boolean): number {
    const wanted = this.around(place).slice(0, ahead ? 2 : 1);
    return wanted.reduce((sum, id) => sum + (this.world?.done.get(id) ?? 0), 0) / wanted.length;
  }
  point(set: string, at: readonly [number, number, number]): { x: number; y: number } | null {
    const out = { x: 0, y: 0, depth: 0 };
    return this.world?.project(set, at, out) ? out : null;
  }
  close(): void {
    this.observer?.disconnect();
    const { world } = this;
    this.world = undefined;
    this.opened = false;
    try {
      world?.close();
    } catch { /* What was lost does not need to be put away. */ }
  }
}
