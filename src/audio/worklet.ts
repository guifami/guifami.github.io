import { Band, type Voice } from './band.ts';
import type { Mix } from '../app/domain/score.ts';

declare const sampleRate: number;
declare const currentTime: number;
declare function registerProcessor(name: string, it: unknown): void;
declare class AudioWorkletProcessor { readonly port: MessagePort }

export type Order =
  | { mix: Mix; rest: number; volume: number }
  | { voice: Voice; note: number; force: number };

class Player extends AudioWorkletProcessor {
  private readonly band = new Band(sampleRate);
  private turn = 0;
  constructor() {
    super();
    this.port.onmessage = ({ data }: MessageEvent<Order>) => {
      if ('mix' in data) { Object.assign(this.band.want, data.mix); this.band.rest = data.rest; this.band.volume = data.volume; }
      else this.band.play(data.voice, data.note, data.force);
    };
  }
  process(_: unknown, [out]: Float32Array[][]): boolean {
    this.band.render(out[0], out[1] ?? new Float32Array(out[0].length));
    // The page keeps its own clock, and only needs to know how far it is from this one.
    if (this.turn++ % 64 === 0) this.port.postMessage({ song: this.band.clock / sampleRate, at: currentTime });
    return true;
  }
}
registerProcessor('band', Player);
