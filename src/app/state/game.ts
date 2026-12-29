import { DOCUMENT, Injectable, computed, inject, signal } from '@angular/core';
import type { Fact, SkillGroup } from '../domain/content';
import type { SetId } from '../domain/journey';
import { Road, type Stride, follow, layCheckpoints, standAt } from '../domain/road';
import { chordAt, mixAt, pulseAt, stepNote, touched } from '../domain/score';
import { FACTS, PICKS } from '../generated/content';
import { Keeper } from '../ports/keeper';
import { Sound, type Voice } from '../ports/sound';
import type { Frame } from '../ports/theater';

const VOICES: Record<SetId, Voice> = { titulo: 'nylon', infancia: 'nylon', natal: 'nylon', troca: 'nylon', teatro: 'nylon', tv: 'lead', programas: 'lead', telas: 'lead', conversor: 'chip', cidade: 'synth', paineis: 'chip', pix: 'synth', formacao: 'piano', loja: 'nylon', piano: 'piano', show: 'piano' };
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
  readonly picks = signal<readonly string[]>([]);
  private stride: Stride = standAt(0);
  private clock = 0;
  private lag = 0;
  private steps = NaN;
  private sent = 0;

  act(set: SetId, name: string, value: number): void {
    this.acts.update((all) => ({ ...all, [set]: { ...all[set], [name]: value } }));
  }
  did(set: SetId, name: string): number {
    return this.acts()[set]?.[name] ?? 0;
  }

  /** One turn of the wheel: from the scroll of the page to everything that the world has to know. */
  turn(scroll: number, dt: number): Frame {
    const { road } = this;
    if (this.plugged() && this.spark < 1) this.act('titulo', 'on', (this.spark = Math.min(1, this.spark + dt / 1.5)));
    const before = this.stride;
    const now = (this.stride = follow(before, road.placeAt(scroll), dt));
    // The song commands the clock. Without it, the silent clock goes on from the same point.
    this.clock += dt;
    const song = this.sound.time();
    if (song !== null) {
      const gap = song - (this.clock + this.lag);
      this.lag += Math.abs(gap) > 0.25 ? gap : gap * 0.08;
    }
    const time = this.clock + this.lag;
    const pulse = { time, ...pulseAt(time) };

    const leg = road.legAt(now.place);
    const inside = now.place - leg.from;
    const step = Math.floor(leg.track.strides(inside, { walk: 0.92, run: 1.5 }) * 2 + leg.from);
    if (step !== this.steps) {
      const jumped = Number.isNaN(this.steps) || Math.abs(step - this.steps) > 3;
      this.steps = step;
      if (!jumped && this.sounding()) this.sound.play(VOICES[leg.id], stepNote(pulse.tick, step), leg.id === 'piano' ? 0.7 : 0.34);
    }
    this.sent -= dt;
    if (this.sounding() && this.sent <= 0) {
      this.sent = 0.06;
      this.sound.mix(touched(mixAt(leg.id, inside), leg.id, inside, this.acts()[leg.id], this.panel()), now.rest);
    }
    const rounded = Math.round(now.place * 10) / 10;
    if (rounded !== this.place()) this.place.set(rounded);
    if (this.resting() !== now.still > 0.25) this.resting.set(now.still > 0.25);
    return { place: now.place, rest: now.rest, way: now.way, pulse, states: this.acts() };
  }

  /** Goes to a place. The scroll of the page is the only thing that moves; the world follows. */
  goTo(place: number, smooth = false): void {
    this.document.defaultView?.scrollTo({ top: this.road.scrollTo(place), behavior: smooth ? 'smooth' : 'instant' });
  }
  visit(fact: Fact): void {
    if (fact.place) this.goTo(this.road.of(fact.place.set, fact.place.x));
  }

  /** The picks that this browser has already found. */
  recall(): void {
    const saved = (this.keeper.read('picks') ?? '').split(',');
    this.picks.set(PICKS.filter((p) => saved.includes(p.id)).map((p) => p.id));
  }
  take(id: string): void {
    if (this.picks().includes(id)) return;
    this.picks.update((all) => [...all, id]);
    this.keeper.write('picks', this.picks().join());
    // Three notes of the chord of the moment, on top of the song.
    const { notes } = chordAt(pulseAt(this.clock + this.lag).tick);
    notes.slice(2).forEach((note, i) => setTimeout(() => this.pluck(note + 12, 0.6), i * 90));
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
  pluck(note: number, force = 0.6): void {
    if (this.sounding()) this.sound.play(VOICES[this.leg().id], note, force);
  }
}
