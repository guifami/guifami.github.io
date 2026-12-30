import { Band } from './band.ts';
import type { Mix, MovementId } from '../app/domain/score.ts';

declare const sampleRate: number;
declare const currentTime: number;
declare function registerProcessor(name: string, it: unknown): void;
declare class AudioWorkletProcessor { readonly port: MessagePort }

export type Order =
  | { mix: Partial<Mix>; movement?: MovementId; rest: number; volume: number }
  | { step: number; force: number };
/** Where the music is, and when that was. */
export interface Place { id: MovementId; tick: number; at: number }

class Player extends AudioWorkletProcessor {
  private readonly band = new Band(sampleRate);
  private turn = 0;
  constructor() {
    super();
    this.port.onmessage = ({ data }: MessageEvent<Order>) => {
      if ('mix' in data) { Object.assign(this.band.want, data.mix); if (data.movement) this.band.conductor.want = data.movement; this.band.rest = data.rest; this.band.volume = data.volume; }
      else this.band.step(data.step, data.force);
    };
  }
  process(_: unknown, [out]: Float32Array[][]): boolean {
    this.band.render(out[0], out[1] ?? new Float32Array(out[0].length));
    // The page keeps its own clock, and only needs to know how far it is from this one.
    if (this.turn++ % 32 === 0) this.port.postMessage({ id: this.band.conductor.id, tick: this.band.conductor.at, at: currentTime } satisfies Place);
    return true;
  }
}
registerProcessor('band', Player);
