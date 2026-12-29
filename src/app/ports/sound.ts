import type { Mix } from '../domain/score';

export type Voice = 'nylon' | 'lead' | 'synth' | 'piano' | 'chip';
export abstract class Sound {
  /** Only works after a gesture of the visitor. */
  abstract start(): Promise<void>;
  abstract stop(): void;
  abstract mix(mix: Mix, rest: number): void;
  abstract play(voice: Voice, note: number, force: number): void;
  /** Seconds of the song, or null while there is no sound. */
  abstract time(): number | null;
}
