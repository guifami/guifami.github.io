import { MOVEMENTS, type MovementId } from '../app/domain/score';
import { Band } from './band';

const RATE = 48_000;
/** How loud the band is for some seconds, and how many samples are not a number. */
function hear(band: Band, seconds: number): { loud: number; broken: number } {
  const [l, r] = [new Float32Array(128), new Float32Array(128)];
  let [sum, broken, n] = [0, 0, 0];
  for (let i = 0; i < (seconds * RATE) / 128; i++) {
    band.render(l, r);
    for (const v of l) { if (Number.isFinite(v)) sum += v * v; else broken++; n++; }
  }
  return { loud: Math.sqrt(sum / n), broken };
}

describe('the band', () => {
  it.each(Object.keys(MOVEMENTS) as MovementId[])('plays the movement %s, with the steps of the visitor, and never breaks', (id) => {
    const band = new Band(RATE);
    band.volume = 0.9;
    band.conductor.id = band.conductor.want = id;
    Object.assign(band.want, { nylon: 0.8, piano: 0.8, keys: 0.8, bells: 0.8, strings: 0.8, pad: 0.8, lead: 0.8, rhythm: 0.8, bass: 1, drums: 1, synth: 0.8, duo: 1 });
    const before = hear(band, 1.5);
    for (let step = -3; step < 6; step++) band.step(step);
    const after = hear(band, 2);
    expect(before.loud).toBeGreaterThan(0.01);
    expect(after.broken).toBe(0);
    expect(after.loud).toBeGreaterThan(before.loud * 0.4);
    expect(after.loud).toBeLessThan(0.5);
  });
  it('goes from one movement to the next without a hole or a bang', () => {
    const band = new Band(RATE);
    band.volume = 0.9;
    band.conductor.id = band.conductor.want = 'violao';
    Object.assign(band.want, { nylon: 1, bass: 0.6, duo: 0.8 });
    const before = hear(band, 3).loud;
    band.conductor.want = 'noar';
    Object.assign(band.want, { nylon: 0.3, lead: 1, rhythm: 0.8, drums: 1, bass: 1 });
    for (let i = 0; i < 12; i++) { const { loud } = hear(band, 0.25); expect(loud).toBeGreaterThan(before * 0.15); expect(loud).toBeLessThan(0.6); }
    expect(band.conductor.id).toBe('noar');
  });
});
