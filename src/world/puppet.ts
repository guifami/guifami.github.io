import { Matrix4, Object3D, Quaternion, Vector3 } from 'three';

export type P3 = readonly [number, number, number];

export interface Build {
  leg: number; thigh: number; hipW: number; torso: number; shoulder: number; depth: number; arm: number; fore: number;
  limb: number; head: number; neck: number; belly: number; hand: number; foot: number;
  /** 1 when there is an instrument on the back: the elbows go around it. */
  pack?: number;
}
export interface Limb {
  top: Object3D;
  mid: Object3D;
  end: Object3D;
  lengths: [number, number];
}
export interface Person {
  root: Object3D;
  hips: Object3D;
  spine: Object3D;
  neck: Object3D;
  arms: [Limb, Limb];
  legs: [Limb, Limb];
  build: Build;
}

export interface Reach {
  /** Where the hand or the ankle goes, in the space of the whole figure. */
  to: P3;
  /** The side to which the elbow or the knee points. */
  bend: P3;
  /** How the hand or the foot turns. Without it, it follows the arm. */
  turn?: P3;
}
export interface Pose {
  hips?: { at?: P3; turn?: P3 };
  spine?: P3;
  neck?: P3;
  arms?: [Reach?, Reach?];
  legs?: [Reach?, Reach?];
}

const [V1, V2, V3, V4, V5, V6] = Array.from({ length: 6 }, () => new Vector3());
const [Q1, Q2, Q3] = Array.from({ length: 3 }, () => new Quaternion());
const M1 = new Matrix4();
const O1 = new Object3D();

/** Puts a figure in a pose. Index 0 is the figure's own left side (+X when it faces +Z). */
export function strike(person: Person, pose: Pose): Person {
  const { root, hips, spine, neck, arms, legs } = person;
  if (pose.hips?.at) hips.position.set(...pose.hips.at);
  if (pose.hips?.turn) hips.rotation.set(...pose.hips.turn);
  if (pose.spine) spine.rotation.set(...pose.spine);
  if (pose.neck) neck.rotation.set(...pose.neck);
  root.updateMatrixWorld(true);
  pose.arms?.forEach((reach, i) => reach && bend(root, arms[i], reach));
  pose.legs?.forEach((reach, i) => reach && bend(root, legs[i], { turn: [0, 0, 0], ...reach }));
  return person;
}

export function bend(root: Object3D, limb: Limb, { to, bend: toward, turn }: Reach): void {
  const [a, b] = limb.lengths;
  const start = root.worldToLocal(limb.top.getWorldPosition(V1));
  const goal = V2.set(...to).sub(start);
  const d = Math.max(Math.abs(a - b) + 0.002, Math.min(goal.length(), (a + b) * 0.999));
  const axis = goal.normalize();
  const pole = V3.set(...toward);
  pole.addScaledVector(axis, -pole.dot(axis)).normalize();
  const cos = (a * a + d * d - b * b) / (2 * a * d);
  const angle = Math.acos(Math.max(-1, Math.min(1, cos)));
  const elbow = V4.copy(axis).multiplyScalar(Math.cos(angle) * a).addScaledVector(pole, Math.sin(angle) * a);
  const lower = V5.copy(axis).multiplyScalar(d).sub(elbow);
  aim(root, limb.top, elbow, pole);
  aim(root, limb.mid, lower, pole);
  if (turn) {
    const parent = inRoot(root, limb.mid, Q3);
    O1.rotation.set(...turn);
    limb.end.quaternion.copy(parent.invert().multiply(O1.quaternion));
  } else limb.end.quaternion.identity();
  limb.end.updateMatrixWorld(true);
}

const [A1, A2, A3] = Array.from({ length: 3 }, () => new Vector3());
/** Turns a joint so that its -Y points along `down` and its back points to the elbow or knee side. */
function aim(root: Object3D, joint: Object3D, down: Vector3, pole: Vector3): void {
  const y = A1.copy(down).normalize().negate();
  const z = A2.copy(pole).addScaledVector(y, -pole.dot(y)).normalize();
  const x = A3.crossVectors(y, z);
  const world = Q1.setFromRotationMatrix(M1.makeBasis(x, y, z));
  joint.quaternion.copy(inRoot(root, joint.parent!, Q2).invert().multiply(world));
  joint.updateMatrixWorld(true);
}
const QR = new Quaternion();
export const inRoot = (root: Object3D, node: Object3D, out = new Quaternion()): Quaternion => {
  node.getWorldQuaternion(out);
  return out.premultiply(root.getWorldQuaternion(QR).invert());
};
void V6;

/** A pose as a row of numbers, so that two of them can be mixed. */
export type Row = Float64Array;
const PARTS = 14;
const [HIPS, LEAN, SPINE, NECK, ARM0, ARM1, LEG0, LEG1] = [0, 1, 2, 3, 4, 6, 8, 11];

export const row = (): Row => new Float64Array(PARTS * 3);
export function put(out: Row, part: number, x: number, y: number, z: number): void {
  out[part * 3] = x;
  out[part * 3 + 1] = y;
  out[part * 3 + 2] = z;
}
export const mixRows = (a: Row, b: Row, t: number): Row => a.map((v, i) => v + (b[i] - v) * t) as Row;
const read = (r: Row, part: number): P3 => [r[part * 3], r[part * 3 + 1], r[part * 3 + 2]];

export function wear(person: Person, r: Row, arms = true): void {
  strike(person, {
    hips: { at: read(r, HIPS), turn: read(r, LEAN) }, spine: read(r, SPINE), neck: read(r, NECK),
    arms: arms ? [{ to: read(r, ARM0), bend: read(r, ARM0 + 1) }, { to: read(r, ARM1), bend: read(r, ARM1 + 1) }] : undefined,
    legs: [{ to: read(r, LEG0), bend: read(r, LEG0 + 1), turn: read(r, LEG0 + 2) }, { to: read(r, LEG1), bend: read(r, LEG1 + 1), turn: read(r, LEG1 + 2) }],
  });
}

/** How high the floor is ahead of the figure, compared with where it stands. */
export type Floor = (ahead: number) => number;
const flat: Floor = () => 0;
const { sin, cos, PI, max, min } = Math;
const frac = (v: number) => v - Math.floor(v);

export const ankle = (b: Build): number => b.foot * 1.22;
/** Length of a whole cycle, two steps, for a figure of this size. */
export const cycle = (b: Build, gait: 'walk' | 'run'): number => b.leg * (gait === 'walk' ? 1.75 : 3.1);

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const soft = (t: number): number => t * t * (3 - 2 * t);
/** One moment of the walk. `phase` is in cycles: the left foot lands on whole numbers. `hurry` goes from a stroll, 0, to long light steps, 1. */
export function walk(b: Build, phase: number, floor: Floor = flat, energy = 1, hurry = 0): Row {
  const r = row();
  const stance = mix(0.6, 0.43, hurry);
  const reach = b.leg * mix(0.52, 0.6, hurry);
  const turn = phase * 2 * PI;
  // On a stroll the body is lowest when a heel lands. In a hurry it floats for a moment between one foot and the other.
  const bob = b.leg * energy * (mix(-0.017, 0, hurry) * cos(turn * 2) + 0.026 * hurry * cos(turn * 2 - 0.92 * 2 * PI));
  const swing = cos(turn);
  const side = sin(turn);
  put(r, HIPS, side * 0.012 * b.leg * (1 - hurry * 0.5), b.leg * mix(0.975, 0.95, hurry) + bob + min(floor(reach * 0.8), floor(-reach * 0.6), 0) * 0.55 + max(0, floor(reach)) * 0.18, 0);
  put(r, LEAN, mix(0.03, 0.09, hurry), -swing * 0.13, side * 0.03);
  put(r, SPINE, 0.045 + 0.02 * energy + 0.02 * hurry, swing * 0.22, -side * 0.035);
  put(r, NECK, -0.06 - 0.05 * hurry, -swing * 0.09, side * 0.012);
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const u = frac(phase + i * 0.5);
    const down = u < stance;
    const t = down ? u / stance : (u - stance) / (1 - stance);
    // In the air the foot leaves slowly, passes fast under the body, and waits a little before it lands.
    const z = down ? reach * (1 - 2 * t) : reach * (2 * soft(t) - 1);
    const lift = down ? 0 : sin(t * PI) ** 1.4 * mix(0.11, 0.2, hurry) * b.leg * energy;
    const land = 0.26;
    const roll = down ? (t < 0.2 ? -land * (1 - soft(t / 0.2)) : t > 0.6 ? 0.72 * soft((t - 0.6) / 0.4) : 0) : mix(0.72, -land, soft(min(1, t * 1.15)));
    const heel = (down ? (t > 0.6 ? soft((t - 0.6) / 0.4) : 0) : (1 - soft(min(1, t * 1.6)))) * b.foot * 0.72;
    const k = LEG0 + i * 3;
    put(r, k, s * b.hipW * 0.95, ankle(b) + floor(z) + lift + heel, z);
    put(r, k + 1, s * 0.12, 0, 1);
    put(r, k + 2, roll, s * 0.08, 0);
    // The arms come a little after the legs.
    const a = (i ? 1 : -1) * cos(turn - 0.28);
    armSwing(r, b, i, a, mix(0.42, 0.56, hurry) * energy, mix(0.09, 0.2, hurry));
  }
  return b.pack ? around(r, b) : r;
}

/**
 * Who carries an instrument walks more upright, opens the elbows and swings the arms less to the back, so that arms and
 * head pass beside it. `open` is how far to the side goes a hand that would be behind, in arms.
 */
function around(r: Row, b: Build, open = 0.1): Row {
  const long = b.arm + b.fore;
  r[SPINE * 3] *= 0.6;
  r[NECK * 3] *= 0.4;
  r[NECK * 3 + 1] *= 0.6;
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const [hand, elbow] = [(ARM0 + i * 2) * 3, (ARM0 + i * 2 + 1) * 3];
    const behind = max(0, -r[hand + 2] / long);
    r[hand] += s * (b.limb * 0.5 + behind * long * open);
    r[hand + 2] += behind * long * 0.55;
    r[elbow] = s * 1.4;
  }
  return r;
}

function armSwing(r: Row, b: Build, i: number, a: number, amount: number, bentBy: number): void {
  const s = i ? -1 : 1;
  const len = (b.arm + b.fore) * (1 - bentBy);
  const angle = a * amount + 0.08;
  const y = b.leg + b.torso * 0.8;
  put(r, ARM0 + i * 2, s * (b.shoulder * 1.12 + 0.02), y - cos(angle) * len, sin(angle) * len + (a > 0 ? a * 0.06 : 0));
  put(r, ARM0 + i * 2 + 1, s * 0.35, 0.1, -1);
}

export function run(b: Build, phase: number, floor: Floor = flat, energy = 1): Row {
  const r = row();
  const stance = 0.36;
  const reach = cycle(b, 'run') * stance * 0.5;
  const air = Math.abs(sin(phase * 2 * PI));
  const swing = cos(phase * 2 * PI);
  put(r, HIPS, 0, b.leg * (0.9 + 0.13 * air * energy) + min(floor(reach), 0) * 0.5, 0);
  put(r, LEAN, 0.16, -swing * 0.2, 0);
  put(r, SPINE, 0.16, swing * 0.38, 0);
  put(r, NECK, -0.26, -swing * 0.16, 0);
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const u = frac(phase + i * 0.5);
    const down = u < stance;
    const t = down ? u / stance : (u - stance) / (1 - stance);
    const z = down ? reach * (1 - 2 * t) : -reach * cos(t * PI) + sin(t * 2 * PI) * -0.12 * b.leg;
    const lift = down ? 0 : sin(t * PI) ** 0.8 * 0.5 * b.leg * (1 - 0.45 * t);
    const roll = down ? 0.7 * max(0, t - 0.4) : 1.1 * (1 - t) - 0.25 * t;
    const k = LEG0 + i * 3;
    put(r, k, s * b.hipW * 0.85, ankle(b) + floor(z) + lift + (down ? max(0, t - 0.4) * b.foot : 0.6 * b.foot * (1 - t)), z);
    put(r, k + 1, s * 0.1, 0.1, 1);
    put(r, k + 2, roll, s * 0.05, 0);
    const a = i ? swing : -swing;
    const y = b.leg + b.torso * 0.8;
    // Bent elbows, that pump.
    put(r, ARM0 + i * 2, s * (b.shoulder * 1.05), y - b.arm * 0.78 + max(0, a) * b.arm * 0.95, a * b.fore * 1.05 + b.fore * 0.45);
    put(r, ARM0 + i * 2 + 1, s * 0.45, -0.2, -1);
  }
  return b.pack ? around(r, b, 0.6) : r;
}

/** Sliding down a wave: low, sideways, arms open. `tilt` is the slope of the ground. */
export function surf(b: Build, tilt: number, sway: number): Row {
  const r = row();
  put(r, HIPS, 0, b.leg * 0.74, -0.04 * b.leg);
  put(r, LEAN, 0.12, 0.75, sway * 0.06);
  put(r, SPINE, 0.18, -0.35, sway * -0.12);
  put(r, NECK, -0.1, -0.35, 0);
  const y = b.leg + b.torso * 0.8;
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const z = s * b.leg * 0.42;
    put(r, LEG0 + i * 3, s * b.hipW * 0.5, ankle(b) + tilt * z, z);
    put(r, LEG0 + i * 3 + 1, 0.9, 0.2, 0.7);
    put(r, LEG0 + i * 3 + 2, -Math.atan(tilt), 0.9, 0);
    put(r, ARM0 + i * 2, s * b.shoulder * 1.2, y + 0.02 + s * sway * 0.12 - (i ? 0.08 : 0), s * (b.arm + b.fore) * 0.8);
    put(r, ARM0 + i * 2 + 1, 0.2, -1, -0.2);
  }
  return b.pack ? around(r, b, 0.8) : r;
}

/** In the air. `t` goes from 0, when the feet leave, to 1, when they land. */
export function leap(b: Build, t: number): Row {
  const r = row();
  const open = sin(t * PI);
  put(r, HIPS, 0, b.leg * (0.86 + 0.14 * open), 0);
  put(r, LEAN, 0.12 - 0.1 * t, 0, 0);
  put(r, SPINE, 0.12 - 0.22 * open, 0.1, 0);
  put(r, NECK, -0.14, 0, 0);
  const y = b.leg + b.torso * 0.8;
  const len = b.arm + b.fore;
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const ahead = i ? -1 : 1;
    put(r, LEG0 + i * 3, s * b.hipW, ankle(b) + open * b.leg * (i ? 0.2 : 0.34), ahead * b.leg * 0.4 * (0.35 + 0.65 * open));
    put(r, LEG0 + i * 3 + 1, s * 0.2, 0.1, 1);
    put(r, LEG0 + i * 3 + 2, i ? 0.7 * open : -0.25 * open, s * 0.1, 0);
    put(r, ARM0 + i * 2, s * (b.shoulder + len * 0.5), y + len * (0.62 * open - 0.35), len * 0.25 * ahead);
    put(r, ARM0 + i * 2 + 1, s * 0.4, -1, -0.4);
  }
  return b.pack ? around(r, b) : r;
}

export function stand(b: Build, breath = 0, floor: Floor = flat): Row {
  const r = row();
  put(r, HIPS, 0, b.leg * 0.985 + breath * 0.004, 0);
  put(r, SPINE, 0.02 + breath * 0.012, 0, 0);
  put(r, NECK, -0.03 - breath * 0.012, 0, 0);
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const z = i ? -0.05 * b.leg : 0.06 * b.leg;
    put(r, LEG0 + i * 3, s * (b.hipW * 1.1), ankle(b) + floor(z), z);
    put(r, LEG0 + i * 3 + 1, s * 0.15, 0, 1);
    put(r, LEG0 + i * 3 + 2, 0, s * 0.18, 0);
    armSwing(r, b, i, i ? -0.1 : 0.1, 0.5, 0.05 + breath * 0.01);
  }
  return r;
}

/** Hands on an instrument that hangs in front. `strum` goes from -1 to 1, and `fret` moves the other hand. */
export function strumming(r: Row, b: Build, strum: number, fret = 0): Row {
  const y = b.leg + b.torso;
  put(r, ARM0, b.shoulder * 1.35 + b.arm * 0.55 + fret * 0.05, y - b.torso * 0.28 + fret * 0.04, b.depth + b.fore * 0.75);
  put(r, ARM0 + 1, 1, -1, -0.2);
  put(r, ARM1, -b.shoulder * 0.28, y - b.torso * 0.66 + strum * 0.05, b.depth + b.fore * 0.52);
  put(r, ARM1 + 1, -1, -0.1, -0.6);
  return r;
}

/** Arms up, as who won something. */
export function cheer(r: Row, b: Build, k = 1): Row {
  const y = b.leg + b.torso * 0.8;
  const len = (b.arm + b.fore) * 0.93;
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const p = (ARM0 + i * 2) * 3;
    const goal = [s * (b.shoulder + len * 0.42), y + len * 0.86, 0.06];
    for (let c = 0; c < 3; c++) r[p + c] += (goal[c] - r[p + c]) * k;
    const away = [s, -0.4, -0.6];
    for (let c = 0; c < 3; c++) r[p + 3 + c] += (away[c] - r[p + 3 + c]) * k;
  }
  return r;
}

/** Sitting. `seat` is the height of the hips. */
export function sit(b: Build, seat: number): Row {
  const r = stand(b);
  put(r, HIPS, 0, seat, 0);
  put(r, LEAN, 0, 0, 0);
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    put(r, LEG0 + i * 3, s * b.hipW * 1.4, ankle(b), b.thigh * 1.05);
    put(r, LEG0 + i * 3 + 1, s * 0.25, 0.7, 1);
    put(r, LEG0 + i * 3 + 2, 0, s * 0.2, 0);
  }
  return r;
}
export const PART = { HIPS, LEAN, SPINE, NECK, ARM0, ARM1, LEG0, LEG1 } as const;
