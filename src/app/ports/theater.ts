import type { SetId } from '../domain/journey';

export interface Frame {
  /** Metres since the start of the way. */
  place: number;
  rest: number;
  way: number;
  speed: number;
  pulse: { time: number; tick: number; kick: number; snare: number; tune: number };
  states: Partial<Record<SetId, Record<string, number>>>;
}
/** Where the world is drawn. The page works without it. */
export abstract class Theater {
  /** Resolves when the first place can be drawn. After that, `gone` tells that nothing else can be drawn on this machine. */
  abstract open(host: HTMLElement, place: number, gone: (error: unknown) => void): Promise<void>;
  /** Draws one moment. False while that place has not arrived yet. */
  abstract draw(frame: Frame): boolean;
  /** How much of this place is ready to be drawn, from 0 to 1. With `ahead`, of the next one too. */
  abstract progress(place: number, ahead: boolean): number;
  /** Where a point of the world is on the screen, in pixels, after the last drawing. */
  abstract point(set: SetId, at: readonly [number, number, number]): { x: number; y: number } | null;
  abstract close(): void;
}
