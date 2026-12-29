import { TestBed } from '@angular/core/testing';
import { Keeper } from '../ports/keeper';
import { Sound } from '../ports/sound';
import { Game } from './game';

class Memory extends Keeper { all = new Map<string, string>(); read(k: string) { return this.all.get(k) ?? null; } write(k: string, v: string) { this.all.set(k, v); } jot() { /* Not needed here. */ } }
class Quiet extends Sound { notes = 0; mixes: unknown[] = []; async start() {} stop() {} mix(m: unknown) { this.mixes.push(m); } play() { this.notes++; } time() { return null; } }

describe('Game', () => {
  let game: Game; let keeper: Memory; let sound: Quiet;
  beforeEach(() => {
    [keeper, sound] = [new Memory(), new Quiet()];
    TestBed.configureTestingModule({ providers: [Game, { provide: Keeper, useValue: keeper }, { provide: Sound, useValue: sound }] });
    game = TestBed.inject(Game);
  });
  const walk = (from: number, to: number) => { for (let p = from; p <= to; p += 0.05) game.turn(game.road.scrollTo(p), 1 / 60); };

  it('shows each big fact when the visitor passes by', () => {
    for (const fact of game.facts.filter((f) => f.place)) {
      const at = game.road.of(fact.place!.set, fact.place!.x);
      for (let i = 0; i < 90; i++) game.turn(game.road.scrollTo(at), 1 / 60);
      expect(game.near()?.id).toBe(fact.id);
    }
  });
  it('is silent until the cable is plugged, and then each step is a note', async () => {
    walk(0, 6);
    expect(sound.notes).toBe(0);
    await game.plug();
    walk(6, 12);
    expect(sound.notes).toBeGreaterThan(5);
    expect(sound.mixes.length).toBeGreaterThan(0);
  });
  it('respects who turned the sound off before', async () => { keeper.write('sound', 'off'); await game.plug(); expect(game.sounding()).toBe(false); expect(game.plugged()).toBe(true); });
  it('lights the title after the plug', async () => { await game.plug(); for (let i = 0; i < 120; i++) game.turn(0, 1 / 60); expect(game.did('titulo', 'on')).toBe(1); });
  it('remembers picks, once each, and ignores strange ones', () => {
    keeper.write('picks', 'bis,nada,<b>');
    game.recall();
    expect(game.picks()).toEqual(['bis']);
    game.take('mesa'); game.take('mesa');
    expect(keeper.read('picks')).toBe('bis,mesa');
  });
});
