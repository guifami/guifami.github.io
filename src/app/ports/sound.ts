import type { Mix, MovementId } from '../domain/score';

export abstract class Sound {
  /** Only works after a gesture of the visitor. */
  abstract start(): Promise<void>;
  abstract stop(): void;
  abstract mix(mix: Mix, movement: MovementId, rest: number): void;
  /** A step of the visitor. The band turns it into a note that fits. */
  abstract step(step: number, force: number): void;
  /** What is heard right now: the movement, and how many sixteenths of it have passed. Null while there is no sound. */
  abstract place(): { id: MovementId; tick: number } | null;
}
