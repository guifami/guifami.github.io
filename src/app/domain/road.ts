import { JOURNEY, type PhaseId, type SetId, type Stretch } from './journey.ts';

export interface Leg extends Stretch { from: number; to: number; top: number; bottom: number }

/** The way as the page sees it: metres of the miniature on one side, pixels of scroll on the other. */
export class Road {
  readonly legs: readonly Leg[];
  readonly length: number;
  readonly height: number;
  constructor(journey: readonly Stretch[] = JOURNEY) {
    let [from, top] = [0, 0];
    this.legs = journey.map((it) => {
      const leg = { ...it, from, to: from + it.track.length, top, bottom: top + it.track.length * it.pace };
      [from, top] = [leg.to, leg.bottom];
      return leg;
    });
    [this.length, this.height] = [from, top];
  }
  legAt(place: number): Leg {
    return this.legs.find((l) => place < l.to) ?? this.legs.at(-1)!;
  }
  /** From pixels of scroll to metres. */
  placeAt(scroll: number): number {
    const y = Math.max(0, Math.min(this.height, scroll));
    const leg = this.legs.find((l) => y < l.bottom) ?? this.legs.at(-1)!;
    return Math.min(this.length - 0.01, leg.from + (y - leg.top) / leg.pace);
  }
  /** From metres to pixels of scroll. */
  scrollTo(place: number): number {
    const leg = this.legAt(Math.max(0, place));
    return leg.top + (Math.max(0, Math.min(place, this.length)) - leg.from) * leg.pace;
  }
  of(set: SetId, x: number): number {
    const leg = this.legs.find((l) => l.id === set);
    return leg ? leg.from + x : 0;
  }
  phases(): PhaseId[] {
    return [...new Set(this.legs.map((l) => l.phase))];
  }
  startOf(phase: PhaseId): number {
    return this.legs.find((l) => l.phase === phase)?.from ?? 0;
  }
}

/** The sign of a phase shows from a little before its door until just before the first thing that there is to read. */
export interface Checkpoint { phase: PhaseId; from: number; to: number }
export function layCheckpoints(road: Road, facts: readonly { place?: { set: SetId; x: number } }[]): Checkpoint[] {
  return road.phases().slice(1).map((phase) => {
    const start = road.startOf(phase);
    const first = Math.min(...facts.flatMap((f) => (f.place && road.legs.some((l) => l.id === f.place!.set && l.phase === phase) ? [road.of(f.place.set, f.place.x)] : [])));
    return { phase, from: start - 1.6, to: Math.min(start + 6, first - 1.1) };
  });
}

/** How the figure follows the finger of the visitor. Pure, so that a test can walk the whole way. */
export interface Stride { place: number; speed: number; rest: number; way: number; still: number;
  /** The speed as the legs feel it: it never changes at once. */
  pace: number }
export const standAt = (place: number): Stride => ({ place, speed: 0, rest: 1, way: 1, still: 9, pace: 0 });
/** From here on it is not a walk but a change of place. */
export const JUMP = 16;
export function follow(now: Stride, target: number, dt: number): Stride {
  const gap = target - now.place;
  if (Math.abs(gap) > JUMP) return standAt(target);
  const place = Math.abs(gap) < 0.002 ? target : now.place + gap * (1 - Math.exp(-dt * 8.5));
  const speed = dt > 0 ? (place - now.place) / dt : 0;
  const moving = Math.abs(speed) > 0.12;
  const still = moving ? 0 : now.still + dt;
  const rest = Math.max(0, Math.min(1, now.rest + (still > 0.1 ? dt * 4 : -dt * 7)));
  const aim = moving ? Math.sign(speed) : Math.sign(now.way) || 1;
  const way = Math.max(-1, Math.min(1, now.way + Math.sign(aim - now.way) * Math.min(Math.abs(aim - now.way), dt * 7)));
  const pace = now.pace + (Math.abs(speed) - now.pace) * (1 - Math.exp(-dt * 5));
  return { place, speed, rest, way, still, pace };
}
