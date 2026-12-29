import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, Mesh, MeshBasicNodeMaterial } from 'three/webgpu';
import { abs, attribute, color, exp, float, floor, fract, fwidth, max, min, mix, positionWorld, cameraPosition, sin, smoothstep, step, uniform, vec2, dot } from 'three/tsl';
import type { Air } from '../paint.ts';
import type { Shot } from '../look.ts';
import type { LiveSet } from '../world.ts';
import { clamp, lerp, mixShots, ramp } from './common.ts';

type N = any;
type P3 = [number, number, number];

/** From the sign with the name to the wall of the house at the end of the avenue, in metres. The page gets there in fewer. */
export const AVENUE = 36;
/** The sign: where it starts on the left, how wide it is, and how high its feet are. The avenue passes under its first line, beside the second one. */
export const SIGN = { left: -6.75, width: 9.3, foot: 0.3 } as const;
/** The window of the house, that is also the one of the room behind it. */
export const PANE = { y: 1.62, w: 1.5, h: 1.5, z: 0 } as const;

const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export interface Tower { readonly x: number; readonly z: number; readonly w: number; readonly d: number; readonly h: number; readonly seed: number; /** Metres from its wall to the bus of light in the middle of the avenue. */ readonly near: boolean }
/** Two rows on each side: the first one makes the avenue, and the second one makes the city. */
export const TOWERS: readonly Tower[] = (() => {
  const roll = dice(11);
  const out: Tower[] = [];
  for (const s of [-1, 1]) {
    for (let x = s < 0 ? 5.5 : 3.2, i = 0; x < AVENUE - 3; i++) {
      const w = 3.1 + roll() * 1.7;
      const d = 3.6 + roll() * 2;
      // They get lower to the house, so that the sky opens behind it.
      const h = (7 + roll() * 9) * lerp(1.15, 0.72, x / AVENUE);
      out.push({ x: x + w / 2, z: s * (5.6 + roll() * 0.9 + d / 2), w, d, h, seed: roll(), near: true });
      x += w + 0.9 + roll() * 0.9;
    }
    for (let x = 0; x < AVENUE + 6;) {
      const w = 4 + roll() * 2.4;
      const h = (15 + roll() * 15) * lerp(1.1, 0.7, x / AVENUE);
      out.push({ x: x + w / 2, z: s * (15.5 + roll() * 5), w, d: 5, h, seed: roll(), near: false });
      x += w + 1.6 + roll() * 2.4;
    }
  }
  return out;
})();

/** Wide screens see the sign from near, and a little from the side of the avenue. A phone goes back until the whole name fits. */
const COVER: Shot = { at: [-12.8, 1.12, 0.35], look: [-4.8, 1.12, -0.4], fov: 34, focus: [13, 40, 0.5] };
const COVER_TALL: Shot = { at: [-26.5, 1.25, -1.2], look: [-18.5, 0.72, -1.36], fov: 50, focus: [26, 50, 0.4] };
const curve = (t: number): number => { const s = clamp(t); return s < 1 ? lerp(s, s * s * (3 - 2 * s), 0.75) : 1; };
/**
 * One take: under the name, along the avenue, and in through the window of the house. `x` counts the metres of the page from the
 * window, and `long` is how many of them there are until it. Both sets use it, each one from its own zero.
 */
export function flight(x: number, long: number, tall: number, window = 0): Shot {
  const t = clamp((x + long) / long);
  const from = mixShots(COVER, COVER_TALL, tall);
  const go = curve(t);
  const end = -1.15;
  const start = from.at[0] - AVENUE;
  const at = lerp(start, end, go) + Math.max(0, x) * 1.05;
  // Low under the beam of the sign, then up to see the avenue, and down to the window.
  const y = lerp(from.at[1], PANE.y + 0.12, ramp(at, -AVENUE + 1, -6)) + 1.5 * ramp(at, -AVENUE + 1.5, -AVENUE + 13) * (1 - ramp(at, -17, -4.5)) - (from.at[1] - 1.05) * ramp(at, start + 2, -AVENUE - 2) * (1 - ramp(at, -AVENUE, -AVENUE + 6));
  const z = lerp(from.at[2], 0, ramp(at, start, -AVENUE - 1.5));
  const ahead: Shot = { at: [at, y, z], look: [at + 8, lerp(y, PANE.y, 0.55) + (x > 0 ? 0 : 0), lerp(z, 0, 0.7)], fov: lerp(44, 58, tall), focus: [lerp(12, 7, ramp(at, -10, -2)), 26, 0.45] };
  const first: Shot = { ...from, at: [at, y, z], look: [at + 8, y + from.look[1] - from.at[1], z + from.look[2] - from.at[2]] };
  const shot = mixShots(first, ahead, ramp(at, start + 1, -AVENUE + 3));
  return { ...shot, at: [shot.at[0] + window, shot.at[1], shot.at[2]], look: [shot.look[0] + window, shot.look[1], shot.look[2]] };
}

export interface City { /** From 0, only a few windows, to 1, every light on. */ readonly power: N }

const hash = (p: N): N => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));
function mesh(set: LiveSet, attributes: Record<string, [number[], number]>, index: number[], colour: N): void {
  const g = new BufferGeometry();
  for (const [name, [values, size]] of Object.entries(attributes)) g.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
  g.setIndex(index);
  const it = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false });
  // The air of the evening takes the light that comes from far away.
  const away: N = smoothstep(16, 74, positionWorld.sub(cameraPosition).length());
  it.colorNode = colour.mul(float(1).sub(away.mul(0.72)));
  const all = new Mesh(g, it);
  all.frustumCulled = false; all.renderOrder = 3;
  set.extra.add(all);
}

/** The sky close to the ground, with the rest of the city against it. It also hides the room until the camera goes in through the window. */
function dusk(set: LiveSet, air: Air, power: N): void {
  const [far, high, x] = [70, 52, AVENUE - 0.12];
  const [w, low, top] = [PANE.w / 2 + 0.02, PANE.y - PANE.h / 2 - 0.02, PANE.y + PANE.h / 2 + 0.02];
  const [ps, index]: number[][] = [[], []];
  for (const [z0, z1, y0, y1] of [[-far, -w, 0, high], [w, far, 0, high], [-w, w, top, high], [-w, w, 0, low]]) {
    const q = ps.length / 3;
    ps.push(x, y0, z0, x, y0, z1, x, y1, z1, x, y1, z0);
    index.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(ps), 3));
  g.setIndex(index);
  const it = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  const [y, z]: N[] = [positionWorld.y, positionWorld.z];
  const tone = (hex: string): N => color(new Color(hex));
  const up: N = smoothstep(0, 1, y.div(34).clamp(0, 1).pow(0.62));
  const light: N = mix(mix(mix(tone('#B4DDE4'), tone('#5E9FC0'), smoothstep(0, 0.34, up)), tone('#22547E'), smoothstep(0.22, 0.62, up)), tone('#0B2440'), smoothstep(0.5, 1, up));
  // Three rows of buildings, each one paler than the one in front of it.
  let all: N = light.mul(0.62);
  for (const [i, [size, base, grow, veil]] of ([[3.4, 7, 9, 0.6], [2.7, 4.5, 7, 0.38], [2.1, 2.4, 5, 0.16]] as const).entries()) {
    const u: N = z.div(size).add(i * 0.37);
    const k: N = fract(sin(floor(u).mul(47.31).add(i * 11.7)).mul(9731.7));
    const h: N = k.mul(grow).add(base).mul(smoothstep(1, 16, abs(floor(u).mul(size))).mul(0.75).add(0.5));
    const edge: N = fwidth(y).mul(0.8).add(0.02);
    const body: N = float(1).sub(smoothstep(h.sub(edge), h.add(edge), y)).mul(step(0.06, fract(u)));
    const cell: N = vec2(z.div(0.24), y.div(0.34));
    const lit: N = step(0.8, hash(floor(cell).add(i * 5))).mul(step(0.25, fract(cell.x))).mul(step(0.3, fract(cell.y))).mul(power).mul(0.17);
    all = mix(all, mix(tone('#0C2338'), light.mul(0.62), veil).add(tone('#CFEFF5').mul(lit)), body);
  }
  it.colorNode = all;
  void air;
  const mesh = new Mesh(g, it);
  mesh.frustumCulled = false;
  set.extra.add(mesh);
}

/** The light of the city, made on the page: windows on every front, and lines on the ground where the current runs from the plug to each tower. */
export function city(set: LiveSet, air: Air): City {
  const power = uniform(0);
  // How many metres from the sign the current already got, going up the towers too.
  const reach: N = power.mul(74);
  dusk(set, air, power);

  // Windows.
  {
    const [ps, cs, ds, index]: number[][] = [[], [], [], []];
    const front = (a: P3, b: P3, h: number, cols: number, rows: number, seed: number, far: number) => {
      const q = ps.length / 3;
      ps.push(...a, ...b, b[0], h, b[2], a[0], h, a[2]);
      cs.push(0, 0, cols, 0, cols, rows, 0, rows);
      for (let i = 0; i < 4; i++) ds.push(seed, far, i < 2 ? 0 : h);
      index.push(q, q + 1, q + 2, q, q + 2, q + 3);
    };
    for (const { x, z, w, d, h, seed } of TOWERS) {
      const [s, out] = [Math.sign(z), 0.045];
      const rows = Math.round((h - 0.5) / 0.56);
      const inner = z - (s * d) / 2 - s * out;
      const face = x - w / 2 - out;
      const pad = 0.16;
      front(s > 0 ? [x - w / 2 + pad, 0.3, inner] : [x + w / 2 - pad, 0.3, inner], s > 0 ? [x + w / 2 - pad, 0.3, inner] : [x - w / 2 + pad, 0.3, inner], h - 0.25, Math.round(w / 0.36), rows, seed, x + 6);
      front([face, 0.3, z + d / 2 - pad], [face, 0.3, z - d / 2 + pad], h - 0.25, Math.round(d / 0.36), rows, (seed * 7.31) % 1, x + 4);
    }
    const cell: N = attribute('cell', 'vec2');
    const data: N = attribute('data', 'vec3');
    const id: N = floor(cell);
    const at: N = fract(cell);
    // Rooms are a few panes wide, and each floor cuts them in its own places.
    const level: N = hash(vec2(id.y, data.x.mul(53)));
    const room: N = floor(id.x.add(level.mul(7)).div(level.mul(3).add(2)));
    const luck: N = hash(vec2(room, id.y).add(data.x.mul(91)));
    const tone: N = hash(vec2(room, id.y).add(data.x.mul(17)).add(3.7));
    // Whole floors that work until late, or single rooms.
    const works: N = max(step(luck, mix(0.22, 0.46, data.x)), step(level, 0.16));
    const early: N = step(luck, 0.04);
    const when: N = data.y.add(data.z.mul(1.5)).add(luck.mul(9));
    const on: N = max(early.mul(0.6), works.mul(smoothstep(when, when.add(2.5), reach)));
    // From far the panes are smaller than a pixel: then it is their mean that is seen.
    const wide: N = fwidth(cell);
    const pane = (v: N, a: number, b: number, f: N): N => smoothstep(float(a).sub(f), float(a).add(f), v).mul(float(1).sub(smoothstep(float(b).sub(f), float(b).add(f), v)));
    const sharp: N = pane(at.x, 0.05, 0.95, wide.x.mul(0.6).add(0.01)).mul(pane(at.y, 0.24, 0.78, wide.y.mul(0.6).add(0.01)));
    const mask: N = mix(sharp, float(0.48), smoothstep(0.45, 1.1, max(wide.x, wide.y)));
    const breath: N = sin(air.time.mul(0.5).add(luck.mul(40))).mul(0.12).add(0.88);
    const hue: N = mix(mix(color(new Color('#E6F7FF')), color(new Color('#7FE3DA')), smoothstep(0.4, 0.75, tone)), color(new Color('#4FA8E8')), smoothstep(0.78, 0.86, tone));
    mesh(set, { position: [ps, 3], cell: [cs, 2], data: [ds, 3] }, index, hue.mul(on).mul(mask).mul(breath).mul(tone.mul(0.9).add(0.95)));
  }

  // The lines on the ground: a bus along the avenue, and from it one line to the door of each tower, always at the angles of a circuit.
  {
    const [ps, ss, ds, index]: number[][] = [[], [], [], []];
    const Y = 0.014;
    /** `along` is how far the current went when the line starts. */
    const line = (points: [number, number][], along: number, r = 0.03, glow = 1) => {
      for (let i = 0; i < points.length - 1; i++) {
        const [a, b] = [points[i], points[i + 1]];
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [nx, nz] = [(-(b[1] - a[1]) / long) * r * 3, ((b[0] - a[0]) / long) * r * 3];
        const q = ps.length / 3;
        ps.push(a[0] - nx, Y, a[1] - nz, b[0] - nx, Y, b[1] - nz, b[0] + nx, Y, b[1] + nz, a[0] + nx, Y, a[1] + nz);
        ss.push(-3, -3, 3, 3);
        ds.push(along, glow, along + long, glow, along + long, glow, along, glow);
        index.push(q, q + 2, q + 1, q, q + 3, q + 2);
        along += long;
      }
    };
    const pad = (x: number, z: number, along: number, r = 0.13) => line(Array.from({ length: 17 }, (_, i): [number, number] => [x + Math.cos((i / 16) * Math.PI * 2) * r, z + Math.sin((i / 16) * Math.PI * 2) * r]), along, 0.022, 1);
    const lanes = [1.5, 1.72, 1.94, 2.16];
    // From the socket on the sign to the lanes.
    for (const s of [-1, 1]) for (const [i, lane] of lanes.entries()) line([[0.5, s * lane], [AVENUE - 1.6 - i * 0.35, s * lane], [AVENUE - 0.9 - i * 0.35, s * (lane + 0.7)], [AVENUE - 0.9 - i * 0.35, s * 14]], 0.5, 0.022, i % 2 ? 0.55 : 1);
    for (const t of TOWERS) {
      if (!t.near) continue;
      const s = Math.sign(t.z);
      const wall = Math.abs(t.z) - t.d / 2;
      for (const [k, dx] of [[0, -0.5], [1, 0.25], [2, 0.5]] as const) {
        const lane = lanes[3] + 0.0;
        const x = t.x + dx * 1.6;
        const bend = 0.8 + k * 0.45;
        if (x - bend < 1) continue;
        line([[x - bend, s * lane], [x, s * (lane + bend)], [x, s * (wall - (k === 1 ? 0.75 : 0.02))]], x, 0.018, 0.75);
        if (k === 1) pad(x, s * (wall - 0.62), x + 3);
      }
    }
    // On the square in front of the sign the lines come from the cable.
    for (const [i, z] of [-5.9, -4.6, -3.3, 1.1, 3.9, 5.2].entries()) { const [a, b] = [-9.5 + (i % 3) * 1.7, z + (z < 0 ? -1 : 1) * 1.5]; line([[-0.75, z], [-3.2 - (i % 2), z], [-4.7 - (i % 2), b], [a - 3, b]], 1, 0.018, 0.5); pad(a - 3.13, b, 9); }
    const across: N = attribute('side', 'float');
    const data: N = attribute('data', 'vec2');
    const edge: N = fwidth(across).mul(0.8);
    const core: N = float(1).sub(smoothstep(float(1).sub(edge), float(1).add(edge), abs(across)));
    const halo: N = exp(abs(across).mul(-1.5)).mul(0.22).mul(float(1).sub(smoothstep(2.4, 3, abs(across))));
    const there: N = smoothstep(data.x, data.x.add(3), reach.mul(1.25));
    // Small packets that go from the plug to the towers, all the time.
    const run: N = fract(data.x.mul(0.085).sub(air.time.mul(0.34)).add(data.y.mul(3.3)));
    const packet: N = smoothstep(0.86, 0.985, run).mul(float(1).sub(smoothstep(0.985, 1, run)));
    const front: N = exp(abs(data.x.sub(reach.mul(1.25).sub(1.5))).mul(-0.9)).mul(min(power.mul(8), 1)).mul(float(1).sub(smoothstep(0.7, 1, power)));
    const light: N = float(0.05).add(there.mul(0.26).add(packet.mul(there).mul(1.5)).add(front.mul(1.6)));
    mesh(set, { position: [ps, 3], side: [ss, 1], data: [ds, 2] }, index, mix(color(new Color('#25BDB0')), color(new Color('#C9FFF6')), packet.mul(there).mul(0.7)).mul(core.add(halo)).mul(light).mul(data.y));
  }
  return { power };
}
