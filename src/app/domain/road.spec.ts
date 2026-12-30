import { JOURNEY } from './journey';
import { cadence, haste } from './gait';
import { FACTS } from '../generated/content';
import { JUMP, Road, follow, layCheckpoints, standAt } from './road';
import { Conductor, MARKS, MOVEMENTS, type Movement, type MovementId, chordAt, mixAt, movementAt, pulseAt, stepNote, touched, voicing } from './score';

describe('road', () => {
  const road = new Road();
  it('goes from scroll to metres and back', () => {
    for (let y = 0; y < road.height; y += 97) expect(road.scrollTo(road.placeAt(y))).toBeCloseTo(y, 3);
  });
  it('never leaves the way', () => {
    expect(road.placeAt(-500)).toBe(0);
    expect(road.placeAt(1e9)).toBeLessThan(road.length);
  });
  it('joins the floor of each set to the next one, and the one with the lift to what is at its top', () => {
    JOURNEY.slice(1).forEach((leg, i) => expect(leg.track.floor(0)).toBeCloseTo(JOURNEY[i].track.floor(JOURNEY[i].track.length) - (JOURNEY[i].turn?.[1] ?? 0), 2));
  });
  it('has the same picture for the same place, whatever came before', () => {
    const walk = (from: number, to: number) => { let s = standAt(from); for (let i = 0; i < 400; i++) s = follow(s, to, 1 / 60); return s.place; };
    expect(walk(40, 50)).toBeCloseTo(walk(58, 50), 6);
  });
  it('jumps instead of running when it is too far', () => expect(follow(standAt(0), JUMP + 1, 1 / 60)).toEqual(standAt(JUMP + 1)));
  it('stands still when nobody moves', () => { let s = follow(standAt(0), 3, 1 / 60); expect(s.rest).toBeLessThan(1); for (let i = 0; i < 300; i++) s = follow(s, 3, 1 / 60); expect(s.rest).toBe(1); });
});

describe('gait', () => {
  it('walks at the pace of the keys, and runs at the pace of two presses', () => { expect(haste(3.6)).toBe(0); expect(haste(-6.4)).toBe(1); });
  it('takes more steps in a second when it goes faster, and never fewer', () => {
    let last = 0;
    for (let v = 0.2; v < 14; v += 0.1) { const now = cadence(v, 1, 0.42); expect(now).toBeGreaterThan(last); last = now; }
    expect(last).toBeLessThan(2.6);
  });
});

describe('checkpoints', () => {
  const road = new Road();
  const all = layCheckpoints(road, FACTS);
  it('has one sign for each phase after the title, in order and without overlap', () => {
    expect(all.map((c) => c.phase)).toEqual(road.phases().slice(1));
    all.forEach((c, i) => { expect(c.to - c.from).toBeGreaterThan(4); if (i) expect(c.from).toBeGreaterThan(all[i - 1].to); });
  });
  it('is gone before the first thing to read', () => {
    for (const fact of FACTS) if (fact.place) { const at = road.of(fact.place.set, fact.place.x); expect(all.some((c) => at >= c.from && at < c.to)).toBe(false); }
  });
});

describe('score', () => {
  const all = Object.entries(MOVEMENTS) as [MovementId, Movement][];
  it('puts every step on a note of the chord', () => {
    for (const [id, { bars }] of all) for (let tick = 0; tick < bars * 16; tick += 5) for (let step = -4; step < 8; step++) expect(voicing(id, tick, 62)).toContain(stepNote(id, tick, step));
  });
  it('has as many bars of tune as of harmony, and every long note rests on its chord', () => {
    for (const [id, { tune, bars, key }] of all) {
      expect(tune.at(-1)![0]).toBeLessThan(bars * 16);
      for (const [at, semitones, length] of tune) if (length >= 8) {
        const { bass, tones } = chordAt(id, at);
        expect([...tones, (bass + 12) % 12], `${id}, bar ${Math.floor(at / 16) + 1}`).toContain(((semitones % 12) + 12) % 12);
        expect(key + semitones).toBeGreaterThan(50); expect(key + semitones).toBeLessThan(88);
      }
    }
  });
  it('gives each time of his life its own music, and the second voice only while his brother is there', () => {
    expect(new Set(JOURNEY.map((s) => movementAt(s.id, 1))).size).toBeGreaterThanOrEqual(9);
    for (const id of ['cidade', 'paineis', 'pix', 'formacao', 'loja', 'piano'] as const) for (const [, m] of MARKS[id]) expect(m.duo).toBe(0);
    expect(mixAt('infancia', 5).duo).toBe(0); expect(mixAt('infancia', 40).duo).toBeGreaterThan(0.5);
    expect(mixAt('conversor', 16).duo).toBeGreaterThan(0.5); expect(mixAt('conversor', 24).duo).toBe(0); expect(mixAt('show', 25).duo).toBe(1);
    expect([movementAt('pix', 46), movementAt('pix', 46, { fixed: 1 })]).toEqual(['pulso', 'cidade']);
  });
  it('changes the music only at a half bar', () => {
    const it = new Conductor('infancia');
    for (let i = 0; i < 200; i++) it.go(0.01);
    it.want = 'violao';
    let before = it.at;
    while (it.id === 'infancia') { before = it.at; it.go(0.01); }
    expect(before % 8).toBeGreaterThan(7.8); expect(it.at).toBeLessThan(0.2);
  });
  it('has a mark at the end of each set and no hole between them', () => {
    for (const { id, track } of JOURNEY) {
      const marks = MARKS[id].map(([x]) => x);
      expect(marks).toEqual([...marks].sort((a, b) => a - b));
      for (let x = 0; x <= track.length; x += 0.5) for (const v of Object.values(mixAt(id, x))) expect(v).toBeGreaterThanOrEqual(0);
    }
  });
  it('keeps the beat between 0 and 1 without any sound', () => {
    for (const [id] of all) for (let t = 0; t < 40; t += 0.13) for (const v of Object.values(pulseAt(id, t))) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
  });
  it('takes pieces out of the music at the Incident until it is fixed', () => {
    const mix = mixAt('pix', 46);
    expect(touched(mix, 'pix', 46).fault).toBeGreaterThan(0.3);
    expect(touched(mix, 'pix', 46, { fixed: 1 })).toEqual(mix);
    expect(touched(mix, 'pix', 20).fault).toBe(0);
    expect(touched(mixAt('paineis', 8), 'paineis', 8, {}, 'aws').pad).toBe(1);
  });
});
