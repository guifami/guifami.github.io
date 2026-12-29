import { Color, type Group } from 'three';
import { type Bounds, type P3, type Sdf, carve, common, dented, ellipsoid, inflate, join, melt, mesh, ring, slope, sphere, touch } from '../sculpt/sdf.ts';
import { dice, group, hose, painted, piece, pill } from '../sculpt/shapes.ts';
import { plain, roll } from './people.ts';

/**
 * Fred, a golden retriever with a red coat, and Barney, a dalmatian. They are drawn after how dogs are made: elbows and
 * wrists in front, knees and hocks behind, a deep chest, a tucked waist. Both look to +X, and move with the same joints:
 * `body`, four legs with their shins (and, behind, foot and paw), `tail` and `head`.
 */
interface Breed {
  name: 'golden' | 'dalmata';
  /** Where the legs start, and where they bend. */
  front: P3; back: P3;
  /** How thick everything is. */
  bone: number; muscle: number; paw: number;
  neck: P3; head: number;
  collar: { at: P3; turn: number; r: number; squash: number; color: string };
  tone: (x: number, y: number, z: number, out: Color) => Color;
  nail: string;
}
const BODY = 0.27;
/** From the shoulder to the wrist, and from the hip to the knee, the hock and the ground. */
const WRIST: P3 = [0.004, -0.222, 0];
const KNEE: P3 = [0.052, -0.105, 0.004];
const HOCK: P3 = [-0.098, -0.094, 0];
type Put = (...parts: Group['children']) => void;
type Dress = (part: Sdf, area: Bounds, into: Group, seed: number, from: P3) => void;

const { abs, floor, hypot, max, min, sin } = Math;
const clamp = (v: number): number => max(0, min(1, v));
const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const at = (i: number, j: number, k: number): number => { const v = sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - floor(v); };
/** Soft noise, from 0 to 1. */
function noise(x: number, y: number, z: number): number {
  const [i, j, k] = [floor(x), floor(y), floor(z)];
  const s = (t: number) => t * t * (3 - 2 * t);
  const [u, v, w] = [s(x - i), s(y - j), s(z - k)];
  let sum = 0;
  for (const a of [0, 1]) for (const b of [0, 1]) for (const c of [0, 1]) sum += at(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w);
  return sum;
}
/** Locks of fur that lie along `way`: long in that direction, and narrow across it. */
const locks = (way: P3, high: number, thin = 46, long = 11): Sdf => {
  const n = hypot(...way);
  const [a, b, c] = way.map((v) => v / n);
  return (x, y, z) => {
    const u = x * a + y * b + z * c;
    const [px, py, pz] = [x - a * u, y - b * u, z - c * u];
    const bend = (noise(x * 9, y * 9, z * 9) - 0.5) * 0.05;
    const r = abs(noise((px + bend) * thin, (py + bend) * thin + u * long, (pz + bend) * thin) - 0.5) * 2;
    return (r - 0.45) * high;
  };
};
/** One lock on its own: thick where it is born, and thin at the tip. */
const lock = (a: P3, b: P3, c: P3, r: number): Sdf => roll([a, b, c], [r, r * 0.82, r * 0.16], 0.02);

function frame(b: Breed, fur: (part: Sdf, area: Bounds, way: P3) => Sdf, dress?: Dress): { root: Group; put: Put; tail: Group; face: Group; legs: Record<string, Group>; skin: (part: Sdf, area: Bounds, cell: number, from?: P3) => ReturnType<typeof piece> } {
  const root = group();
  root.userData.live = true;
  root.name = b.name;
  const body = joint('body', [0, BODY, 0]);
  body.userData.slack = 0.0008;
  root.add(body);
  const put: Put = (...parts) => { for (const p of parts) { p.position.y -= BODY; body.add(p); } };
  const coat = plain('#FFFFFF', b.name === 'golden' ? 0.74 : 0.52, { soft: b.name === 'golden' ? 0.45 : 0.25 });
  const skin = (part: Sdf, area: Bounds, cell: number, from: P3 = [0, 0, 0]) => piece(painted(mesh(part, area, cell), (x, y, z, _i, out) => b.tone(x + from[0], y + from[1], z + from[2], out)), coat);
  const nails = plain(b.nail, 0.35, { coat: 0.5 });
  const legs: Record<string, Group> = {};
  /** Four toes, with their nails, and the big pad behind them. */
  const paw = (to: Group, [x, y, z]: P3, behind: boolean, from: P3) => {
    const k = b.paw * (behind ? 0.92 : 1);
    const toes = [-1.5, -0.5, 0.5, 1.5].map((i) => roll([[x + 0.006 * k, y + 0.012 * k, z + i * 0.0105 * k], [x + (0.036 - abs(i) * 0.005) * k, y + 0.007 * k, z + i * 0.0145 * k], [x + (0.049 - abs(i) * 0.007) * k, y - 0.003 * k, z + i * 0.0152 * k]], [0.0135 * k, 0.0128 * k, 0.0092 * k], 0.01));
    const all = melt(0.007 * k, ellipsoid([x + 0.004 * k, y + 0.004 * k, z], [0.031 * k, 0.019 * k, 0.0275 * k]), ...toes);
    // Flat where it steps.
    const step: Sdf = (px, py, pz) => max(all(px, py, pz), y - 0.0125 * k - py);
    const area: Bounds = { from: [x - 0.06, y - 0.04, z - 0.06], to: [x + 0.09, y + 0.06, z + 0.06] };
    to.add(skin(step, area, 0.0052, from));
    for (const i of [-1.5, -0.5, 0.5, 1.5]) to.add(piece(mesh(roll([[x + (0.054 - abs(i) * 0.007) * k, y - 0.0008, z + i * 0.0154 * k], [x + (0.0645 - abs(i) * 0.007) * k, y - 0.0085 * k, z + i * 0.0157 * k]], [0.0036 * k, 0.0017 * k], 0.004), area, 0.0028), nails));
  };
  for (const [i, name] of ['frontLeft', 'frontRight', 'backLeft', 'backRight'].entries()) {
    const behind = i > 1;
    const side = i % 2 ? -1 : 1;
    const [hx, hy, hz] = behind ? b.back : b.front;
    const from: P3 = [hx, hy, side * hz];
    const leg = joint(name, from);
    const bend = behind ? KNEE : WRIST;
    const shin = joint(`${name}Shin`, [bend[0], bend[1], side * bend[2]]);
    const low: P3 = [hx + bend[0], hy + bend[1], side * (hz + bend[2])];
    const area: Bounds = { from: [-0.17, -0.3, -0.09], to: [0.15, 0.13, 0.09] };
    const [k, m] = [b.bone, b.muscle];
    let upper: Sdf;
    let lower: Sdf;
    let cannon: Sdf | undefined;
    const ground = 0.0125 * b.paw * (behind ? 0.92 : 1) - hy - bend[1];
    if (behind) {
      // The thigh is wide at the hip, and the bone comes forward to the knee.
      upper = melt(0.05, ellipsoid([0.0, -0.022, 0], [0.074 * m, 0.088 * m, 0.04 * m]), roll([[0.004, -0.02, 0], [KNEE[0] - 0.012, KNEE[1] + 0.012, side * KNEE[2]]], [0.056 * m, 0.034 * m], 0.04), roll([[-0.035, -0.05, 0], [-0.03, -0.115, 0]], [0.035 * m, 0.018 * m], 0.04));
      lower = roll([[-0.012, 0.006, 0], [-0.045, -0.05, 0], [HOCK[0], HOCK[1], 0]], [0.036 * m, 0.0245 * k, 0.0165 * k], 0.02);
      cannon = melt(0.012, roll([[-0.008, 0.012, 0], [0.004, -0.02, 0], [0.024, ground - HOCK[1] + 0.012, 0]], [0.0125 * k, 0.0172 * k, 0.0168 * k], 0.02), sphere([0, 0, 0], 0.016 * k));
    } else {
      upper = melt(0.035, ellipsoid([0.0, -0.01, 0], [0.056 * m, 0.082 * m, 0.036 * m]), roll([[-0.006, -0.04, 0], [-0.016, -0.108, 0]], [0.041 * m, 0.0285 * k], 0.03), roll([[-0.016, -0.1, 0], [0.0, -0.165, 0], [WRIST[0], WRIST[1], 0]], [0.0285 * k, 0.0215 * k, 0.0198 * k], 0.02), ellipsoid([-0.036, -0.104, 0], [0.013 * k, 0.015 * k, 0.013 * k]));
      lower = melt(0.015, ellipsoid([0.002, 0.0, 0], [0.0215 * k, 0.022 * k, 0.0208 * k]), roll([[0, -0.004, 0], [-0.004, ground * 0.55, 0], [0.01, ground + 0.012, 0]], [0.0188 * k, 0.0166 * k, 0.0172 * k], 0.02));
    }
    leg.add(skin(fur(upper, area, [behind ? -0.5 : -0.25, -1, 0]), area, 0.0085, from), shin);
    shin.add(skin(fur(lower, area, [-0.2, -1, 0]), area, 0.0068, low));
    dress?.(upper, area, leg, 20 + i, from); dress?.(lower, area, shin, 30 + i, low);
    if (cannon) {
      // From the hock to the ground, and the toes on their own, so that they stay flat when the dog sits.
      const heel: P3 = [low[0] + HOCK[0], low[1] + HOCK[1], low[2]];
      const foot = joint(`${name}Foot`, HOCK);
      const toes = joint(`${name}Paw`, [0.028, ground - HOCK[1], 0]);
      foot.add(skin(fur(cannon, area, [-0.2, -1, 0]), area, 0.0062, heel), toes);
      dress?.(cannon, area, foot, 40 + i, heel);
      paw(toes, [0, 0, 0], true, [heel[0] + 0.028, 0.0125 * b.paw, heel[2]]);
      shin.add(foot);
    } else paw(shin, [0.012, ground, 0], false, low);
    legs[name] = leg;
    put(leg);
  }
  const tail = joint('tail', [b.back[0] - 0.062, b.back[1] + 0.062, 0]);
  const head = joint('head', b.neck);
  put(tail, head);
  // The head is modelled looking to +Z and then turned.
  const face = group();
  face.rotation.y = Math.PI / 2;
  face.scale.setScalar(b.head);
  head.add(face);
  const c = b.collar;
  const collar = group([...c.at] as [number, number, number]);
  collar.rotation.z = c.turn;
  collar.add(piece(mesh(((x, y, z) => { const d = hypot(max(0, abs(hypot(x, z / c.squash) - c.r) - 0.0015), max(0, abs(y) - 0.0085)) - 0.0035; return d; }) as Sdf, { from: [-0.16, -0.03, -0.16], to: [0.16, 0.03, 0.16] }, 0.005), plain(c.color, 0.5)));
  const metal = { kind: 'metal', color: '#D8C79A', rough: 0.3, metal: 1 } as const;
  collar.add(piece(mesh(ring([0, 0, 0], 0.0075, 0.0016), { from: [-0.012, -0.004, -0.012], to: [0.012, 0.004, 0.012] }, 0.0018), metal, [c.r + 0.009, -0.012, 0], [Math.PI / 2, 0, 0]), piece(pill(0.0165, 0.004, 0.4, 28), metal, [c.r + 0.02, -0.033, 0], [0, 0, Math.PI / 2 + 0.42]));
  put(collar);
  return { root, put, tail, face, legs, skin };
}

const DARK = plain('#17110F', 0.32, { coat: 0.6 });
const HR: Bounds = { from: [-0.16, -0.16, -0.14], to: [0.16, 0.17, 0.26] };

/** Brown eyes with a black rim, a wet nose with nostrils, black lips, and the tongue out. */
function features(face: Group, skin: Sdf, gap: Sdf, { eye: [ex, ey], iris, nose: [ny, nz], wide, tongue }: { eye: [number, number]; iris: string; nose: [number, number]; wide: number; tongue: P3[] }): void {
  for (const s of [-1, 1]) {
    const z = touch(skin, s * ex, ey, 0.3);
    const n = slope(skin, s * ex, ey, z, 0.012);
    const r = 0.0128;
    const mid: P3 = [s * ex - n.x * r * 0.42, ey - n.y * r * 0.42, z - n.z * r * 0.42];
    // The rim is a drop that points to the nose.
    const rim = melt(0.006, ellipsoid(mid, [r * 1.2, r * 1.04, r * 1.12]), sphere([mid[0] - s * r * 1.02, mid[1] - r * 0.34, mid[2] + r * 0.32], r * 0.36), sphere([mid[0] + s * r * 0.95, mid[1] + r * 0.12, mid[2] - r * 0.02], r * 0.4));
    face.add(piece(mesh(rim, HR, 0.0032), DARK));
    const look: P3 = [mid[0] + n.x * r * 0.4 - s * 0.0012, mid[1] + n.y * r * 0.4, mid[2] + n.z * r * 0.4 + 0.0016];
    const [deep, mild] = [new Color().setStyle('#0B0707', ''), new Color().setStyle(iris, '')];
    const [ax, ay, az] = [s * 0.25, 0.04, 0.96];
    face.add(piece(painted(mesh(sphere(look, r * 0.86), { from: [look[0] - 0.016, look[1] - 0.016, look[2] - 0.016], to: [look[0] + 0.016, look[1] + 0.016, look[2] + 0.016] }, 0.0017), (x, y, w, _i, out) => {
      const c = ((x - look[0]) * ax + (y - look[1]) * ay + (w - look[2]) * az) / (r * 0.86);
      const a = Math.acos(max(-1, min(1, c)));
      return out.copy(deep).lerp(mild, smooth(0.36, 0.5, a) * (1 - smooth(0.88, 1.06, a)) * (0.75 + 0.5 * clamp(-(y - look[1]) / r)));
    }), plain('#FFFFFF', 0.06, { coat: 1 })));
    face.add(piece(mesh(sphere([look[0] + 0.0034, look[1] + 0.0046, look[2] + r * 0.76], 0.0025), HR, 0.0013), plain('#FFFFFF', 0.3, { glow: 0.4 })));
  }
  // The nose: wide on top, with a line down to the lips.
  const tip = melt(0.008, ellipsoid([0, ny + 0.003, nz], [wide, wide * 0.62, wide * 0.72]), ellipsoid([0, ny - wide * 0.45, nz - 0.001], [wide * 0.56, wide * 0.52, wide * 0.6]));
  const nostrils = [-1, 1].map((s) => roll([[s * wide * 0.4, ny - wide * 0.02, nz + wide * 0.62], [s * wide * 0.78, ny - wide * 0.16, nz + wide * 0.36]], [wide * 0.17, wide * 0.1], 0.004));
  face.add(piece(mesh(carve(0.003, tip, ...nostrils), { from: [-0.05, ny - 0.05, nz - 0.04], to: [0.05, ny + 0.04, nz + 0.04] }, 0.0026), plain('#1A1312', 0.3, { coat: 0.8 })));
  const line: P3[] = [0.7, 0.95, 1.2].map((t) => { const y = ny - wide * t; return [0, y, touch(skin, 0, y, 0.3) - 0.0009]; });
  face.add(piece(hose(line, 0.0016, 12, 6), DARK));
  // Black lips all around the open mouth, and the dark inside.
  face.add(piece(mesh(common(0.002, inflate(gap, 0.0022), inflate(skin, 0.0008)), HR, 0.0028), DARK));
  face.add(piece(mesh(common(0.002, inflate(gap, 0.0045), inflate(skin, -0.004)), HR, 0.005), plain('#5A2325', 0.6)));
  const flat = roll(tongue, [0.0135, 0.0165, 0.0165, 0.0115], 0.012);
  face.add(piece(mesh(((x, y, z) => flat(x * 0.92, y, z) + 0.0022 * Math.exp(-((x / 0.003) ** 2))) as Sdf, HR, 0.0038), plain('#E2747C', 0.35, { soft: 0.3, coat: 0.4 })));
}

const mixed = (stops: [Color, (x: number, y: number, z: number) => number][], base: Color) => (x: number, y: number, z: number, out: Color): Color => {
  out.copy(base);
  for (const [c, k] of stops) out.lerp(c, clamp(k(x, y, z)));
  return out;
};
const ink = (hex: string) => new Color().setStyle(hex, '');

/** Fred: a golden retriever, broad and low, with a red coat, feathers on the chest, legs and tail, and a calm face. */
export function golden(): Group {
  const [base, deep, light, pale] = ['#BB6C2E', '#8E4B1C', '#D08E4A', '#DFAF72'].map(ink);
  const grain = (x: number, y: number, z: number) => noise(x * 26, y * 34, z * 34);
  const tone = mixed([
    [deep, (x, y, z) => smooth(0.4, 0.47, y) * 0.35 + (grain(x, y, z) - 0.5) * 0.7],
    [light, (x, y, z) => (1 - smooth(0.2, 0.33, y)) * 0.55 + (grain(z + 3, x, y) - 0.55) * 0.8],
    [pale, (_x, y) => (1 - smooth(0.02, 0.09, y)) * 0.35],
  ], base);
  const fur = (part: Sdf, _area: Bounds, way: P3): Sdf => dented(part, (x, y, z) => locks(way, 0.0036, 50, 9)(x, y, z) + locks(way, 0.0022, 100, 16)(x, y, z));
  const { root, put, tail, face, legs, skin } = frame({
    name: 'golden', front: [0.128, 0.325, 0.062], back: [-0.168, 0.335, 0.06], bone: 1.18, muscle: 1.08, paw: 1.2, neck: [0.238, 0.52, 0], head: 1.12, tone, nail: '#3A2A22',
    collar: { at: [0.178, 0.47, 0], turn: -0.7, r: 0.1015, squash: 0.95, color: '#2F62D9' },
  }, fur);
  const room: Bounds = { from: [-0.34, 0.1, -0.2], to: [0.36, 0.62, 0.2] };
  const torso = melt(0.08,
    ellipsoid([0.075, 0.335, 0], [0.158, 0.115, 0.098]), ellipsoid([-0.07, 0.35, 0], [0.15, 0.092, 0.086]), ellipsoid([-0.165, 0.357, 0], [0.09, 0.09, 0.086]),
    ellipsoid([0.15, 0.335, 0], [0.07, 0.088, 0.076]), roll([[0.1, 0.4, 0], [0.165, 0.455, 0], [0.206, 0.525, 0]], [0.09, 0.082, 0.068], 0.05), roll([[0.06, 0.42, 0], [0.178, 0.566, 0]], [0.05, 0.056], 0.05));
  put(skin(dented(torso, (x, y, z) => locks([-1, -0.42, 0], 0.0066, 40, 7)(x, y, z) + locks([-1, -0.55, 0], 0.003, 96, 16)(x, y, z)), room, 0.0066));
  const strands = (parts: Sdf[], area: Bounds, k = 0.007): Sdf => dented(melt(k, ...parts), locks([-0.3, -1, 0], 0.0036, 92, 15));
  const rnd = dice(17);
  /** Feathers get lighter to their tips. */
  const feather = (area: Bounds, part: Sdf, cell: number, top: number, long: number) => piece(painted(mesh(part, area, cell), (x, y, z, _i, out) => out.copy(light).lerp(pale, clamp((top - y) / long + (noise(x * 40, y * 12, z * 40) - 0.5) * 0.9)).lerp(base, clamp(1.1 - (top - y) / long * 1.7))), plain('#FFFFFF', 0.78, { soft: 0.5 }));
  // The chest: rows of locks that fall one over the other.
  const ruff: Sdf[] = [];
  for (let i = 0; i < 74; i++) {
    const down = i / 73;
    const y = 0.462 - down * 0.19;
    const a = (((i * 0.618) % 1) - 0.5) * 2.5 + (rnd() - 0.5) * 0.2;
    const out = 0.262 - max(0, down - 0.45) * 0.085 + rnd() * 0.008;
    const [px, pz] = [out - 0.058 + 0.058 * Math.cos(a), sin(a) * (0.094 - down * 0.012)];
    const long = 0.07 + rnd() * 0.05;
    ruff.push(lock([px - 0.02, y + 0.03, pz * 0.86], [px + 0.003, y - long * 0.4, pz], [px - 0.022, y - long, pz * 0.84 + (rnd() - 0.5) * 0.026], 0.0135 + rnd() * 0.004));
  }
  put(feather(room, strands(ruff, room, 0.009), 0.0058, 0.48, 0.3));
  // Under the belly, and the trousers behind.
  const belly: Sdf[] = [];
  for (const s of [-1, 0, 1]) for (let i = 0; i < 10; i++) { const x = 0.12 - i * 0.03 + rnd() * 0.01; const long = 0.05 + rnd() * 0.022 - i * 0.0016; belly.push(lock([x, 0.262 + i * 0.0028, s * 0.045], [x - 0.012, 0.262 + i * 0.0028 - long * 0.5, s * 0.042], [x - 0.036, 0.262 + i * 0.0028 - long, s * 0.034], 0.018)); }
  put(feather(room, strands(belly, room), 0.0062, 0.27, 0.075));
  for (const s of ['Left', 'Right']) {
    const area: Bounds = { from: [-0.17, -0.27, -0.08], to: [0.1, 0.12, 0.08] };
    const behind: Sdf[] = [];
    for (let j = 0; j < 9; j++) { const y = 0.045 - j * 0.017; const z = ((j % 3) - 1) * 0.017; const long = 0.068 + rnd() * 0.02; behind.push(lock([-0.05 + j * 0.0036, y, z], [-0.074 + j * 0.004, y - long * 0.42, z * 1.1], [-0.082 + j * 0.0052, y - long, z * 0.7], 0.0185)); }
    legs[`back${s}`].add(feather(area, strands(behind, area), 0.006, 0.05, 0.2));
    const arm: Sdf[] = [];
    for (let j = 0; j < 8; j++) { const y = -0.06 - j * 0.0165; const z = ((j % 3) - 1) * 0.009; const long = 0.052 + rnd() * 0.014 - j * 0.0026; arm.push(lock([-0.026 + j * 0.0022, y, z], [-0.044 + j * 0.0022, y - long * 0.42, z], [-0.052 + j * 0.0026, y - long, z * 0.6], 0.0135)); }
    legs[`front${s}`].add(feather(area, strands(arm, area), 0.0056, -0.05, 0.16));
  }
  // The tail is a flag: it rises from the back, and long fur hangs all along it.
  const spine: P3[] = [[0.03, -0.014, 0], [-0.05, 0.022, 0], [-0.13, 0.082, 0], [-0.195, 0.16, 0], [-0.222, 0.24, 0], [-0.212, 0.3, 0]];
  const air: Bounds = { from: [-0.38, -0.15, -0.09], to: [0.09, 0.4, 0.09] };
  const plume: Sdf[] = [];
  for (let i = 0; i < 30; i++) {
    const t = 0.55 + (i / 29) * 4.35;
    const k = min(4, floor(t));
    const u = t - k;
    const [x, y] = [0, 1].map((c) => spine[k][c] + (spine[k + 1][c] - spine[k][c]) * u);
    const long = 0.135 * sin(0.5 + (i / 29) * 2.0) + 0.012;
    const z = ((i % 3) - 1) * 0.015;
    const high = smooth(2.6, 4.9, t);
    plume.push(lock([x + 0.004, y - 0.006, z * 0.5], [x - long * (0.42 + high * 0.1), y - long * (0.38 - high * 0.3), z], [x - long * (0.74 + high * 0.2), y - long * (0.86 - high * 0.75), z * 0.8 + (rnd() - 0.5) * 0.018], 0.0205 - high * 0.0075));
  }
  for (let i = 0; i < 7; i++) plume.push(lock([-0.215, 0.262 + i * 0.004, (i % 3 - 1) * 0.008], [-0.214 - i * 0.007, 0.312 - i * 0.004, (i % 3 - 1) * 0.013], [-0.196 - i * 0.017, 0.362 - i * 0.012, (i % 3 - 1) * 0.008], 0.0125));
  tail.add(piece(painted(mesh(dented(melt(0.012, roll(spine, [0.034, 0.029, 0.023, 0.017, 0.011, 0.004], 0.03)), locks([-1, 1, 0], 0.005, 50, 9)), air, 0.0076), (x, y, z, _i, out) => out.copy(base).lerp(deep, clamp((grain(x, y, z) - 0.4) * 1.2))), plain('#FFFFFF', 0.74, { soft: 0.45 })));
  tail.add(piece(painted(mesh(dented(melt(0.008, ...plume), locks([-0.7, -0.5, 0], 0.004, 92, 14)), air, 0.0064), (x, y, z, _i, out) => {
    // How far it is from the bone of the tail.
    let near = 9;
    for (const p of spine) near = min(near, hypot(x - p[0], y - p[1]));
    return out.copy(base).lerp(light, clamp((near - 0.03) * 14)).lerp(pale, clamp((near - 0.08) * 8 + (noise(x * 40, y * 40, z * 40) - 0.6)));
  }), plain('#FFFFFF', 0.78, { soft: 0.5 })));

  // The head: a broad skull, a clear stop, a square muzzle and soft lips.
  const skull = melt(0.045,
    ellipsoid([0, 0.044, -0.012], [0.08, 0.07, 0.092]), ellipsoid([0.047, 0.0, 0.022], [0.043, 0.05, 0.058]), ellipsoid([-0.047, 0.0, 0.022], [0.043, 0.05, 0.058]),
    roll([[0, 0.012, 0.06], [0, 0.004, 0.152]], [0.05, 0.036], 0.03));
  const brows = melt(0.026, skull, ellipsoid([0.034, 0.07, 0.056], [0.024, 0.017, 0.024]), ellipsoid([-0.034, 0.07, 0.056], [0.024, 0.017, 0.024]), ellipsoid([0.022, -0.012, 0.13], [0.026, 0.029, 0.05]), ellipsoid([-0.022, -0.012, 0.13], [0.026, 0.029, 0.05]));
  const jaw = roll([[0, -0.034, 0.02], [0, -0.062, 0.075], [0, -0.071, 0.13]], [0.04, 0.027, 0.0205], 0.03);
  const gap: Sdf = (x, y, z) => { const mid = -0.03 - 0.115 * (z - 0.05) + 0.1 * abs(x); const open = 0.0135 * smooth(0.07, 0.16, z) + 0.0008; return max(abs(y - mid) - open, 0.066 - z, abs(x) - 0.075) * 0.9; };
  const calm = carve(0.012, melt(0.024, brows, jaw), ellipsoid([0.041, 0.043, 0.09], [0.018, 0.013, 0.016]), ellipsoid([-0.041, 0.043, 0.09], [0.018, 0.013, 0.016]));
  const bare = carve(0.004, calm, gap);
  const furry = dented(bare, (x, y, z) => locks([0, -0.25, -1], 0.0036, 66, 12)(x, y, z) * smooth(0.13, 0.03, z));
  face.add(piece(painted(mesh(furry, HR, 0.0058), (x, y, z, _i, out) => {
    out.copy(base).lerp(deep, clamp((grain(x * 1.4, y * 1.4, z * 1.4) - 0.45) * 0.9 + smooth(0.07, 0.12, y) * 0.3));
    // Lighter over the eyes, on the lips and on the chin.
    out.lerp(light, clamp(0.75 * smooth(0.085, 0.15, z) + 0.5 * smooth(0, -0.05, y) + 0.4 * Math.exp(-(((abs(x) - 0.03) / 0.018) ** 2) - ((y - 0.07) / 0.012) ** 2)));
    return out.lerp(pale, 0.5 * smooth(0.1, 0.17, z) * smooth(0.02, -0.02, y));
  }), plain('#FFFFFF', 0.72, { soft: 0.4 })));
  features(face, bare, gap, { eye: [0.0415, 0.041], iris: '#6B3A17', nose: [0.021, 0.182], wide: 0.0215, tongue: [[0, -0.045, 0.085], [0, -0.046, 0.142], [0.004, -0.06, 0.172], [0.007, -0.098, 0.176]] });
  // Ears that start over the eyes and hang to the jaw, with waves of darker fur.
  for (const s of [-1, 1]) {
    const flap = melt(0.026, roll([[s * 0.06, 0.088, -0.014], [s * 0.088, 0.074, -0.01]], [0.019, 0.02], 0.03), ellipsoid([s * 0.098, 0.03, -0.002], [0.0145, 0.052, 0.042]), roll([[s * 0.1, 0.0, 0.004], [s * 0.1, -0.052, 0.014]], [0.024, 0.012], 0.03));
    const edge = [-2, -1, 0, 1, 2].map((i) => lock([s * 0.101, 0.012 - abs(i) * -0.006, 0.004 + i * 0.012], [s * 0.103, -0.03 + abs(i) * 0.006, 0.008 + i * 0.012], [s * 0.098, -0.07 + abs(i) * 0.013, 0.014 + i * 0.0105], 0.0125));
    face.add(piece(painted(mesh(dented(melt(0.008, flap, ...edge), locks([0, -1, 0.12], 0.0042, 62, 10)), HR, 0.0056), (x, y, z, _i, out) => out.copy(deep).lerp(base, clamp((noise(x * 50, y * 14, z * 50) - 0.4) * 1.3)).lerp(light, 0.45 * smooth(-0.02, -0.07, y))), plain('#FFFFFF', 0.74, { soft: 0.4 })));
  }
  return root;
}

/** Barney: a dalmatian, strong and tall, white, with spots of every size, and black around the eyes and on the ears. */
export function dalmatian(): Group {
  const black = plain('#1B191B', 0.5, { soft: 0.2 });
  const [white, warm, pink] = ['#F5F2EC', '#E3DBD2', '#E3BDB2'].map(ink);
  /** Spots fall by lot over a surface. Each one is two or three drops that ran together, so that none is round. */
  const spots = (skin: Sdf, area: Bounds, seed: number, [n, least, most]: [number, number, number], ok: (p: P3) => boolean = () => true, tight = 1.12, fixed: { p: P3; r: number }[] = []): Sdf | undefined => {
    const rnd = dice(seed);
    const all: { p: P3; r: number }[] = [...fixed];
    for (let tries = 0; tries < 9000 && all.length < n; tries++) {
      const q = [0, 1, 2].map((i) => area.from[i] + rnd() * (area.to[i] - area.from[i])) as [number, number, number];
      // Falls to the surface.
      for (let i = 0; i < 24; i++) { const d = skin(...q); if (abs(d) < 5e-4) break; const s = slope(skin, ...q, 0.004); q[0] -= s.x * d; q[1] -= s.y * d; q[2] -= s.z * d; }
      // The big ones come first, and the small ones fill what is left.
      const r = least + rnd() ** 1.7 * (most - least) * (1 - 0.6 * (tries / 9000));
      if (abs(skin(...q)) > 2e-3 || !ok(q) || all.some(({ p, r: o }) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < (r + o) * tight + 0.003)) continue;
      all.push({ p: q, r });
    }
    if (!all.length) return undefined;
    const drops = all.flatMap(({ p, r }, i): Sdf[] => {
      if (i < fixed.length) return [sphere(p, r)];
      const turn = () => (rnd() - 0.5) * r * 1.15;
      return [ellipsoid(p, [r * (0.8 + rnd() * 0.3), r * (0.75 + rnd() * 0.3), r * (0.8 + rnd() * 0.3)]), sphere([p[0] + turn(), p[1] + turn(), p[2] + turn()], r * 0.62), ...(rnd() > 0.5 ? [sphere([p[0] + turn(), p[1] + turn(), p[2] + turn()], r * 0.5)] : [])];
    });
    return common(0.002, inflate(skin, 0.0017), join(...drops));
  };
  const tone = mixed([
    [warm, (x, y, z) => (noise(x * 14, y * 14, z * 14) - 0.5) * 0.5 + 0.35 * (1 - smooth(0.24, 0.32, y))],
    [pink, (x, y, z) => 0.4 * (1 - smooth(0.255, 0.285, y)) * smooth(0.24, 0.25, y) * (1 - smooth(-0.02, 0.05, x)) * smooth(0.045, 0.025, abs(z))],
  ], white);
  const { root, put, tail, face, skin } = frame({
    name: 'dalmata', front: [0.122, 0.345, 0.054], back: [-0.165, 0.355, 0.056], bone: 1.0, muscle: 1.0, paw: 1.04, neck: [0.226, 0.56, 0], head: 1.08, tone, nail: '#2A2524',
    collar: { at: [0.178, 0.498, 0], turn: -0.66, r: 0.0735, squash: 0.9, color: '#D9261C' },
  }, (part) => part, (part, area, into, seed) => {
    const upper = seed < 30;
    // Fewer below the hock.
    const it = spots(part, upper ? { from: [-0.08, -0.2, -0.07], to: [0.07, 0.07, 0.07] } : area, seed, upper ? [30, 0.0065, 0.0175] : [seed < 40 ? 11 : 6, 0.0045, 0.0095], ([x, y]) => (upper ? y < 0.07 && y > -0.2 : y < 0.005 && y > -0.12) && abs(x) < 0.15);
    if (it) into.add(piece(mesh(it, area, 0.0046), black));
  });
  const room: Bounds = { from: [-0.32, 0.16, -0.15], to: [0.32, 0.64, 0.15] };
  // Deep in the chest, and thin at the waist, with the blades of the shoulders and the hips under the skin.
  const torso = melt(0.07,
    ellipsoid([0.075, 0.352, 0], [0.142, 0.108, 0.08]), ellipsoid([-0.07, 0.376, 0], [0.142, 0.073, 0.068]), ellipsoid([-0.16, 0.378, 0], [0.084, 0.078, 0.076]),
    ellipsoid([0.158, 0.34, 0], [0.056, 0.074, 0.058]), roll([[0.092, 0.425, 0], [0.155, 0.478, 0], [0.196, 0.55, 0]], [0.066, 0.06, 0.05], 0.05), roll([[0.06, 0.43, 0], [0.17, 0.598, 0]], [0.036, 0.042], 0.05), ellipsoid([0.098, 0.4, 0.05], [0.045, 0.062, 0.026]), ellipsoid([0.098, 0.4, -0.05], [0.045, 0.062, 0.026]));
  put(skin(torso, room, 0.0086));
  put(piece(mesh(spots(torso, { from: [-0.26, 0.25, -0.1], to: [0.25, 0.56, 0.1] }, 4, [120, 0.0065, 0.0235])!, room, 0.0048), black));
  const thin = roll([[0.02, -0.012, 0], [-0.06, -0.006, 0], [-0.14, 0.022, 0], [-0.21, 0.078, 0], [-0.25, 0.15, 0], [-0.262, 0.2, 0]], [0.026, 0.0205, 0.0165, 0.0125, 0.008, 0.0035], 0.02);
  const air: Bounds = { from: [-0.3, -0.06, -0.05], to: [0.07, 0.24, 0.05] };
  tail.add(skin(thin, air, 0.0066, [-0.23, 0.42, 0]), piece(mesh(spots(thin, air, 9, [11, 0.0055, 0.0115], ([x]) => x < -0.01)!, air, 0.0042), black));

  // The head: long, flat on top, with a square muzzle.
  const skull = melt(0.04,
    ellipsoid([0, 0.046, -0.012], [0.068, 0.06, 0.086]), ellipsoid([0.04, 0.004, 0.018], [0.036, 0.044, 0.054]), ellipsoid([-0.04, 0.004, 0.018], [0.036, 0.044, 0.054]),
    roll([[0, 0.016, 0.06], [0, 0.007, 0.162]], [0.043, 0.0315], 0.03));
  const brows = melt(0.024, skull, ellipsoid([0.031, 0.066, 0.052], [0.021, 0.015, 0.022]), ellipsoid([-0.031, 0.066, 0.052], [0.021, 0.015, 0.022]), ellipsoid([0.02, -0.012, 0.138], [0.0235, 0.029, 0.052]), ellipsoid([-0.02, -0.012, 0.138], [0.0235, 0.029, 0.052]));
  const jaw = roll([[0, -0.03, 0.02], [0, -0.056, 0.08], [0, -0.0635, 0.138]], [0.034, 0.0225, 0.018], 0.03);
  const gap: Sdf = (x, y, z) => { const mid = -0.028 - 0.105 * (z - 0.05) + 0.1 * abs(x); const open = 0.0115 * smooth(0.075, 0.17, z) + 0.0008; return max(abs(y - mid) - open, 0.07 - z, abs(x) - 0.07) * 0.9; };
  const calm = carve(0.011, melt(0.022, brows, jaw), ellipsoid([0.038, 0.041, 0.087], [0.016, 0.012, 0.015]), ellipsoid([-0.038, 0.041, 0.087], [0.016, 0.012, 0.015]));
  const bare = carve(0.004, calm, gap);
  face.add(piece(painted(mesh(bare, HR, 0.0056), (x, y, z, _i, out) => out.copy(white).lerp(warm, clamp((noise(x * 30, y * 30, z * 30) - 0.5) * 0.6)).lerp(pink, 0.3 * smooth(0.14, 0.18, z) * smooth(0.03, 0, y))), plain('#FFFFFF', 0.52, { soft: 0.25 })));
  // The black around the eyes, and the spots on the forehead, on the cheeks and on the muzzle.
  const eyes: { p: P3; r: number }[] = [];
  for (const [x, y, r] of [[0.041, 0.043, 0.0235], [0.052, 0.058, 0.0165], [0.05, 0.03, 0.0135], [-0.04, 0.044, 0.0215], [-0.05, 0.034, 0.0175], [-0.036, 0.062, 0.0125]] as const) eyes.push({ p: [x, y, touch(bare, x, y, 0.3)], r });
  const all = spots(bare, { from: [-0.09, -0.07, -0.09], to: [0.09, 0.11, 0.19] }, 23, [58, 0.0035, 0.0125], ([x, y, z]) => !(z > 0.165 && y > -0.02) && gap(x, y, z) > 0.004, 1.14, eyes)!;
  face.add(piece(mesh(all, HR, 0.0042), black));
  features(face, bare, gap, { eye: [0.0385, 0.04], iris: '#5A3418', nose: [0.0225, 0.1885], wide: 0.02, tongue: [[0, -0.04, 0.095], [0, -0.041, 0.15], [-0.003, -0.052, 0.178], [-0.006, -0.08, 0.183]] });
  // Ears high on the head: thin, folded, black, with some white that shows through at the base.
  for (const s of [-1, 1]) {
    const flap = carve(0.006, melt(0.02, roll([[s * 0.05, 0.087, -0.02], [s * 0.077, 0.082, -0.016]], [0.0135, 0.0155], 0.02), ellipsoid([s * 0.0855, 0.036, -0.004], [0.0085, 0.05, 0.0365]), roll([[s * 0.0865, 0.01, 0.008], [s * 0.084, -0.028, 0.018]], [0.0165, 0.007], 0.02)), roll([[s * 0.1, 0.065, 0.0], [s * 0.098, 0.0, 0.012]], [0.007, 0.004], 0.01));
    face.add(piece(painted(mesh(flap, HR, 0.0046), (x, y, z, _i, out) => out.setStyle('#1B191B', '').lerp(white, smooth(0.6, 0.66, noise(x * 60 + s * 7, y * 60, z * 60)) * smooth(0.03, 0.07, y) * 0.92)), plain('#FFFFFF', 0.5, { soft: 0.2 })));
  }
  return root;
}

export function joint(name: string, place: P3): Group {
  const it = group(place);
  it.name = name;
  it.userData.joint = true;
  return it;
}
