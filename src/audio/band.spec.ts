import { Band, type Voice } from './band';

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
  it.each(['nylon', 'lead', 'synth', 'piano', 'chip'] as Voice[])('goes on playing after any note of the %s', (voice) => {
    const band = new Band(RATE);
    band.volume = 0.9;
    Object.assign(band.want, { nylon: 1, bass: 0.6 });
    const before = hear(band, 1.5);
    for (const note of [0, 7, 9, 11, 27, 62, 90, 127]) band.play(voice, note, 0.6);
    const after = hear(band, 2);
    expect(before.loud).toBeGreaterThan(0.01);
    expect(after.broken).toBe(0);
    expect(after.loud).toBeGreaterThan(before.loud * 0.5);
  });
});
