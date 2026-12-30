import { Euler, Matrix4, Object3D, Quaternion, Vector3 } from 'three';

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

/** A pose as a row of numbers, so that two of them can be mixed. */
export type Row = Float64Array;
const PARTS = 16;
const [HIPS, LEAN, SPINE, NECK, ARM0, ARM1, LEG0, LEG1, WRIST0, WRIST1] = [0, 1, 2, 3, 4, 6, 8, 11, 14, 15];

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
  if (arms) for (const i of [0, 1]) { const w = (WRIST0 + i) * 3; person.arms[i].end.rotation.set(r[w], r[w + 1], r[w + 2]); }
}

export interface Swing {
  /** Radians from hanging straight down: the upper arm to the front, the bend of the elbow, and the arm away from the body. */
  fore: number; elbow: number; out: number;
  /** How much the forearm goes to the middle of the body. Below zero it goes away from it. */
  cross?: number;
  /** The hand bends to the front, and to the side. */
  flex?: number; tip?: number;
  /** How much the palm looks to the thigh, and not to the back. */
  palm?: number;
}
const [EU, QA, QB] = [new Euler(), new Quaternion(), new Quaternion()];
const [SH, UP_, LOW] = Array.from({ length: 3 }, () => new Vector3());
/** Hangs an arm from its shoulder by its angles, as arms are moved, wherever the chest has taken that shoulder. */
export function hang(r: Row, b: Build, i: number, { fore, elbow, out, cross = 0.1, flex = 0.12, tip = 0, palm = 1.15 }: Swing): void {
  const s = i ? -1 : 1;
  QA.setFromEuler(EU.set(...read(r, LEAN)));
  QB.setFromEuler(EU.set(...read(r, SPINE)));
  SH.set(s * b.shoulder * 0.93, b.torso * 0.8, 0).applyQuaternion(QB);
  SH.y += 0.02;
  SH.applyQuaternion(QA).add(V6.set(...read(r, HIPS)));
  const bent = max(0.06, elbow);
  UP_.set(s * sin(out), -cos(fore) * cos(out), sin(fore) * cos(out)).multiplyScalar(b.arm);
  LOW.set(-s * sin(cross), -cos(fore + bent) * cos(cross), sin(fore + bent) * cos(cross)).multiplyScalar(b.fore);
  const yaw = (r[LEAN * 3 + 1] + r[SPINE * 3 + 1]) * 0.6;
  EU.set(0, yaw, 0);
  UP_.applyEuler(EU);
  LOW.applyEuler(EU);
  const way = V6.copy(UP_).add(LOW);
  put(r, ARM0 + i * 2, SH.x + way.x, SH.y + way.y, SH.z + way.z);
  way.normalize();
  UP_.addScaledVector(way, -UP_.dot(way)).normalize();
  put(r, ARM0 + i * 2 + 1, UP_.x, UP_.y, UP_.z);
  put(r, WRIST0 + i, flex, s * palm, s * tip);
}
/** Turns a hand on its own forearm: bends it, turns the palm, and tips it to the side. */
export const wrist = (r: Row, i: 0 | 1, flex: number, palm: number, tip = 0): void => put(r, WRIST0 + i, flex, (i ? -1 : 1) * palm, (i ? -1 : 1) * tip);

const [N1, N2, N3, N4] = Array.from({ length: 4 }, () => new Vector3());
const [NQ, NT] = [new Quaternion(), new Quaternion()];
/**
 * Takes a hand of a figure that was sculpted in a pose a little to another place, and the whole arm goes with it: the
 * elbow and the shoulder follow, as they do in people. `turn` turns the hand on top of that. Both in the space of the figure.
 */
export function nudge(person: Person, i: 0 | 1, [x, y, z]: P3, turn?: P3): void {
  const { root } = person;
  const limb = person.arms[i];
  root.updateMatrixWorld(true);
  const from = root.worldToLocal(limb.top.getWorldPosition(N1));
  const hand = root.worldToLocal(limb.end.getWorldPosition(N2));
  const elbow = root.worldToLocal(limb.mid.getWorldPosition(N3)).sub(from);
  const way = N4.copy(hand).sub(from).normalize();
  elbow.addScaledVector(way, -elbow.dot(way));
  if (elbow.lengthSq() < 1e-6) elbow.set(i ? -1 : 1, -0.5, -0.5);
  inRoot(root, limb.end, NQ);
  bend(root, limb, { to: [hand.x + x, hand.y + y, hand.z + z], bend: [elbow.x, elbow.y, elbow.z] });
  if (turn) NQ.premultiply(NT.setFromEuler(EU.set(...turn)));
  limb.end.quaternion.copy(inRoot(root, limb.mid, NT).invert().multiply(NQ));
}

/** The hand of a strum: quick down, softer up, and never on the same line. From -1 to 1, twice in each beat. */
const stroke = (tick: number): number => { const u = frac(tick / 4); return u < 0.4 ? -cos((u / 0.4) * PI) : cos(((u - 0.4) / 0.6) * PI); };
/** Someone who holds an instrument plays it: one hand crosses the strings, and the other one goes from chord to chord along the neck. `side` is the hand on the neck. */
export function plays(person: Person, tick: number, go: number, { bass = false, side = 1, shift = 0, busy = false }: { bass?: boolean; side?: 1 | -1; shift?: number; /** The hand of the strings has something else to hold. */ busy?: boolean } = {}): void {
  if (go <= 0) return;
  const { root, arms, build } = person;
  const [neck, pick] = side > 0 ? ([0, 1] as const) : ([1, 0] as const);
  root.updateMatrixWorld(true);
  const a = root.worldToLocal(arms[pick].end.getWorldPosition(N1));
  const c = root.worldToLocal(arms[neck].end.getWorldPosition(N2)).sub(a);
  const [ax, ay] = [c.x / Math.hypot(c.x, c.y), c.y / Math.hypot(c.x, c.y)];
  const k = build.arm * go;
  // Across the strings, down first.
  const [dx, dy] = side > 0 ? [ay, -ax] : [-ay, ax];
  const t = tick + shift;
  const s = bass ? -cos(frac(t / 2) * 2 * PI) : stroke(t);
  const lift = bass ? 0 : max(0, -sin(frac(t / 4) * 2 * PI)) * 0.07;
  const wide = bass ? 0.045 : 0.2 + 0.05 * sin(t * 0.39);
  const drift = 0.05 * sin(t * 0.13);
  if (!busy) nudge(person, pick, [(dx * s * wide + ax * drift) * k, (dy * s * wide + ay * drift) * k, lift * k], [0, 0, side * s * (bass ? -0.05 : -0.22) * go]);
  // A new chord in each bar, with a short way between them.
  const place = (n: number): number => [0, 0.16, -0.1, 0.07][((n % 4) + 4) % 4];
  const bar = floorOf(t / 16);
  const move = mix(place(bar - 1), place(bar), soft(min(1, frac(t / 16) * 7)));
  const press = 0.02 * sin(t * PI * 0.5);
  nudge(person, neck, [ax * move * k, ay * move * k, press * k], [0, 0, 0.05 * sin(t * 0.5) * go]);
}
const floorOf = Math.floor;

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
    // The arms come a little after the legs, the elbow after the shoulder, and the hand after everything.
    const way = i ? 1 : -1;
    const late = 0.5 + 0.5 * way * cos(turn - 0.75);
    hang(r, b, i, {
      fore: way * cos(turn - 0.25) * mix(0.34, 0.5, hurry) * energy + mix(0.0, -0.06, hurry), out: 0.15,
      elbow: mix(0.24, 0.72, hurry) + mix(0.3, 0.42, hurry) * soft(late), cross: 0.05 + 0.13 * late,
      flex: 0.16 - 0.2 * way * cos(turn - 1.5) * energy, palm: 1.05 + 0.2 * late,
    });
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
    // Bent elbows that pump: from beside the hip to the height of the chest, a little across it.
    const way = i ? 1 : -1;
    const a = way * cos(phase * 2 * PI - 0.2);
    const late = way * cos(phase * 2 * PI - 0.55);
    hang(r, b, i, { fore: a * 0.72 * mix(0.8, 1, energy) - 0.04, elbow: 1.38 + 0.3 * late, out: 0.2, cross: 0.24 + 0.16 * max(0, a), flex: 0.12 - 0.16 * late, palm: 1.2 });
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
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const z = s * b.leg * 0.42;
    put(r, LEG0 + i * 3, s * b.hipW * 0.5, ankle(b) + tilt * z, z);
    put(r, LEG0 + i * 3 + 1, 0.9, 0.2, 0.7);
    put(r, LEG0 + i * 3 + 2, -Math.atan(tilt), 0.9, 0);
    // Open for the balance, with soft elbows: when one goes up the other one comes down.
    const tilts = s * sway;
    hang(r, b, i, { fore: 0.35 + 0.1 * tilts, elbow: 0.62 - 0.18 * tilts, out: 0.98 + 0.2 * tilts, cross: -0.62 - 0.16 * tilts, flex: -0.12, tip: -0.2 + 0.1 * tilts, palm: 0.25 });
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
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const ahead = i ? -1 : 1;
    put(r, LEG0 + i * 3, s * b.hipW, ankle(b) + open * b.leg * (i ? 0.2 : 0.34), ahead * b.leg * 0.4 * (0.35 + 0.65 * open));
    put(r, LEG0 + i * 3 + 1, s * 0.2, 0.1, 1);
    put(r, LEG0 + i * 3 + 2, i ? 0.7 * open : -0.25 * open, s * 0.1, 0);
    // They help the jump: up with it, the one of the other leg more, and down before the floor.
    const rise = sin(min(1, t * 1.12) * PI);
    hang(r, b, i, { fore: (i ? 0.95 : -0.1) * rise + (i ? 0.1 : -0.15), elbow: 0.45 + (i ? 0.55 : 0.75) * rise, out: 0.2 + (i ? 0.42 : 0.72) * rise, cross: 0.12 - 0.5 * rise, flex: 0.2 - 0.4 * rise, palm: 1.1 - 0.5 * rise });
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
    hang(r, b, i, { fore: (i ? -0.03 : 0.05) + breath * 0.008, elbow: 0.27 + (i ? 0 : 0.07) + breath * 0.02, out: 0.14 + breath * 0.008, cross: 0.12, flex: 0.18, palm: 1.05 });
  }
  return r;
}

/** Hands on an instrument that hangs in front: one goes over the strings, and the other one from chord to chord. */
export function strumming(r: Row, b: Build, tick: number, { bass = false, shift = 0 }: { bass?: boolean; shift?: number } = {}): Row {
  const y = b.leg + b.torso;
  const t = tick + shift;
  const place = (n: number): number => [0, 0.05, -0.04, 0.02][((n % 4) + 4) % 4];
  const bar = floorOf(t / 16);
  const move = mix(place(bar - 1), place(bar), soft(min(1, frac(t / 16) * 7)));
  const s = bass ? -cos(frac(t / 2) * 2 * PI) * 0.3 : stroke(t);
  const lift = bass ? 0 : max(0, -sin(frac(t / 4) * 2 * PI)) * 0.018;
  put(r, ARM0, b.shoulder * 1.35 + b.arm * 0.55 + move, y - b.torso * 0.28 + move * 0.8, b.depth + b.fore * 0.75 + 0.004 * sin(t * PI * 0.5));
  put(r, ARM0 + 1, 1, -1, -0.2);
  put(r, ARM1, -b.shoulder * 0.28 + s * 0.018 + 0.01 * sin(t * 0.13), y - b.torso * 0.66 - s * 0.042, b.depth + b.fore * 0.52 + lift);
  put(r, ARM1 + 1, -1, -0.1, -0.6);
  put(r, WRIST1, 0.05, 0, s * 0.2);
  return r;
}

/** Arms up, as who won something. */
export function cheer(r: Row, b: Build, k = 1): Row {
  const y = b.leg + b.torso * 0.8;
  const len = (b.arm + b.fore) * 0.93;
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    const p = (ARM0 + i * 2) * 3;
    // The elbows stay soft, so that the arms are open and not two sticks.
    const goal = [s * (b.shoulder + len * (i ? 0.26 : 0.32)), y + len * (i ? 0.8 : 0.74), 0.1];
    for (let c = 0; c < 3; c++) r[p + c] += (goal[c] - r[p + c]) * k;
    const away = [s, -0.1, -0.35];
    for (let c = 0; c < 3; c++) r[p + 3 + c] += (away[c] - r[p + 3 + c]) * k;
    const w = (WRIST0 + i) * 3;
    [-0.25, s * -1.2, s * 0.15].forEach((v, c) => (r[w + c] += (v - r[w + c]) * k));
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
export const PART = { HIPS, LEAN, SPINE, NECK, ARM0, ARM1, LEG0, LEG1, WRIST0, WRIST1 } as const;
