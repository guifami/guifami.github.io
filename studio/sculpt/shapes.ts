import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, ExtrudeGeometry, Group, LatheGeometry,
  Mesh, Path, Shape, ShapeUtils, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as fontkit from 'fontkit';
import { fileURLToPath } from 'node:url';
import type { Look } from '../../src/world/look.ts';
import type { P3 } from './sdf.ts';

export function piece(geometry: BufferGeometry, look: Look, at: P3 = [0, 0, 0], turn: P3 = [0, 0, 0], size: number | P3 = 1): Mesh {
  const mesh = new Mesh(geometry);
  mesh.userData.look = look;
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  if (typeof size === 'number') mesh.scale.setScalar(size);
  else mesh.scale.set(...size);
  return mesh;
}

export function group(at: P3 = [0, 0, 0], ...children: (Mesh | Group)[]): Group {
  const it = new Group();
  it.position.set(...at);
  if (children.length) it.add(...children);
  return it;
}

export function block(w: number, h: number, d: number, r = 0.03, steps = 3): BufferGeometry {
  // Small things get few faces: there are thousands of them.
  const size = Math.max(w, h, d);
  const it = new RoundedBoxGeometry(w, h, d, size < 0.3 ? 1 : size < 0.8 ? Math.min(steps, 2) : steps, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  it.deleteAttribute('uv');
  return mergeVertices(it, 1e-5);
}

export const rod = (r: number, h: number, sides = 24, r2 = r): BufferGeometry =>
  new CylinderGeometry(r2, r, h, sides, 1);

export const ball = (r: number, detail = 32): BufferGeometry =>
  new SphereGeometry(r, detail, Math.ceil(detail * 0.7));

export const hoop = (R: number, r: number, sides = 40): BufferGeometry => new TorusGeometry(R, r, r < 0.03 ? 6 : 12, sides);

/** Turns a profile around the Y axis. The profile goes from the bottom up. */
export const turned = (profile: [number, number][], sides = 40): BufferGeometry =>
  new LatheGeometry(profile.map(([r, y]) => new Vector2(Math.max(r, 0.0001), y)), sides);

/** A knob or a button with a soft edge, standing on the XZ plane. */
export function pill(r: number, h: number, soft = 0.25, sides = 32, topR = r): BufferGeometry {
  const s = Math.min(r, h) * soft;
  const profile: [number, number][] = [[0, 0], [r, 0], [topR, h - s]];
  for (let i = 1; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2);
    profile.push([topR - s + Math.cos(a) * s, h - s + Math.sin(a) * s]);
  }
  profile.push([0, h]);
  return crease(turned(profile, sides), 0.7);
}

export function hose(points: P3[], r: number, steps = points.length * 12, sides = 12): BufferGeometry {
  return new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'centripetal'), steps, r, sides);
}

/** A cable hanging between two points. */
export function drape(a: P3, b: P3, sag: number, r: number, out = 0): BufferGeometry {
  const points: P3[] = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const s = 4 * t * (1 - t);
    points.push([
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t - sag * s,
      a[2] + (b[2] - a[2]) * t + out * Math.sqrt(s),
    ]);
  }
  return hose(points, r, 40, 10);
}

/** A closed smooth outline through the points. */
export function outline(points: [number, number][], samples = 120): Shape {
  const curve = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)), true, 'centripetal');
  return new Shape(curve.getPoints(samples).slice(0, -1).map((p) => new Vector2(p.x, p.y)));
}

export function slab(shape: Shape | Shape[], depth: number, soft = 0.03, steps = 4, curve = 12): BufferGeometry {
  const s = Math.min(soft, depth / 2.02);
  const it = new ExtrudeGeometry(shape, {
    depth: depth - 2 * s, bevelEnabled: s > 0, bevelThickness: s, bevelSize: s, bevelOffset: -s, bevelSegments: steps, curveSegments: curve,
  });
  it.translate(0, 0, s - depth / 2);
  return crease(it, 0.6);
}

/** Smooths the normals, except where two faces meet at more than `angle`. */
export function crease(geometry: BufferGeometry, angle = 0.6): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const p = flat.attributes.position.array;
  const n = p.length / 9;
  const face = new Float32Array(n * 3);
  const near = new Map<string, number[]>();
  const key = (i: number) => `${Math.round(p[i] * 5e3)},${Math.round(p[i + 1] * 5e3)},${Math.round(p[i + 2] * 5e3)}`;
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  const keys: string[] = [];
  for (let t = 0; t < n; t++) {
    a.fromArray(p, t * 9);
    b.fromArray(p, t * 9 + 3).sub(a);
    c.fromArray(p, t * 9 + 6).sub(a);
    b.cross(c); // The length is the area, so that big faces weigh more.
    b.toArray(face, t * 3);
    for (let v = 0; v < 3; v++) {
      const k = key(t * 9 + v * 3);
      keys.push(k);
      const list = near.get(k);
      if (list) list.push(t);
      else near.set(k, [t]);
    }
  }
  const normals = new Float32Array(p.length);
  const limit = Math.cos(angle);
  for (let v = 0; v < keys.length; v++) {
    const t = Math.floor(v / 3);
    a.fromArray(face, t * 3);
    const la = a.length() || 1;
    c.set(0, 0, 0);
    for (const other of near.get(keys[v])!) {
      b.fromArray(face, other * 3);
      const lb = b.length();
      if (lb > 0 && a.dot(b) / (la * lb) >= limit) c.add(b);
    }
    c.normalize().toArray(normals, v * 3);
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  out.setAttribute('normal', new BufferAttribute(normals, 3));
  return mergeVertices(out, 1e-4);
}

/** Cuts long triangles, so that the light written on each point has where to stand. */
let edgeScale = 1;
export const setEdge = (k: number): void => void (edgeScale = k);

export function fine(geometry: BufferGeometry, size: number): BufferGeometry {
  const edge = size * edgeScale;
  const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  for (const name of Object.keys(flat.attributes))
    if (name !== 'position' && name !== 'normal') flat.deleteAttribute(name);
  return mergeVertices(new TessellateModifier(edge, 9).modify(flat), 1e-4);
}

/** Gives each point its own colour, in place of the one of its look. It has to be the last thing done to a shape. */
export function painted(g: BufferGeometry, colour: (x: number, y: number, z: number, i: number, out: Color) => Color): BufferGeometry {
  const p = g.attributes['position'];
  const tone = new Float32Array(p.count * 3);
  const c = new Color();
  for (let i = 0; i < p.count; i++) colour(p.getX(i), p.getY(i), p.getZ(i), i, c).toArray(tone, i * 3);
  g.setAttribute('tone', new BufferAttribute(tone, 3));
  return g;
}

export function star(R: number, r = R * 0.48, points = 5): Shape {
  const shape = new Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / points;
    const d = i % 2 ? r : R;
    if (i) shape.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    else shape.moveTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  shape.closePath();
  return shape;
}

const FONT = fileURLToPath(new URL('../../node_modules/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2', import.meta.url));
let font: any;

/** Joins outlines that cross each other, so that a letter drawn in a few parts becomes only one. What is inside stays on the left of the line. */
function joined(rings: Vector2[][]): Vector2[][] {
  const lines = rings.flatMap((ring) => { const dots = ring.filter((p, i) => p.distanceTo(ring[(i + 1) % ring.length]) > 1e-7); return dots.map((p, i): [Vector2, Vector2] => [p, dots[(i + 1) % dots.length]]); });
  const turns = (x: number, y: number): number => lines.reduce((n, [a, b]) => (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x ? n + (b.y > a.y ? 1 : -1) : n), 0);
  const key = (p: Vector2) => `${Math.round(p.x * 1e5)},${Math.round(p.y * 1e5)}`;
  const next = new Map<string, Vector2[]>();
  const done = new Set<string>();
  for (const [a, b] of lines) {
    const way = b.clone().sub(a);
    const long = way.length();
    const cuts = [0, 1];
    for (const [c, d] of lines) {
      const other = d.clone().sub(c);
      const cross = way.cross(other);
      const from = c.clone().sub(a);
      if (Math.abs(cross) > 1e-12) { const [t, u] = [from.cross(other) / cross, from.cross(way) / cross]; if (u > -1e-9 && u < 1 + 1e-9) cuts.push(t); }
      else if (Math.abs(from.cross(way)) / long < 1e-7) cuts.push(from.dot(way) / (long * long), d.clone().sub(a).dot(way) / (long * long));
    }
    const at = cuts.filter((t) => t > -1e-9 && t < 1 + 1e-9).sort((p, q) => p - q);
    for (let i = 0; i < at.length - 1; i++) {
      if ((at[i + 1] - at[i]) * long < 1e-6) continue;
      let [p, q] = [a.clone().addScaledVector(way, at[i]), a.clone().addScaledVector(way, at[i + 1])];
      // Only a line with ink on one side, and with nothing on the other, is an edge.
      const [mx, my, nx, ny] = [(p.x + q.x) / 2, (p.y + q.y) / 2, (-way.y / long) * 1e-5, (way.x / long) * 1e-5];
      const [left, right] = [turns(mx + nx, my + ny) !== 0, turns(mx - nx, my - ny) !== 0];
      if (left === right) continue;
      if (right) [p, q] = [q, p];
      const name = `${key(p)}>${key(q)}`;
      if (done.has(name)) continue;
      done.add(name);
      next.set(key(p), [...(next.get(key(p)) ?? []), q]);
    }
  }
  const out: Vector2[][] = [];
  for (const [start] of next) {
    while (next.get(start)?.length) {
      const ring: Vector2[] = [];
      let at = start;
      while (next.get(at)?.length) { const to = next.get(at)!.pop()!; ring.push(to); at = key(to); }
      if (ring.length > 2) out.push(ring);
    }
  }
  return out;
}

/** Outlines of a word in Anybody, with the letters as tall as `size`. `curve` is how many lines each curve becomes, and with `join` the parts of a letter become one. */
export function letters(text: string, size: number, wght = 900, wdth = 120, gap = 0, { curve = 10, join = false } = {}): { shapes: Shape[]; x: number; width: number }[] {
  font ??= (fontkit as any).openSync(FONT);
  const cut = font.getVariation({ wght, wdth });
  const run = cut.layout(text);
  const k = size / (cut.capHeight || cut.unitsPerEm * 0.7);
  let pen = 0;
  return run.glyphs.map((glyph: any, i: number) => {
    const paths: Path[] = [];
    let path: Path | null = null;
    for (const { command, args } of glyph.path.commands) {
      const a = args.map((v: number) => v * k);
      if (command === 'moveTo') paths.push((path = new Path()).moveTo(a[0], a[1]));
      else if (command === 'lineTo') path!.lineTo(a[0], a[1]);
      else if (command === 'quadraticCurveTo') path!.quadraticCurveTo(a[0], a[1], a[2], a[3]);
      else if (command === 'bezierCurveTo') path!.bezierCurveTo(a[0], a[1], a[2], a[3], a[4], a[5]);
    }
    const x = pen;
    const width = run.positions[i].xAdvance * k;
    pen += width + gap;
    return { shapes: solids(paths, curve, join), x, width };
  });
}

/** Tells the holes from the letters: a hole goes round the other way. Parts of a letter may overlap, as in the 8. */
function solids(paths: Path[], curve: number, join: boolean): Shape[] {
  const drawn = paths.map((path) => path.getPoints(curve)).filter((points) => points.length > 2);
  const rings = (join ? joined(drawn) : drawn).map((points) => ({ points, area: ShapeUtils.area(points) }));
  if (!rings.length) return [];
  const inside = (p: Vector2, ring: Vector2[]) => {
    let odd = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++)
      if (ring[i].y > p.y !== ring[j].y > p.y && p.x < ((ring[j].x - ring[i].x) * (p.y - ring[i].y)) / (ring[j].y - ring[i].y) + ring[i].x) odd = !odd;
    return odd;
  };
  const way = Math.sign(rings.reduce((a, b) => (Math.abs(b.area) > Math.abs(a.area) ? b : a)).area);
  const outer = rings.filter((ring) => Math.sign(ring.area) === way).map((ring) => ({ ...ring, shape: new Shape(ring.points) }));
  for (const hole of rings) {
    if (Math.sign(hole.area) === way) continue;
    // The smallest part that has the whole hole in it.
    const around = outer.filter((ring) => hole.points.every((p) => inside(p, ring.points))).sort((a, b) => Math.abs(a.area) - Math.abs(b.area))[0];
    around?.shape.holes.push(new Path(hole.points));
  }
  return outer.map((ring) => ring.shape);
}

/** Takes out the points that say nothing: those closer than `least` to the line between their neighbours. */
export function simple(points: Vector2[], least: number): Vector2[] {
  const keep = (a: number, b: number): number[] => {
    let [far, at] = [least, -1];
    const line = points[b].clone().sub(points[a]);
    const length = line.length();
    for (let i = a + 1; i < b; i++) {
      const p = points[i].clone().sub(points[a]);
      const away = length < 1e-9 ? p.length() : Math.abs(p.cross(line)) / length;
      if (away > far) [far, at] = [away, i];
    }
    return at < 0 ? [] : [...keep(a, at), at, ...keep(at, b)];
  };
  const last = points.length - 1;
  const half = Math.floor(last / 2);
  return [0, ...keep(0, half), half, ...keep(half, last), last].map((i) => points[i]);
}

/** Same seed, same sequence: the world has to come out equal in every build. */
export function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
