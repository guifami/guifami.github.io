import { JOURNEY } from './journey';
import { FACTS } from '../generated/content';
import { JUMP, Road, follow, layCheckpoints, standAt } from './road';
import { LOOP, MARKS, chordAt, mixAt, pulseAt, stepNote, touched } from './score';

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
  it('puts every step on a note of the chord', () => {
    for (let tick = 0; tick < LOOP; tick += 5) for (let step = -4; step < 8; step++) expect(chordAt(tick).notes.map((n) => n % 12)).toContain(stepNote(tick, step) % 12);
  });
  it('has a mark at the end of each set and no hole between them', () => {
    for (const { id, track } of JOURNEY) {
      const marks = MARKS[id].map(([x]) => x);
      expect(marks).toEqual([...marks].sort((a, b) => a - b));
      for (let x = 0; x <= track.length; x += 0.5) for (const v of Object.values(mixAt(id, x))) expect(v).toBeGreaterThanOrEqual(0);
    }
  });
  it('keeps the beat between 0 and 1 without any sound', () => {
    for (let t = 0; t < 12; t += 0.013) for (const v of [pulseAt(t).kick, pulseAt(t).snare, pulseAt(t).tune]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
  });
  it('puts the band out of tune at the Incident until it is fixed', () => {
    const mix = mixAt('pix', 46);
    expect(touched(mix, 'pix', 46).fault).toBeGreaterThan(0.3);
    expect(touched(mix, 'pix', 46, { fixed: 1 })).toEqual(mix);
    expect(touched(mix, 'pix', 20).fault).toBe(0);
    expect(touched(mixAt('paineis', 8), 'paineis', 8, {}, 'aws').pad).toBe(1);
  });
});
