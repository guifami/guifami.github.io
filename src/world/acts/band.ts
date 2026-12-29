import { PART, type Row, put, sit, stand, wear } from '../puppet.ts';
import type { Build } from '../puppet.ts';
import type { LiveSet, Moment } from '../world.ts';

/** Sitting at the drums. `beat` goes from -1 to 1: one hand is up while the other one is down. */
export function drumming(b: Build, beat: number): Row {
  const r = sit(b, 0.56);
  const y = 0.56 + b.torso * 0.6;
  put(r, PART.ARM0, 0.2, y + Math.max(0, beat) * 0.16, 0.3); put(r, PART.ARM0 + 1, 1, -0.5, -0.5);
  put(r, PART.ARM1, -0.2, y + Math.max(0, -beat) * 0.16, 0.3); put(r, PART.ARM1 + 1, -1, -0.5, -0.5);
  r[PART.SPINE * 3] += 0.06;
  return r;
}

/** The two musicians who play behind the family in the last show. */
export function playBand(set: LiveSet, { pulse }: Moment): void {
  const beat = Math.sin((Math.floor(pulse.tick * 2) / 2) * (Math.PI / 4));
  const drums = set.rig('bateria');
  drums.visible = true;
  const a = drumming(drums.person.build, beat);
  a[PART.NECK * 3] += Math.abs(beat) * 0.12;
  a[PART.NECK * 3 + 1] = 0.12 * Math.sin((pulse.tick * Math.PI) / 16);
  wear(drums.person, a);

  const keys = set.rig('teclas');
  keys.visible = true;
  const b = keys.person.build;
  const r = stand(b, beat);
  // The two hands walk over the keys, each one at its own time.
  const walk = Math.floor(pulse.tick / 2);
  for (const s of [1, -1]) { const at = s > 0 ? PART.ARM0 : PART.ARM1; put(r, at, s * 0.2 + 0.07 * Math.sin(walk * 1.7 + s), 0.985 + 0.022 * Math.max(0, Math.sin(pulse.tick * (Math.PI / 2) + (s > 0 ? 0 : Math.PI))), 0.35); put(r, at + 1, s, -0.7, -0.3); }
  r[PART.SPINE * 3] += 0.08;
  r[PART.SPINE * 3 + 2] += beat * 0.05;
  r[PART.NECK * 3] += 0.12 + Math.abs(beat) * 0.08;
  wear(keys.person, r);
}
