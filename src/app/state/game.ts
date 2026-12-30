import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import type { Fact, SkillGroup } from '../domain/content';
import type { SetId } from '../domain/journey';
import { Feet, stretch } from '../domain/gait';
import { Road, type Stride, follow, layCheckpoints, standAt } from '../domain/road';
import { Conductor, mixAt, movementAt, pulseAt, touched } from '../domain/score';
import { FACTS } from '../generated/content';
import { Keeper } from '../ports/keeper';
import { Sound } from '../ports/sound';
import type { Frame } from '../ports/theater';

/** How far, in metres, a card is still read. */
const REACH = 3.6;
const REACH_SMALL = 1.05;

/** The game, without a drawing: where the visitor is, what is near, and what they did. Everything in the world comes from here. */
@Injectable()
export class Game {
  private readonly document = inject(DOCUMENT);
  private readonly keeper = inject(Keeper);
  private readonly sound = inject(Sound);
  readonly road = new Road();
  readonly facts = FACTS;

  /** Drawn in 3D, or only read. */
  readonly playing = signal(false);
  readonly ready = signal(false);
  readonly plugged = signal(false);
  readonly sounding = signal(false);
  /** Rounded to a tenth of a metre, so that the screen only changes when there is something to change. */
  readonly place = signal(0);
  readonly leg = computed(() => this.road.legAt(this.place()));
  readonly phase = computed(() => this.leg().phase);
  readonly inside = computed(() => this.place() - this.leg().from);
  readonly resting = signal(true);
  readonly held = signal<string | null>(null);
  readonly checkpoints = layCheckpoints(this.road, this.facts);
  /** The phase whose sign hangs over the way right now. Nothing else is read under it. */
  readonly checkpoint = computed(() => this.checkpoints.find((c) => this.place() >= c.from && this.place() < c.to)?.phase ?? null);
  readonly near = computed<Fact | null>(() => {
    if (this.checkpoint()) return null;
    const here = this.leg().id;
    const x = this.inside();
    let best: Fact | null = null;
    let least = Infinity;
    for (const fact of this.facts) {
      if (fact.place?.set !== here) continue;
      const away = Math.abs(fact.place.x - x);
      if (away < (fact.small ? REACH_SMALL : REACH) && away < least) [best, least] = [fact, away];
    }
    return best;
  });
  /** What the visitor did in each set. The world reads it, and the music too. */
  readonly acts = signal<Partial<Record<SetId, Record<string, number>>>>({});
  /** The section of the panel that is lit. */
  readonly panel = signal<SkillGroup | undefined>(undefined);

  /** How much the light of the title has come on, from 0 to 1. */
  private spark = 0;
  private stride: Stride = standAt(0);
  private clock = 0;
  private readonly conductor = new Conductor();
  private readonly feet = new Feet();
  private steps = NaN;
  private sent = 0;

  act(set: SetId, name: string, value: number): void {
    this.acts.update((all) => ({ ...all, [set]: { ...all[set], [name]: value } }));
  }
  did(set: SetId, name: string): number {
    return this.acts()[set]?.[name] ?? 0;
  }

  /** One turn of the wheel: from the scroll of the page to everything that the world has to know. */
  turn(scroll: number, dt: number, seen = true): Frame {
    const { road } = this;
    if (seen && this.plugged() && this.spark < 1) this.act('titulo', 'on', (this.spark = Math.min(1, this.spark + dt / 1.5)));
    const before = this.stride;
    const now = (this.stride = follow(before, road.placeAt(scroll), dt));
    const leg = road.legAt(now.place);
    const inside = now.place - leg.from;
    // The band commands the beat. Without it, the silent conductor goes on from the same point.
    this.clock += dt;
    const { conductor } = this;
    conductor.want = movementAt(leg.id, inside, this.acts()[leg.id]);
    conductor.go(dt);
    const heard = this.sound.place();
    if (heard) {
      const gap = heard.id === conductor.id ? heard.tick - conductor.at : Infinity;
      if (Math.abs(gap) > 2) [conductor.id, conductor.at] = [heard.id, heard.tick];
      else { conductor.at += gap * 0.08; conductor.all += gap * 0.08; }
    }
    const pulse = { time: this.clock, tick: conductor.all, ...pulseAt(conductor.id, conductor.at) };

    const step = Math.floor(this.feet.step(leg.track.strides(inside, { walk: 1.2, run: 1.7 }) + leg.from, stretch(now.pace, 1.2, 0.7)) * 2);
    if (step !== this.steps) {
      const jumped = Number.isNaN(this.steps) || Math.abs(step - this.steps) > 3;
      this.steps = step;
      if (!jumped && this.sounding()) this.sound.step(step, leg.id === 'piano' ? 0.6 : 0.26);
    }
    this.sent -= dt;
    if (this.sounding() && this.sent <= 0) {
      this.sent = 0.06;
      this.sound.mix(touched(mixAt(leg.id, inside), leg.id, inside, this.acts()[leg.id], this.panel()), conductor.want, now.rest);
    }
    const rounded = Math.round(now.place * 10) / 10;
    if (rounded !== this.place()) this.place.set(rounded);
    if (this.resting() !== now.still > 0.25) this.resting.set(now.still > 0.25);
    return { place: now.place, rest: now.rest, way: now.way, speed: now.pace, pulse, states: this.acts() };
  }

  /** Goes to a place. The scroll of the page is the only thing that moves; the world follows. */
  goTo(place: number, smooth = false): void {
    this.document.defaultView?.scrollTo({ top: this.road.scrollTo(place), behavior: smooth ? 'smooth' : 'instant' });
  }
  visit(fact: Fact): void {
    if (fact.place) this.goTo(this.road.of(fact.place.set, fact.place.x));
  }

  async plug(): Promise<void> {
    this.plugged.set(true);
    if (this.keeper.read('sound') !== 'off') await this.setSound(true);
  }
  async setSound(on: boolean): Promise<void> {
    this.keeper.write('sound', on ? 'on' : 'off');
    this.sounding.set(on);
    if (!on) return this.sound.stop();
    this.plugged.set(true);
    try {
      await this.sound.start();
    } catch {
      this.sounding.set(false);
    }
  }
}
