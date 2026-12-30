import {
  AddEquation, AdditiveBlending, BufferAttribute, BufferGeometry, type CatmullRomCurve3, Color, CustomBlending, DataTexture, DoubleSide, LinearFilter, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, OneFactor,
  OneMinusSrcAlphaFactor, PlaneGeometry, RGBAFormat, Vector3,
} from 'three/webgpu';
import {
  Fn, abs, attribute, cameraPosition, color, cross, dFdx, dFdy, dot, exp, float, floor, fract, fwidth, length, max, min, mix, normalize, normalView, normalWorld, positionLocal, positionView, positionWorld, pow, reflect,
  saturate, sign, sin, smoothstep, step, texture, uniform, varying, vec2, vec3, vec4,
} from 'three/tsl';
import { NAME } from '../../app/generated/name.ts';
import { type Air, ECHO_HIGH } from '../paint.ts';
import { Pond } from '../pond.ts';
import type { Tier } from '../print.ts';
import { SELF_LIT, UNSHAPED } from '../shaped.ts';
import type { LiveSet } from '../world.ts';
import { AVENUE, PANE, POSTS, SIGN, TOWERS, TREES, dice } from './avenida.ts';

// What the page makes by itself for the cover: glass, wet stone, leaves, mist, and the current that runs through all of it.
type N = any;
type P3 = [number, number, number];

export interface City {
  /** From 0, only a few windows, to 1, every light on. */
  readonly power: N;
  /** From 0 to 1, how many letters of the name have light. */
  readonly name: N;
  /** Lays the cable along a line. */
  readonly rope: (line: CatmullRomCurve3) => void;
  /** The blind of the house, that hangs from the top of the window. */
  readonly blind: Mesh;
}

const tone = (hex: string): N => color(new Color(hex));
const hash = (p: N): N => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453));
/** The sky of the evening, by how high one looks: from 0, the horizon, to 1. */
const evening = (up: N): N => mix(mix(mix(tone('#C4EBEE'), tone('#5FA6C6'), smoothstep(0, 0.3, up)), tone('#1F527C'), smoothstep(0.2, 0.58, up)), tone('#081D36'), smoothstep(0.46, 1, up)).mul(0.62);
/** What the air between the eye and a thing does to its colour. */
const veil = (it: N, from = 14, to = 96, most = 0.8): N => mix(it, tone('#3E7C96').mul(0.34), smoothstep(from, to, positionWorld.sub(cameraPosition).length()).mul(most));

function shape(attributes: Record<string, [number[], number]>, index: number[]): BufferGeometry {
  const g = new BufferGeometry();
  for (const [name, [values, size]] of Object.entries(attributes)) g.setAttribute(name, new BufferAttribute(new Float32Array(values), size));
  g.setIndex(index);
  return g;
}
/** Puts something on the set, and its twin in the water. */
function lay(set: LiveSet, g: BufferGeometry, it: MeshBasicNodeMaterial | MeshStandardNodeMaterial, wet?: N, light = false): Mesh {
  const all = new Mesh(g, it);
  all.frustumCulled = false;
  set.extra.add(all);
  if (wet && set.pond) {
    const twin = new MeshBasicNodeMaterial(light ? airy : { side: DoubleSide, fog: false });
    twin.positionNode = it.positionNode;
    twin.fragmentNode = wet;
    set.pond.add(all, twin);
  }
  return all;
}
const airy = { transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false, mrtNode: UNSHAPED };
/** Light with nothing behind it. */
function glowing(set: LiveSet, g: BufferGeometry, light: N, wet?: N): Mesh {
  const it = new MeshBasicNodeMaterial(airy);
  it.colorNode = light;
  const all = lay(set, g, it, wet, true);
  all.renderOrder = 3;
  return all;
}

/** How far the light of the letters goes around them, in the units of the drawing. */
const AROUND = 130;
/** The name out of focus, three times: its light close to the letters, around them, and far away. The page draws it from the lines of the title. */
function blurred(): { map: DataTexture; box: [number, number] } {
  const [, , bw, bh] = NAME.box.split(' ').map(Number);
  const k = 0.36;
  const [w, h] = [Math.round((bw + AROUND * 2) * k), Math.round((bh + AROUND * 2) * k)];
  const pen = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true })!;
  pen.setTransform(k, 0, 0, k, AROUND * k, AROUND * k);
  pen.fillStyle = '#fff';
  pen.fill(new Path2D(NAME.line), 'evenodd');
  const ink = Float32Array.from({ length: w * h }, (_, i) => 0 * i);
  const { data } = pen.getImageData(0, 0, w, h);
  for (let i = 0; i < ink.length; i++) ink[i] = data[i * 4 + 3];
  // Three passes of a box are almost a bell.
  const soft = (from: Float32Array, r: number): Float32Array => {
    let [a, b] = [Float32Array.from(from), new Float32Array(from.length)];
    for (let turn = 0; turn < 6; turn++) {
      const [n, m, step1, step2] = turn % 2 ? [w, h, w, 1] : [h, w, 1, w];
      for (let i = 0; i < n; i++) {
        let sum = 0;
        const at = (j: number) => (j < 0 || j >= m ? 0 : a[i * step2 + j * step1]);
        for (let j = -r; j <= r; j++) sum += at(j);
        for (let j = 0; j < m; j++) { b[i * step2 + j * step1] = sum / (2 * r + 1); sum += at(j + r + 1) - at(j - r); }
      }
      [a, b] = [b, a];
    }
    return a;
  };
  const [near, mid, far] = [soft(ink, 1), soft(ink, 4), soft(ink, 13)];
  const out = new Uint8Array(w * h * 4);
  // Upside down, as the coordinates of the wall.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.set([near, mid, far, ink].map((it) => it[(h - 1 - y) * w + x]), (y * w + x) * 4);
  const map = new DataTexture(out, w, h, RGBAFormat);
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return { map, box: [bw, bh] };
}
/** From a place of the sign, along the avenue and up, to the light that its letters give there. */
function nameLight(name: N): { at: (z: N, y: N) => N; map: DataTexture } {
  const { map, box: [bw, bh] } = blurred();
  const unit = SIGN.width / bw;
  const at = (z: N, y: N): N => {
    const uv: N = vec2(z.sub(SIGN.left).div(unit).add(AROUND).div(bw + AROUND * 2), y.sub(SIGN.foot).div(unit).add(AROUND).div(bh + AROUND * 2));
    // The letters come on from the side of the plug, first the second line and then the first one.
    const along: N = saturate(z.sub(SIGN.left).div(SIGN.width));
    const turn: N = mix(float(4).sub(along.mul(8)).clamp(0, 4), float(4).add(float(1).sub(along).mul(9)), step(SIGN.foot + (bh - 112) * unit, y));
    return (texture(map, uv) as N).mul(smoothstep(turn.div(13).mul(0.9), turn.div(13).mul(0.9).add(0.1), name));
  };
  return { at, map };
}
/** The light behind the letters, in the mist. */
function halo(set: LiveSet, light: (z: N, y: N) => N): void {
  const [x, m] = [0.32, 1.05];
  const [z0, z1, y0, y1] = [SIGN.left - m, SIGN.left + SIGN.width + m, 0.02, 3.75];
  const it: N = light(positionLocal.z, positionLocal.y);
  const glow: N = tone('#46DDD2').mul(it.x.mul(0.24).add(it.y.mul(0.2))).add(tone('#8CE6E4').mul(it.z.mul(0.15)));
  glowing(set, shape({ position: [[x, y0, z0, x, y0, z1, x, y1, z1, x, y1, z0], 3] }, [0, 1, 2, 0, 2, 3]), glow, vec4(glow, positionLocal.y.div(ECHO_HIGH)));
}

/** The sky close to the ground, with the rest of the city against it. It also hides the room until the camera goes in through the window. */
function dusk(set: LiveSet, air: Air, power: N): void {
  const [far, high, x] = [74, 56, AVENUE - 0.12];
  const [w, low, top] = [PANE.w / 2 + 0.02, PANE.y - PANE.h / 2 - 0.02, PANE.y + PANE.h / 2 + 0.02];
  const [ps, index]: number[][] = [[], []];
  for (const [z0, z1, y0, y1] of [[-far, -w, 0, high], [w, far, 0, high], [-w, w, top, high], [-w, w, 0, low]]) {
    const q = ps.length / 3;
    ps.push(x, y0, z0, x, y0, z1, x, y1, z1, x, y1, z0);
    index.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  const it = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false, mrtNode: SELF_LIT });
  const [y, z]: N[] = [positionLocal.y, positionLocal.z];
  const light: N = evening(y.div(36).clamp(0, 1).pow(0.62));
  // Thin clouds, that still have some light from under them.
  const puff = (k: number, seed: number): N => (texture(air.noise, vec2(z.mul(0.0062 * k).add(seed).add(air.time.mul(0.0006)), y.mul(0.021 * k).add(seed))) as N).y;
  const cloud: N = smoothstep(0.5, 0.78, puff(1, 0.31).mul(0.68).add(puff(2.7, 0.67).mul(0.32))).mul(smoothstep(5, 15, y));
  const sky: N = mix(light, mix(tone('#9CCFDA').mul(0.5), tone('#1B4566').mul(0.55), smoothstep(7, 30, y)), cloud.mul(0.62));
  // Four rows of buildings, each one paler than the one in front of it.
  let all: N = sky;
  for (const [i, [size, base, grow, pale]] of ([[4.2, 9, 12, 0.78], [3.3, 6.5, 9, 0.56], [2.6, 4, 7, 0.34], [2.1, 2.2, 4.6, 0.14]] as const).entries()) {
    const u: N = z.div(size).add(i * 0.37 + 0.2);
    const k: N = fract(sin(floor(u).mul(47.31).add(i * 11.7)).mul(9731.7));
    const step2: N = step(0.55, fract(u)).mul(step(0.4, fract(k.mul(7.3)))).mul(1.3);
    const h: N = k.mul(grow).add(base).add(step2).mul(smoothstep(1, 18, abs(floor(u).mul(size))).mul(0.8).add(0.46));
    const edge: N = fwidth(y).mul(0.8).add(0.02);
    const body: N = float(1).sub(smoothstep(h.sub(edge), h.add(edge), y)).mul(step(0.05, fract(u)));
    const cell: N = vec2(z.div(0.15), y.div(0.23));
    const luck: N = hash(floor(cell).add(i * 5));
    // From near one would see that they are all on the same wall. So they lose their edges, as what is out of focus does.
    const soft: N = max(fwidth(cell.y), smoothstep(46, 14, positionWorld.sub(cameraPosition).length()).mul(0.3));
    const hole = (v: N, from: number): N => smoothstep(float(from).sub(soft), float(from).add(soft), v).mul(float(1).sub(smoothstep(float(1).sub(soft), 1, v)));
    // From here a whole floor is only a line of small lights.
    const lit: N = step(0.74, luck).mul(hole(fract(cell.x), 0.3)).mul(hole(fract(cell.y), 0.42)).mul(mix(step(0.97, luck), float(1), power)).mul(fract(luck.mul(57)).mul(0.5).add(0.12)).mul(1 - i * 0.14);
    all = mix(all, mix(tone('#081B2B'), light.mul(0.72), pale).add(mix(tone('#D8F2F6'), tone('#8FDDE6'), fract(luck.mul(31))).mul(lit)), body);
  }
  // The haze of the city holds the last light, low and right behind the house.
  const rest: N = exp(y.mul(-0.16)).mul(exp(z.mul(z).mul(-0.004)));
  it.colorNode = all.add(tone('#A6DEE2').mul(rest).mul(0.4));
  lay(set, shape({ position: [ps, 3], normal: [ps.map((_, i) => (i % 3 ? 0 : -1)), 3] }, index), it, vec4(light.mul(smoothstep(4, 14, y).mul(0.8).add(0.2)).add(tone('#A6DEE2').mul(rest).mul(0.4)), y.div(ECHO_HIGH)));
}

/** Glass on every front, with real rooms behind it: the eye goes in through each pane as it would go in through a window. */
function glass(set: LiveSet, air: Air, power: N, reach: N, fine: boolean): void {
  const [ps, cs, ds, ws, index]: number[][] = [[], [], [], [], []];
  const front = (a: P3, b: P3, h: number, cols: number, rows: number, seed: number, far: number, face: [number, number]) => {
    const q = ps.length / 3;
    const wide = Math.hypot(b[0] - a[0], b[2] - a[2]) / cols;
    ps.push(...a, ...b, b[0], h, b[2], a[0], h, a[2]);
    cs.push(0, 0, cols, 0, cols, rows, 0, rows);
    for (let i = 0; i < 4; i++) { ds.push(seed, far, i < 2 ? 0 : h); ws.push(...face, wide, (h - a[1]) / rows); }
    index.push(q, q + 1, q + 2, q, q + 2, q + 3);
  };
  for (const { x, z, w, d, h, seed } of TOWERS) {
    const [s, out] = [Math.sign(z), 0.03];
    const rows = Math.round((h - 0.34) / 0.56);
    const inner = z - (s * d) / 2 - s * out;
    const face = x - w / 2 - out;
    front(s > 0 ? [x - w / 2, 0.34, inner] : [x + w / 2, 0.34, inner], s > 0 ? [x + w / 2, 0.34, inner] : [x - w / 2, 0.34, inner], h, Math.round(w / 0.42), rows, seed, x + 6, [0, -s]);
    front([face, 0.34, z + d / 2], [face, 0.34, z - d / 2], h, Math.round(d / 0.42), rows, (seed * 7.31) % 1, x + 4, [-1, 0]);
  }
  const cell: N = attribute('cell', 'vec2');
  const data: N = attribute('data', 'vec3');
  const wall: N = attribute('wall', 'vec4');
  /** Which rooms have somebody, and since when. */
  const life = (): { id: N; at: N; seat: N; cols: N; luck: N; hue: N; on: N; wide: N } => {
    const [id, at]: N[] = [floor(cell).toVar(), fract(cell).toVar()];
    // Rooms are a few panes wide, and each floor cuts them in its own places.
    const level: N = hash(vec2(id.y, data.x.mul(53))).toVar();
    const cols: N = floor(level.mul(2.99)).add(2);
    const seat: N = id.x.add(floor(level.mul(7))).add(at.x).div(cols).toVar();
    const room: N = floor(seat);
    const luck: N = hash(vec2(room, id.y).add(data.x.mul(91))).toVar();
    const hue: N = hash(vec2(room, id.y).add(data.x.mul(17)).add(3.7)).toVar();
    // Whole floors that work until late, or single rooms.
    const works: N = max(step(luck, mix(0.24, 0.5, data.x)), step(level, 0.16));
    const when: N = data.y.add(data.z.mul(1.5)).add(luck.mul(9));
    const on: N = max(step(luck, 0.07).mul(0.85), works.mul(smoothstep(when, when.add(2.5), reach))).mul(sin(air.time.mul(0.5).add(luck.mul(40))).mul(0.06).add(0.94));
    return { id, at, seat, cols, luck, hue, on, wide: fwidth(cell).toVar() };
  };
  const shine = (hue: N): N => mix(mix(tone('#C4ECF4'), tone('#86E3DA'), smoothstep(0.5, 0.72, hue)), tone('#5AAEEA'), smoothstep(0.8, 0.88, hue)).mul(fract(hue.mul(7.3)).mul(0.85).add(0.45));
  const pane = (v: N, a: number, b: number, f: N): N => smoothstep(float(a).sub(f), float(a).add(f), v).mul(float(1).sub(smoothstep(float(b).sub(f), float(b).add(f), v)));
  // Light that goes up the walls from the street, once it is there.
  const street: N = exp(positionWorld.y.abs().mul(-0.7)).mul(power).mul(0.035);

  const it = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false, mrtNode: SELF_LIT });
  it.colorNode = Fn(() => {
    const { id, at, seat, cols, luck, hue, on, wide } = life();
    const eye: N = positionWorld.sub(cameraPosition);
    const v: N = normalize(eye).toVar();
    const [out, along]: N[] = [vec3(wall.x, 0, wall.y), vec3(wall.y.negate(), 0, wall.x)];
    // From far the panes are smaller than a pixel: then it is their mean that is seen.
    const blur: N = max(wide.x, wide.y).toVar();
    const near: N = float(1).sub(smoothstep(0.1, 0.42, blur));
    const mask: N = mix(pane(at.x, 0.045, 0.955, wide.x.mul(0.6).add(0.004)).mul(pane(at.y, 0.2, 0.95, wide.y.mul(0.6).add(0.004))), float(0.68), smoothstep(0.45, 1.1, blur));
    let inside: N = float(0.42);
    if (fine) {
      const o: N = vec3(fract(seat), at.y, 0).toVar();
      const d: N = vec3(dot(v, along).div(wall.z.mul(cols)), v.y.div(wall.w), dot(v, out).negate().div(1.25)).toVar();
      const t: N = step(vec3(0), d).sub(o).div(d.add(sign(d).mul(1e-4)).add(1e-5)).toVar();
      const p: N = o.add(d.mul(min(min(t.x, t.y), t.z))).toVar();
      const flat: N = step(t.y, min(t.x, t.z));
      const back: N = step(t.z, min(t.x, t.y));
      const rail: N = smoothstep(0.17, 0.11, abs(fract(p.z.mul(2)).sub(0.5))).mul(pane(p.x, 0.08, 0.92, float(0.02)));
      const roof: N = rail.mul(3.4).add(0.42);
      const desk: N = step(p.y, hash(vec2(floor(p.x.mul(7).add(luck.mul(20))), id.y.add(floor(seat).mul(3)))).mul(0.42).add(0.05));
      const rear: N = mix(p.y.mul(p.y).mul(0.5).add(0.24), float(0.05), desk);
      const side: N = p.y.mul(0.3).add(0.14);
      const seen: N = mix(mix(side, rear, back), mix(float(0.1), roof, step(0, d.y)), flat).mul(float(1).sub(p.z.mul(0.3)));
      // Some blinds are half way down.
      const drop: N = step(hash(id.add(data.x.mul(31))), 0.26).mul(hash(id.yx.add(5.3)).mul(0.75).add(0.1));
      const slat: N = step(at.y, float(0.95).sub(drop.mul(0.75))).oneMinus().mul(step(0.01, drop));
      inside = mix(float(0.42), mix(seen, float(0.34).add(step(0.5, fract(at.y.mul(16))).mul(0.12)), slat), near);
    }
    const room: N = shine(hue).mul(on).mul(inside).mul(1.9).add(tone('#1C4860').mul(hash(id.add(data.x.mul(13))).mul(0.22).add(0.27)).mul(at.y.mul(0.3).add(0.8)));
    // No pane is perfectly straight, and that is what breaks what they reflect.
    const lean: N = vec2(hash(id.add(data.x.mul(7))), hash(id.yx.add(data.x.mul(3)))).sub(0.5);
    const n: N = normalize(out.add(along.mul(lean.x.mul(0.05).add(at.x.sub(0.5).mul(0.035)).mul(near))).add(vec3(0, 1, 0).mul(lean.y.mul(0.045).add(at.y.sub(0.5).mul(0.03)).mul(near)))).toVar();
    const r: N = reflect(v, n).toVar();
    const slope: N = r.z.div(max(abs(r.x), 0.08)).toVar();
    const top: N = hash(vec2(floor(slope.mul(5)), 3.1)).mul(0.42).add(0.1);
    const town: N = float(1).sub(smoothstep(top.sub(0.012), top.add(0.012), r.y));
    const spot: N = vec2(slope.mul(60), r.y.mul(96)).toVar();
    const spark: N = step(0.86, hash(floor(spot))).mul(pane(fract(spot.x), 0.2, 0.8, float(0.12))).mul(pane(fract(spot.y), 0.3, 0.8, float(0.12))).mul(power.mul(0.3).add(0.03)).mul(near);
    const around: N = mix(evening(saturate(r.y.mul(1.25)).pow(0.62)).mul(smoothstep(-0.9, 0.9, r.x).mul(0.5).add(0.55)).add(tone('#2F6E8E').mul(0.09)), tone('#0A2233').mul(0.55).add(tone('#CFF1F4').mul(spark)), town.mul(0.86));
    const f: N = pow(float(1).sub(saturate(dot(v, n).negate())), 5).mul(0.8).add(0.2).toVar();
    const bars: N = tone('#2E5A70').mul(0.3).add(around.mul(f.mul(0.5).add(0.05)));
    return veil(mix(bars, room.mul(float(1).sub(f)).add(around.mul(f).mul(1.15)), mask).add(tone('#7FE8DE').mul(street)));
  })();
  const wet: N = Fn(() => {
    const { hue, on } = life();
    return vec4(veil(shine(hue).mul(on).mul(0.85).add(tone('#1C4860').mul(0.4)).add(tone('#7FE8DE').mul(street))), positionLocal.y.div(ECHO_HIGH));
  })();
  lay(set, shape({ position: [ps, 3], normal: [ps.map((_, i) => (i % 3 === 1 ? 0 : ws[Math.floor(i / 3) * 4 + (i % 3 ? 1 : 0)])), 3], cell: [cs, 2], data: [ds, 3], wall: [ws, 4] }, index), it, wet);
}

/** The lines on the ground: a bus along the avenue, and from it one line to the door of each tower, always at the angles of a circuit. */
function circuit(set: LiveSet, air: Air, power: N, reach: N): void {
  const [ps, ss, ds, index]: number[][] = [[], [], [], []];
  const Y = 0.014;
  /** One piece of light from `a` to `b`, as wide as `n` says. */
  const strip = (a: P3, b: P3, n: P3, along: number, long: number, glow: number) => {
    const q = ps.length / 3;
    ps.push(...a.map((v, k) => v - n[k]), ...b.map((v, k) => v - n[k]), ...b.map((v, k) => v + n[k]), ...a.map((v, k) => v + n[k]));
    ss.push(-9, -9, 9, 9);
    ds.push(along, glow, along + long, glow, along + long, glow, along, glow);
    index.push(q, q + 2, q + 1, q, q + 3, q + 2);
  };
  /** A line on the ground. `along` is how far the current went when it starts. */
  const line = (points: [number, number][], along: number, r = 0.03, glow = 1) => {
    for (let i = 0; i < points.length - 1; i++) {
      const [a, b] = [points[i], points[i + 1]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      strip([a[0], Y, a[1]], [b[0], Y, b[1]], [(-(b[1] - a[1]) / long) * r * 9, 0, ((b[0] - a[0]) / long) * r * 9], along, long, glow);
      along += long;
    }
  };
  const pad = (x: number, z: number, along: number, r = 0.13) => line(Array.from({ length: 17 }, (_, i): [number, number] => [x + Math.cos((i / 16) * Math.PI * 2) * r, z + Math.sin((i / 16) * Math.PI * 2) * r]), along, 0.016, 1);
  const lanes = [1.5, 1.72, 1.94, 2.16];
  // From the socket on the sign to the lanes.
  for (const s of [-1, 1]) for (const [i, lane] of lanes.entries()) line([[0.5, s * lane], [AVENUE - 1.6 - i * 0.35, s * lane], [AVENUE - 0.9 - i * 0.35, s * (lane + 0.7)], [AVENUE - 0.9 - i * 0.35, s * 14]], 0.5, 0.018, i % 2 ? 0.55 : 1);
  for (const t of TOWERS) {
    if (!t.near) continue;
    const s = Math.sign(t.z);
    const wall = Math.abs(t.z) - t.d / 2;
    for (const [k, dx] of [[0, -0.5], [1, 0.25], [2, 0.5]] as const) {
      const x = t.x + dx * 1.6;
      const bend = 0.8 + k * 0.45;
      if (x - bend < 1) continue;
      line([[x - bend, s * lanes[3]], [x, s * (lanes[3] + bend)], [x, s * (wall - (k === 1 ? 0.75 : 0.02))]], x, 0.014, 0.75);
      // From the door it goes up, until the roof.
      if (k === 1) { pad(x, s * (wall - 0.62), x + 3); strip([x, 0.05, s * (wall - 0.14)], [x, t.h, s * (wall - 0.14)], [0.018 * 9, 0, 0], x + 3, t.h, 1.15); }
    }
  }
  // On the square in front of the sign the lines come from the cable.
  for (const [i, z] of [-5.9, -4.6, -3.3, 1.1, 3.9, 5.2].entries()) { const [a, b] = [-9.5 + (i % 3) * 1.7, z + (z < 0 ? -1 : 1) * 1.5]; line([[-0.75, z], [-3.2 - (i % 2), z], [-4.7 - (i % 2), b], [a - 3, b]], 1, 0.014, 0.6); pad(a - 3.13, b, 9); }
  const across: N = attribute('side', 'float');
  const data: N = attribute('data', 'vec2');
  const edge: N = fwidth(across).mul(0.8);
  const core: N = float(1).sub(smoothstep(float(1).sub(edge), float(1).add(edge), abs(across))).div(max(edge.mul(0.7), 1));
  // The stone beside the line takes some of its light.
  const halo: N = exp(abs(across).mul(-0.62)).mul(0.2).mul(float(1).sub(smoothstep(6, 9, abs(across))));
  const there: N = smoothstep(data.x, data.x.add(3), reach.mul(1.25));
  // Small packets that go from the plug to the towers, all the time.
  const run: N = fract(data.x.mul(0.085).sub(air.time.mul(0.34)).add(data.y.mul(3.3)));
  const packet: N = smoothstep(0.86, 0.985, run).mul(float(1).sub(smoothstep(0.985, 1, run)));
  const front: N = exp(abs(data.x.sub(reach.mul(1.25).sub(1.5))).mul(-0.9)).mul(min(power.mul(8), 1)).mul(float(1).sub(smoothstep(0.7, 1, power)));
  const light: N = float(0.05).add(there.mul(0.34).add(packet.mul(there).mul(2.2)).add(front.mul(2.4)));
  const away: N = smoothstep(16, 74, positionWorld.sub(cameraPosition).length());
  const all: N = mix(tone('#25BDB0'), tone('#C9FFF6'), packet.mul(there).mul(0.7)).mul(core.add(halo)).mul(light).mul(data.y).mul(float(1).sub(away.mul(0.6)));
  glowing(set, shape({ position: [ps, 3], side: [ss, 1], data: [ds, 2] }, index), all, vec4(all.mul(1.4), 0));
}

/** Polished stone after the rain: big slabs, puddles, and everything that shines above them. */
function stone(set: LiveSet, air: Air, power: N, letters: (z: N, y: N) => N): void {
  const [x0, x1, z0, z1, y] = [-36, AVENUE - 0.4, -28, 28, 0.006];
  const it = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, mrtNode: UNSHAPED, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor });
  const all: N = Fn(() => {
    const p: N = positionWorld.xz;
    const eye: N = cameraPosition.sub(positionWorld);
    const away: N = eye.length().toVar();
    const rise: N = eye.y.div(away);
    const read = (k: number, seed = 0): N => texture(air.noise, p.mul(k).add(seed)) as N;
    const [big, mid, small]: N[] = [read(0.043, 0.2).toVar(), read(0.21).toVar(), read(1.7).toVar()];
    // Slabs of one metre by two, each row half a slab after the other.
    const row: N = floor(p.y.div(1.15));
    const seat: N = vec2(p.x.div(2.3).add(row.mul(0.5)), p.y.div(1.15)).toVar();
    const slab: N = floor(seat).toVar();
    const inSlab: N = fract(seat);
    const luck: N = vec2(hash(slab), hash(slab.yx.add(7.7))).toVar();
    const edge: N = min(min(inSlab.x, float(1).sub(inSlab.x)).mul(2.3), min(inSlab.y, float(1).sub(inSlab.y)).mul(1.15));
    const thin: N = max(fwidth(p.x), fwidth(p.y)).toVar();
    const joint: N = float(1).sub(smoothstep(0.006, thin.mul(0.7).add(0.009), edge)).mul(saturate(float(0.02).div(thin.add(0.008))));
    const puddle: N = smoothstep(0.52, 0.6, big.y.add(mid.y.sub(0.5).mul(0.3)).add(luck.x.sub(0.5).mul(0.03))).toVar();
    const damp: N = joint.mul(float(1).sub(puddle.mul(0.85))).toVar();
    const rough: N = mix(mid.w.mul(0.013).add(small.y.mul(0.011)).add(luck.y.mul(0.014)).add(0.005), float(0.003), puddle);
    // The slabs are never at the same level, and the water always moves a little.
    const wave: N = (texture(air.noise, p.mul(0.5).add(air.time.mul(vec2(0.012, 0.008)))) as N).yw.sub(0.5);
    const tilt: N = mix(luck.sub(0.5).mul(vec2(0.012, 0.03)).add(small.yw.sub(0.5).mul(0.02)), wave.mul(vec2(0.006, 0.014)), puddle);
    const f: N = pow(float(1).sub(saturate(rise)), 5).mul(0.93).add(0.07);
    const shine: N = set.pond ? set.pond.shine(rough, tilt) : evening(saturate(rise.mul(1.3)).pow(0.62)).mul(0.5);
    const wet: N = shine.mul(f).mul(mix(float(0.74), float(1), puddle)).mul(float(1).sub(damp.mul(0.8)));
    // What the lights of the avenue leave on the stone, once they are on.
    const go: N = power.mul(AVENUE + 6);
    const post: N = floor(p.x.sub(POSTS.from).div(POSTS.step).add(0.5)).clamp(0, POSTS.count - 1).mul(POSTS.step).add(POSTS.from);
    const pool: N = exp(length(vec2(p.x.sub(post), abs(p.y).sub(POSTS.z))).mul(-1.15)).mul(smoothstep(post, post.add(2), go)).mul(0.5);
    // And the letters, in front of them and behind: the farther from the sign, the higher and the softer what gets there.
    const gone: N = abs(p.x);
    const glow: N = letters(p.y, gone.mul(0.35).add(SIGN.foot + 0.35));
    const spill: N = mix(glow.y.mul(0.5).add(glow.z), glow.z.mul(1.5), smoothstep(0, 2.5, gone)).div(gone.mul(gone).mul(0.12).add(1));
    const grain: N = small.x.mul(0.22).add(0.89).mul(luck.y.mul(0.35).add(0.82));
    const lit: N = tone('#8DEBE0').mul(pool.mul(0.3)).add(mix(tone('#D8F7F4'), tone('#6FE6DA'), smoothstep(-0.3, 0.3, p.x)).mul(spill).mul(0.2)).mul(grain).mul(float(1).sub(puddle.mul(0.6)));
    // The first push of the current runs over the wet floor as a ring.
    const ring: N = length(p.sub(vec2(-0.4, 3.12))).sub(power.mul(46).sub(1)).toVar();
    const wash: N = exp(abs(ring).mul(-1.6)).mul(smoothstep(0.004, 0.03, power)).mul(float(1).sub(smoothstep(0.35, 0.8, power)));
    return vec4(wet.add(lit).add(tone('#9FF7EC').mul(wash).mul(grain).mul(0.55)), saturate(puddle.mul(0.5).add(damp.mul(0.75)).add(luck.y.mul(0.22))));
  })();
  it.colorNode = all.xyz;
  it.opacityNode = all.w;
  const mesh = lay(set, shape({ position: [[x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0], 3] }, [0, 1, 2, 0, 2, 3]), it);
  mesh.renderOrder = 1;
}

/** The cable: a braid of thin strands, with the current that one sees through it. */
function braid(set: LiveSet, air: Air, power: N): (line: CatmullRomCurve3) => void {
  const [long, sides, r] = [110, 14, 0.078];
  const n = (long + 1) * (sides + 1);
  const g = new BufferGeometry();
  const [ps, ns, us] = [3, 3, 2].map((size) => new BufferAttribute(new Float32Array(n * size), size));
  g.setAttribute('position', ps); g.setAttribute('normal', ns); g.setAttribute('strand', us);
  const index: number[] = [];
  for (let i = 0; i < long; i++) for (let k = 0; k < sides; k++) { const q = i * (sides + 1) + k; index.push(q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1); }
  g.setIndex(index);
  const [at, ahead, side, up, last] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  const follow = (line: CatmullRomCurve3): void => {
    let gone = 0;
    const points = line.getSpacedPoints(long);
    side.set(0, 0, 1);
    for (let i = 0; i <= long; i++) {
      at.copy(points[i]);
      ahead.copy(points[Math.min(long, i + 1)]).sub(points[Math.max(0, i - 1)]).normalize();
      // The side of the last ring, turned as little as it can be.
      side.addScaledVector(ahead, -side.dot(ahead)).normalize();
      up.crossVectors(ahead, side);
      if (i) gone += at.distanceTo(last);
      last.copy(at);
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const q = i * (sides + 1) + k;
        const [nx, ny, nz] = [side.x * c + up.x * s, side.y * c + up.y * s, side.z * c + up.z * s];
        ns.setXYZ(q, nx, ny, nz);
        ps.setXYZ(q, at.x + nx * r, at.y + ny * r, at.z + nz * r);
        us.setXY(q, k / sides, gone);
      }
    }
    ps.needsUpdate = ns.needsUpdate = us.needsUpdate = true;
  };
  const strand: N = attribute('strand', 'vec2');
  const it = new MeshStandardNodeMaterial({ fog: false });
  const turn: N = strand.x.mul(12);
  const [a, b]: N[] = [turn.add(strand.y.mul(26)), turn.sub(strand.y.mul(26))];
  const thin: N = max(fwidth(a), fwidth(b));
  const clear: N = float(1).sub(smoothstep(0.35, 0.95, thin));
  const over: N = step(0.5, fract(floor(a).add(floor(b)).mul(0.5)));
  const round: N = sin(mix(fract(a), fract(b), over).mul(Math.PI)).mul(sin(fract(mix(a, b, over).mul(3)).mul(Math.PI)).mul(0.18).add(0.82));
  const height: N = mix(float(0.66), round, clear);
  const base: N = mix(tone('#1C9A92'), tone('#3FD6C6'), mix(float(0.5), over, clear)).mul(height.mul(0.75).add(0.3));
  // The braid as relief, seen from the light.
  it.normalNode = Fn(() => {
    const [px, py]: N[] = [dFdx(positionView), dFdy(positionView)];
    const [r1, r2]: N[] = [cross(py, normalView), cross(normalView, px)];
    const det: N = dot(px, r1);
    const h: N = height.mul(smoothstep(0.1, 0.55, normalView.z)).mul(0.0055);
    return normalize(abs(det).mul(normalView).sub(sign(det).mul(dFdx(h).mul(r1).add(dFdy(h).mul(r2)))));
  })();
  it.colorNode = base;
  it.roughnessNode = float(0.42);
  it.metalnessNode = float(0);
  const nw: N = normalWorld;
  const v: N = normalize(cameraPosition.sub(positionWorld));
  const sky: N = mix(tone('#0C2B3B').mul(0.32), tone('#7DB9D2').mul(0.62), nw.y.mul(0.5).add(0.5));
  const rim: N = pow(float(1).sub(saturate(dot(nw, v))), 3.2).mul(0.32);
  // Packets of light on their way to the plug.
  const run: N = fract(strand.y.mul(0.42).sub(air.time.mul(0.75)));
  const packet: N = smoothstep(0.72, 0.96, run).mul(float(1).sub(smoothstep(0.96, 1, run)));
  const inside: N = tone('#7CFFF0').mul(packet.mul(1.7).add(0.12)).mul(power).mul(float(1.15).sub(height));
  it.emissiveNode = base.mul(sky).add(evening(float(0.24)).mul(rim)).add(inside);
  it.envMapIntensity = 0;
  const mesh = lay(set, g, it, vec4(tone('#23A095').mul(sky.add(air.keyRgb.mul(saturate(dot(nw, air.keyDir))))).add(inside), positionLocal.y.div(ECHO_HIGH)));
  mesh.castShadow = mesh.receiveShadow = true;
  return follow;
}

/** The blind of the only window with a warm light. On it one sees that somebody small is building something, one block over the other. */
function blind(set: LiveSet, air: Air): Mesh {
  const { w, h, y } = PANE;
  // In the water the window is under the ground.
  const [z, v]: N[] = [positionWorld.z, abs(positionWorld.y)];
  const at: N = vec2(z, v);
  const pill = (a: N, b: N, r: number): N => { const [p, q]: N[] = [at.sub(a), b.sub(a)]; return length(p.sub(q.mul(saturate(dot(p, q).div(dot(q, q)))))).sub(r); };
  const disc = (x: number, up: number, r: number): N => length(at.sub(vec2(x, up))).sub(r);
  const box = (c: N, bx: number, by: number, r = 0.012): N => { const d: N = abs(at.sub(c)).sub(vec2(bx - r, by - r)); return length(max(d, 0)).add(min(max(d.x, d.y), 0)).sub(r); };
  // The hand goes down with a block, leaves it, and comes back for the next one.
  const go: N = sin(air.time.mul(0.9)).mul(0.5).add(0.5);
  const hand: N = vec2(float(-0.21), go.mul(0.17).add(1.41));
  const nod: N = go.mul(0.012);
  // Head, hair, neck, shoulders and the shirt, that is wider at its end.
  let far: N = min(disc(0.25, 1.5, 0.145).add(nod), min(disc(0.29, 1.57, 0.142), min(disc(0.2, 1.6, 0.1), disc(0.36, 1.52, 0.09))));
  far = min(far, pill(vec2(0.27, 1.4), vec2(0.28, 1.2), 0.062));
  far = min(far, min(pill(vec2(0.22, 1.19), vec2(0.35, 1.17), 0.075), pill(vec2(0.29, 1.1), vec2(0.31, 0.75), 0.15)));
  const elbow: N = vec2(0.03, hand.y.mul(0.5).add(0.5));
  far = min(far, min(pill(vec2(0.2, 1.18), elbow, 0.055), pill(elbow, hand, 0.04)));
  far = min(far, box(hand.sub(vec2(0.03, 0.05)), 0.085, 0.055));
  for (const [x, up, wide] of [[-0.24, 0.94, 0.15], [-0.22, 1.06, 0.12], [-0.25, 1.18, 0.105]] as const) far = min(far, box(vec2(x, up), wide, 0.056));
  // Who is farther from the cloth has a softer shadow.
  const shade: N = float(1).sub(smoothstep(-0.018, 0.03, far));
  const [u, t]: N[] = [z.div(w / 2), v.sub(y).div(h / 2)];
  // The lamp of the room is behind, on the right, and the frame gets less of it.
  const lampAt: N = exp(length(vec2(u.sub(0.25), t.sub(0.3).mul(0.9))).mul(-0.95));
  const rim: N = smoothstep(1, 0.86, abs(u)).mul(0.35).add(0.65);
  const cloth: N = (texture(air.noise, vec2(z.mul(0.9), v.mul(7))) as N).x.mul(0.05).add(0.975);
  const it = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false, mrtNode: SELF_LIT });
  const light: N = mix(tone('#F29A52'), tone('#FFDDA8'), lampAt).mul(lampAt.mul(1.05).add(0.42)).mul(rim).mul(cloth).mul(mix(float(1), float(0.3), shade.mul(0.92)));
  it.colorNode = light.mul(1.25);
  const all = lay(set, new PlaneGeometry(w, h + 0.06).translate(0, -(h + 0.06) / 2, 0), it, vec4(light.mul(1.25), v.div(ECHO_HIGH)));
  all.position.set(AVENUE - 0.36, y + h / 2, 0);
  all.rotation.y = -Math.PI / 2;
  // The room is another set, so the water would show a hole where it is.
  const morning = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
  morning.fragmentNode = vec4(mix(tone('#CBB58E'), tone('#A9D4E6'), saturate(t.mul(0.5).add(0.5))).mul(0.9), v.div(ECHO_HIGH));
  const room = new Mesh(new PlaneGeometry(w, h), morning);
  room.position.set(AVENUE - 0.3, y, 0);
  room.rotation.y = -Math.PI / 2;
  set.pond?.add(room, morning);
  return all;
}

/** The trees of the avenue, leaf by leaf, with a light at their feet. */
function leaves(set: LiveSet, air: Air, power: N, many: number, k: number): void {
  const [ps, ns, ls, index]: number[][] = [[], [], [], []];
  const roll = dice(29);
  const ball = (): P3 => { const [a, u] = [roll() * Math.PI * 2, roll() * 2 - 1]; const r = Math.sqrt(1 - u * u); return [Math.cos(a) * r, u, Math.sin(a) * r]; };
  const unit = (v: P3): P3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross3 = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /** One leaf at a place, that looks more or less to `out`. */
  const leaf1 = (at: P3, out: P3, size: number, deep: number, high: number) => {
    const lean = ball();
    const n = unit([out[0] + lean[0] * 0.8, out[1] + lean[1] * 0.8 + 0.25, out[2] + lean[2] * 0.8]);
    const a = unit(cross3(n, ball()));
    const b = cross3(n, a);
    const [l, w] = [(0.055 + roll() * 0.035) * size * k, (0.025 + roll() * 0.013) * size * k];
    const q = ps.length / 3;
    // Its widest part is before the middle, as in real ones.
    for (const [p, s] of [[-l, 0], [-l * 0.2, -w], [l, 0], [-l * 0.2, w]]) ps.push(...at.map((v, i) => v + a[i] * p + b[i] * s));
    for (let i = 0; i < 4; i++) { ns.push(...n); ls.push(deep, high, roll()); }
    index.push(q, q + 1, q + 2, q, q + 2, q + 3);
  };
  for (const { x, z, size } of TREES) {
    // A crown is a few round branches, and most of its leaves are on the outside.
    const branches = Array.from({ length: 7 }, (_, i): [P3, number] => { const [dx, dy, dz] = ball(); return [[dx * 0.34, 1.86 + dy * 0.3 + (i ? 0 : 0.1), dz * 0.34], 0.34 + roll() * 0.2]; });
    for (let i = 0; i < many; i++) {
      const [c, r] = branches[Math.floor(roll() * branches.length)];
      const out = ball();
      const deep = Math.pow(roll(), 0.35);
      const up = c[1] + out[1] * r * 0.86 * deep;
      leaf1([(c[0] + out[0] * r * deep) * size + x, up * size, (c[2] + out[2] * r * deep) * size + z], out, size, deep, (up - 1.3) / 1.1);
    }
  }
  // The two hedges under the window of the house.
  for (const s of [-1, 1]) for (let i = 0; i < many * 0.8; i++) {
    const out = ball();
    const m = Math.max(...out.map(Math.abs));
    const [u, v, w] = out.map((it) => it / m);
    leaf1([AVENUE - 0.92 + u * 0.25, 0.27 + v * 0.24, s * 2 + w * 0.86], out, 0.9, 0.92, 0.1 + v * 0.3);
  }
  const leaf: N = attribute('leaf', 'vec3');
  const n: N = attribute('normal', 'vec3');
  const it = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false, mrtNode: SELF_LIT });
  const sway: N = sin(air.time.mul(1.1).add(positionLocal.x.mul(1.7)).add(leaf.z.mul(4))).mul(0.008).add(sin(air.time.mul(0.6).add(positionLocal.z)).mul(0.012)).mul(leaf.y.add(0.4));
  it.positionNode = positionLocal.add(vec3(sway, 0, sway.mul(0.6)));
  const base: N = mix(tone('#113C40'), tone('#4A9A8C'), leaf.z.mul(leaf.z));
  const over: N = mix(tone('#0A2A3A').mul(0.7), tone('#7FC0D4').mul(0.42), n.y.mul(0.5).add(0.5));
  // Leaves let light through, so the side of the horizon always shines.
  const through: N = saturate(dot(n, air.keyDir)).mul(0.7).add(0.3);
  const feet: N = tone('#B9E9EE').mul(exp(leaf.y.mul(-2.1))).mul(power.mul(0.75).add(0.05));
  const light: N = varying(base.mul(over.mul(leaf.x.mul(leaf.x).mul(0.85).add(0.15)).add(air.keyRgb.mul(through).mul(0.5)).add(feet)));
  it.colorNode = veil(light);
  lay(set, shape({ position: [ps, 3], normal: [ns, 3], leaf: [ls, 3] }, index), it, vec4(veil(light), positionLocal.y.div(ECHO_HIGH)));
}

/** Low mist, that takes the light of what is near it. */
function mist(set: LiveSet, air: Air, power: N, sheets: number): void {
  const [ps, us, index]: number[][] = [[], [], []];
  for (let i = 0; i < sheets; i++) {
    const x = 1.2 + (i / Math.max(1, sheets - 1)) * (AVENUE - 5);
    const [wide, high] = [i ? 7.5 : 12, i ? 4.2 : 3];
    const q = ps.length / 3;
    ps.push(x, 0.01, -wide, x, 0.01, wide, x, high, wide, x, high, -wide);
    for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) us.push(u, v, i * 0.37);
    index.push(q, q + 1, q + 2, q, q + 2, q + 3);
  }
  const uv: N = attribute('sheet', 'vec3');
  const p: N = positionWorld;
  const read = (k: number, t: number): N => (texture(air.noise, vec2(p.z.mul(0.035 * k).add(uv.z).add(air.time.mul(t)), p.y.mul(0.07 * k).add(uv.z.mul(1.7)).sub(air.time.mul(t * 0.4)))) as N).y;
  const body: N = smoothstep(0.38, 0.78, read(1, 0.004).mul(0.65).add(read(2.6, -0.007).mul(0.35)));
  const close: N = smoothstep(1.5, 7, p.sub(cameraPosition).length());
  const ends: N = float(1).sub(uv.x.mul(uv.x)).mul(pow(float(1).sub(uv.y), 2)).mul(smoothstep(0, 0.3, uv.y)).mul(1.5);
  const lit: N = smoothstep(p.x.sub(3), p.x.add(3), power.mul(AVENUE + 6));
  glowing(set, shape({ position: [ps, 3], sheet: [us, 3] }, index), mix(tone('#4F93AE').mul(0.17), tone('#9FE3E0').mul(0.2), lit).mul(body.mul(0.8).add(0.2)).mul(ends).mul(close));
}

/** Everything that the page makes for the cover. */
export function city(set: LiveSet, air: Air, tier: Tier['name']): City {
  const [power, name] = [uniform(0), uniform(0)];
  // How many metres from the sign the current already got, going up the towers too.
  const reach: N = power.mul(74);
  if (tier !== 'low') {
    set.pond = new Pond(tier === 'high' ? 0.5 : 0.4, tier === 'high' ? 7 : 5);
    for (const it of set.stills) set.pond.add(it, set.paint!.echo(null));
    for (const it of set.figures) set.pond.add(it, set.paint!.echo(set.joints!));
  }
  dusk(set, air, power);
  glass(set, air, power, reach, tier !== 'low');
  leaves(set, air, power, { high: 1600, middle: 800, low: 320 }[tier], { high: 0.82, middle: 1, low: 1.4 }[tier]);
  const { at, map } = nameLight(name);
  set.loose['dispose'] = () => map.dispose();
  halo(set, at);
  stone(set, air, power, at);
  circuit(set, air, power, reach);
  const rope = braid(set, air, power);
  if (tier !== 'low') mist(set, air, power, tier === 'high' ? 6 : 4);
  return { power, name, rope, blind: blind(set, air) };
}
