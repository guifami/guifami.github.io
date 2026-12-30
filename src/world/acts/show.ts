import { Color, Quaternion, Vector3 } from 'three/webgpu';
import { JOURNEY, STAGE } from '../../app/domain/journey.ts';
import { type Shot, mixInfo } from '../look.ts';
import { PART, put, stand, strumming, wear } from '../puppet.ts';
import type { Act, Moment, Rig } from '../world.ts';
import { type Lights, arena } from './arena.ts';
import { calm, lerp, mixShots, ramp, side, travel } from './common.ts';
import { playBand } from './band.ts';

const { track } = JOURNEY.find((s) => s.id === 'show')!;
const { high: H, mark: MARK, middle: C } = STAGE;
/** Where the brother and the grandfather stand at the end, one on each side of him. */
const RAFA = [23.85, 0.1] as const;
const GRANDPA = [20.15, 0.15] as const;
/** The two wait by the stairs. When he gets there one goes up ahead of him, and the other one behind. */
const ahead = (x: number): number => Math.min(RAFA[0], Math.max(6.75, x + 1.15));
const behind = (x: number): number => Math.min(GRANDPA[0], Math.max(5.35, x - 1.15));

/**
 * The camera goes on stage with him. Each line is a place of the visitor, and then: the angle around him (0 is the front, 90 is
 * behind him, and 180 is the back of the stage), how far it is, how high, where it looks (from him), and the lens.
 */
const CRANE: readonly (readonly number[])[] = [
  [13.2, -4, 9.2, 1.95, 0.9, 1.5, 0, 30],
  [15.2, 40, 6.6, 2.3, 1.0, 1.25, 0.2, 35],
  [17.2, 88, 6.4, 2.75, 2.4, 0.95, 1.4, 41],
  [19.3, 95, 6.4, 3.1, 2.0, 0.75, 2.6, 43],
  [21, 142, 6.4, 3.7, 0.6, 0.5, 4, 45],
  [22.8, 173, 6.9, 4.15, 0, 0.3, 5, 47],
  [25, 193, 7.0, 4.8, 0, 0.1, 6, 48],
  [27.6, 254, 8.6, 4.2, -0.6, 0.7, 1.4, 44],
  [30, 322, 11.5, 3.0, -0.9, 1.6, -0.6, 36],
  [32.6, 359, 15.5, 2.7, -2.2, 2.4, -2, 33],
  [34.4, 361, 18.5, 3.6, -2.9, 2.6, -2, 34],
  [37, 362, 24, 7, -4.1, 1.5, 1, 37],
];
/** A line without corners through all of them (Catmull and Rom, with the real distances between the keys). */
function crane(x: number): number[] {
  const last = CRANE.length - 1;
  const i = Math.max(0, Math.min(last - 1, CRANE.findLastIndex((k) => x >= k[0])));
  const slope = (j: number, c: number) => (j <= 0 || j >= last ? 0 : (CRANE[j + 1][c] - CRANE[j - 1][c]) / (CRANE[j + 1][0] - CRANE[j - 1][0]));
  const d = CRANE[i + 1][0] - CRANE[i][0];
  const t = Math.max(0, Math.min(1, (x - CRANE[i][0]) / d));
  const [a, b, c, e] = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t];
  return CRANE[i].map((v, k) => a * v + b * d * slope(i, k) + c * CRANE[i + 1][k] + e * d * slope(i + 1, k));
}
/** Where he is, for the camera and for the light. */
const place = (x: number): number => Math.min(x, MARK);

/** The colours of the show: cold at the door, gold when he arrives, and orange at the end. */
const TONES = [['#BFDcFF', '#3F8CFF'], ['#FFC27A', '#4FA8FF'], ['#FF8436', '#6AC3FF']].map((pair) => pair.map((c) => new Color(c)));
const tone = (out: Color, k: 0 | 1, x: number): Color => out.copy(TONES[0][k]).lerp(TONES[1][k], ramp(x, 13, 19)).lerp(TONES[2][k], ramp(x, 27, 32));

const [Q1, Q2, V1, S1, UP] = [new Quaternion(), new Quaternion(), new Vector3(), new Vector3(), new Vector3(1, 0, 0)];
/** Turns one joint a little from how it was sculpted. */
function turnFrom(rig: Rig, name: string, by: number): void {
  const joint = rig.get(name);
  rig.rest[rig.joints.indexOf(joint)].decompose(V1, Q1, S1);
  joint.quaternion.copy(Q1).multiply(Q2.setFromAxisAngle(UP, by));
}

export const show: Act = {
  length: track.length,
  camera({ x, tall }) {
    const walk = side(x, calm(track, x) * 0.85, tall);
    let [, angle, far, up, ahead, over, out, fov] = crane(x);
    // On a phone the card of the contact takes the top of the picture, and the brothers stay below it.
    const card = tall * ramp(x, STAGE.card - 0.4, STAGE.card + 1.4);
    [far, up, over] = [lerp(far, 16.5, card), lerp(up, 3.8, card), lerp(over, 5.1, card)];
    const a = (angle * Math.PI) / 180;
    const pivot = lerp(place(x), C, ramp(x, 25, 31));
    const r = far * lerp(1, 1 + 0.12 * ramp(x, 28, 33), tall);
    const at: Shot['at'] = [pivot - Math.sin(a) * r, H + up, Math.cos(a) * r];
    // On a phone that stands up the middle of the stage is the middle of the picture.
    const look: Shot['look'] = [pivot + ahead * lerp(1, 0, tall * ramp(x, 28, 33)), H + over + tall * ramp(x, 28, 33) * 0.4, out];
    const reach = Math.hypot(at[0] - pivot, at[2]);
    return mixShots(walk, { at, look, fov: fov + tall * 12, focus: [lerp(reach, reach - 1, ramp(x, 28, 33)), lerp(6, 14, ramp(x, 14, 20)), 0.7] }, ramp(x, 13.2, 14.6));
  },

  dress(set, air, fine) {
    set.loose['lights'] = arena(set, air, fine);
  },

  light({ x, pulse }, info) {
    // From behind, the band is cut out by gold and blue, that change places without hurry.
    const turn = 0.5 + 0.5 * Math.sin((pulse.tick * Math.PI) / 64);
    const on = ramp(x, 10, 14);
    const seen = mixInfo(info, { key: { ...info.key, color: '#FFF1DC', power: lerp(2.1, 1.3, ramp(x, 15, 19) * (1 - ramp(x, 26.5, 30))) }, rim: { from: [lerp(-0.5, 0.5, turn), 0.75, -0.8], color: '#FFB060', power: 3.4 + pulse.kick * 0.5 } }, on);
    return mixInfo(seen, { rim: { from: [0.4, 0.75, -0.8], color: '#7CC0FF', power: 3.2 } }, on * turn * 0.7);
  },

  play(set, m) {
    const { x, pulse } = m;
    const beat = Math.sin(Math.floor(pulse.tick) * (Math.PI / 4));
    const lights = set.loose['lights'] as Lights | undefined;
    const end = ramp(x, 29.4, 32.6);
    if (lights) {
      lights.beams.value = lerp(0.42, 1, ramp(x, 11.5, 16));
      lights.house.value = lerp(0.3, 1, ramp(x, 10, 16));
      lights.phones.value = ramp(x, 13, 18);
      lights.sun.value = ramp(x, 17, 31);
      lights.finale.value = end;
      tone(lights.warm.value, 0, x); tone(lights.cool.value, 1, x);
      lights.far.visible = x > 13;
    }

    playBand(set, m);
    // The bass came with him from the church.
    const still: Moment = { ...m, rest: Math.max(m.rest, ramp(x, MARK - 0.6, MARK + 0.1)) };
    travel(set.rig('gui-show'), track, place(x), still, {
      z: lerp(lerp(0.12, 1.2, ramp(x, 13.2, 15.6)), 0.5, ramp(x, 20.2, 22.2)), aside: lerp(lerp(0.74, 0.5, ramp(x, 14, 18)), 0.02, ramp(x, 20, 22.4)),
      then: (r, rig) => strumming(r, rig.person.build, beat),
    });
    // Rafa by the stairs, looking back, and then a few steps ahead until his place on the stage.
    const rafa = ahead(x);
    const wait = 1 - ramp(x, 5.5, 5.9);
    const there = ramp(rafa, RAFA[0] - 0.7, RAFA[0]);
    travel(set.rig('rafa-hoje'), track, rafa, { ...m, rest: Math.max(m.rest, wait, there) }, {
      z: lerp(-0.35, RAFA[1], ramp(rafa, 14, 20)), aside: lerp(lerp(0.6, -0.5, wait), -0.12, there), then: (r, rig) => strumming(r, rig.person.build, -beat, Math.floor(pulse.tick / 16) % 3),
    });
    // The grandfather greets him with the twelve strings, and goes up behind the two.
    const old = set.rig('avo');
    const grandpa = behind(x);
    const come = ramp(grandpa, GRANDPA[0] - 0.7, GRANDPA[0]);
    const stay = 1 - ramp(x, 6.3, 6.8);
    travel(old, track, grandpa, { ...m, rest: Math.max(m.rest, stay, come) }, { size: 1.06, z: lerp(lerp(-0.62, -1.0, ramp(grandpa, 13, 15)), GRANDPA[1], ramp(grandpa, 18.2, 19.9)), aside: lerp(lerp(0.6, -0.1, stay), 0.12, come), arms: false, shift: 0.4 });
    turnFrom(old, 'foreRight', Math.sin(pulse.tick * Math.PI * 0.5) * 0.09);

    // Father and mother stay by the way, and cheer until he is up there. The grandmother is there too, one step from them.
    for (const [name, at, z, turn, time] of [['pai', 2.68, -1.28, 0.1, 0], ['mae', 1.98, -1.1, 0.24, 1.9], ['vo', 3.72, -1.2, 0, 0.8]] as const) {
      const it = set.rig(name);
      it.visible = x < 15;
      const b = it.person.build;
      const hop = Math.abs(Math.sin((Math.floor(pulse.tick * 2) / 2) * (Math.PI / 8) + time));
      it.root.position.set(at, name === 'mae' ? hop * 0.05 : 0, z);
      if (name === 'vo') it.root.position.x += Math.sin(pulse.tick * (Math.PI / 8)) * 0.012;
      it.root.rotation.y = lerp(turn - 0.55, turn + 0.62, ramp(x, at - 1.2, at + 1.5));
      const r = stand(b, Math.sin(pulse.time * 2.2 + time));
      const y = b.leg + b.torso;
      if (name === 'pai') {
        // One arm is around her, and the other one up, with the hand open.
        put(r, PART.ARM0, b.shoulder + 0.24, y + 0.26 + hop * 0.07, 0.12); put(r, PART.ARM0 + 1, 1, -0.6, -0.4);
        put(r, PART.ARM1, -0.5, y - 0.24, 0.02); put(r, PART.ARM1 + 1, -0.6, -0.6, -0.7);
      } else if (name === 'vo') {
        // Both hands on her heart. When he gets near, one of them waves.
        const near = ramp(x, at - 1.5, at - 0.8) * (1 - ramp(x, at + 1.6, at + 2.4));
        const wave = Math.sin((Math.floor(pulse.tick * 2) / 2) * (Math.PI / 4));
        const to = (part: number, i: number, close: number, far: number) => (r[part * 3 + i] = lerp(close, far, near));
        [0.03, y - 0.11, 0.3].forEach((v, i) => to(PART.ARM0, i, v, [b.shoulder + 0.15 + wave * 0.05, y + 0.08, 0.2][i]));
        [1, -0.8, -0.2].forEach((v, i) => to(PART.ARM0 + 1, i, v, [0.4, -1, -0.1][i]));
        put(r, PART.ARM1, lerp(-0.03, -0.085, near), y - 0.12, lerp(0.3, 0.245, near)); put(r, PART.ARM1 + 1, -1, -0.8, -0.2);
      } else {
        const clap = 0.035 + 0.1 * Math.abs(Math.sin(pulse.tick * (Math.PI / 4)));
        for (const s of [1, -1]) { put(r, s > 0 ? PART.ARM0 : PART.ARM1, s * clap, y - 0.06, 0.3); put(r, (s > 0 ? PART.ARM0 : PART.ARM1) + 1, s, -0.8, -0.2); }
      }
      r[PART.NECK * 3 + 2] += name === 'mae' ? 0.1 : name === 'vo' ? -0.08 : -0.05;
      wear(it.person, r);
    }

    // Two follow spots: one walks with him, and the other one waits where his brother will be. At the end they open to everybody.
    const wide = lerp(0, 1.5, end);
    return {
      exposure: 1 + pulse.kick * 0.015, dim: lerp(lerp(0.72, 0.05, ramp(x, 9, 13)), 0.2, end),
      pools: [[place(x), lerp(0.3, 0.9, ramp(x, 13.2, 15.6) * (1 - ramp(x, 20.2, 22.2))), lerp(2.2, 2.0, ramp(x, 11, 15)) + wide, track.at(Math.min(x, 36.9)).y], [RAFA[0], RAFA[1], 1.3 + wide, H]],
    };
  },
};
