import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DoubleSide, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, PlaneGeometry } from 'three/webgpu';
import { abs, atan, attribute, cameraPosition, color, cos, dot, float, fract, length, max, min, mix, positionLocal, positionWorld, sin, smoothstep, step, transformNormalToView, uniform, varying, vec2, vec3 } from 'three/tsl';
import { ARCH, BOOK, PORTAL } from '../../app/domain/journey.ts';
import type { Air } from '../paint.ts';
import type { LiveSet } from '../world.ts';

type N = any;
/** Chance that is always the same. */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const TAU = Math.PI * 2;

/** What moves by itself around the book. `turn` goes through its pages, `pull` takes the loose sheets into it, and `shine` is the light that comes out. */
export interface Magic { readonly turn: N; readonly pull: N; readonly shine: N; readonly group: { visible: boolean } }

/** From the front of the book to the world: it looks to where the two of them come from. */
const world = (x: N, y: N, z: N): N => vec3(float(PORTAL.x).sub(z), y, x.add(PORTAL.z));
/** Paper has no back: the side that one sees is the one that is lit. */
const toEye = (n: N): N => transformNormalToView(n.mul(step(0, dot(n, cameraPosition.sub(positionWorld))).mul(2).sub(1)));
const paper = (): N => color(new Color('#F8E9C8'));

export function magic(set: LiveSet, air: Air, fine: boolean): Magic {
  const [turn, pull, shine] = [uniform(0), uniform(0), uniform(0)];
  leaves(set, air, turn, fine);
  sheets(set, air, pull, fine);
  dust(set, air, pull, shine, fine);
  rays(set, air, shine);
  return { turn, pull, shine, group: set.extra };
}

/** Pages that turn, one after the other. The way in is cut out of all of them. */
function leaves(set: LiveSet, air: Air, turn: N, fine: boolean): void {
  const COUNT = 5;
  const [half, w, h] = [ARCH.half + 0.32, BOOK.w - 0.2, BOOK.h - 0.12];
  const [near, rest, rows] = fine ? [14, 12, 10] : [10, 8, 6];
  // Columns from the gutter to the edge. The one at the side of the way in is there twice, because the paper starts at another height.
  const columns = [...Array.from({ length: near + 1 }, (_, i) => [half * Math.sin((i / near) * (Math.PI / 2)), true] as const), ...Array.from({ length: rest + 1 }, (_, i) => [half + ((w - half) * i) / rest, false] as const)];
  const [spot, index]: number[][] = [[], []];
  for (let n = 0; n < COUNT; n++) columns.forEach(([u, over], c) => {
    const low = over ? ARCH.spring + (ARCH.rise + 0.32) * Math.sqrt(Math.max(0, 1 - (u / half) ** 2)) : 0.02;
    for (let r = 0; r <= rows; r++) {
      const q = spot.length / 3;
      spot.push(u, low + ((h - low) * r) / rows, n);
      if (r < rows && c < columns.length - 1 && c !== near) index.push(q, q + rows + 1, q + 1, q + 1, q + rows + 1, q + rows + 2);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(spot), 3));
  g.setAttribute('spot', new BufferAttribute(new Float32Array(spot), 3));
  g.setIndex(index);
  const it = new MeshStandardNodeMaterial({ side: DoubleSide });
  const at: N = attribute('spot', 'vec3');
  const [u, n]: N[] = [at.x, at.z];
  const t: N = smoothstep(0, 1, turn.mul(1.9).sub(n.mul(0.2)).clamp(0, 1));
  const rad = Math.PI / 180;
  // The root goes first, and the edge comes after it.
  const breath: N = sin(air.time.mul(0.9).add(n.mul(1.1))).mul(0.035).mul(t.mul(float(1).sub(t)).mul(-4).add(1));
  const root: N = mix(float(52 * rad), float(128 * rad), t);
  const edge: N = mix(n.mul(-4.5 * rad).add(7 * rad), n.mul(-1.5 * rad).add(189 * rad), smoothstep(0.12, 1, t)).add(breath);
  const raw: N = edge.sub(root).div(w);
  const bend: N = mix(raw, float(0.003), step(abs(raw), 0.003));
  const a: N = root.add(bend.mul(u));
  const x: N = sin(a).sub(sin(root)).div(bend);
  const z: N = cos(root).sub(cos(a)).div(bend).add(0.1).add(mix(float(COUNT).sub(n), n.add(1), t).mul(0.018));
  it.positionNode = world(x, at.y, z);
  it.normalNode = toEye(varying(vec3(cos(a).negate(), 0, sin(a).negate())));
  const lines: N = step(0.42, fract(at.y.mul(3.6))).mul(step(at.y.mul(1).sub(ARCH.spring + ARCH.rise + 0.8).abs(), 0.42)).mul(step(0.5, u)).mul(step(u, w - 0.6));
  it.colorNode = mix(paper(), color(new Color('#C6A878')), lines.mul(0.75));
  it.roughnessNode = float(0.85);
  // Light comes through the paper while it is up.
  it.emissiveNode = (it.colorNode as N).mul(varying(float(0.42).add(abs(cos(a)).mul(0.2)))).mul(color(new Color('#FFDDA8')));
  const mesh = new Mesh(g, it);
  mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true;
  set.extra.add(mesh);
}

/** Loose sheets that go round the way in, until they are taken by it. */
function sheets(set: LiveSet, air: Air, pull: N, fine: boolean): void {
  const count = fine ? 46 : 28;
  const g = new PlaneGeometry(0.36, 0.48, 5, 2);
  const seed = new Float32Array(count * 4);
  const roll = dice(41);
  for (let i = 0; i < count * 4; i++) seed[i] = i % 4 ? roll() : Math.floor(i / 4) / count + roll() * 0.02;
  g.setAttribute('seed', new InstancedBufferAttribute(seed, 4));
  const it = new MeshStandardNodeMaterial({ side: DoubleSide });
  const s: N = attribute('seed', 'vec4');
  const { time } = air;
  const q: N = smoothstep(0, 1, pull.mul(1.7).sub(s.w.mul(0.7)).clamp(0, 1));
  const angle: N = s.x.mul(TAU).add(time.mul(s.z.mul(0.16).add(0.1))).add(q.mul(4.5));
  const wide: N = mix(s.y.mul(1.9).add(2.7), float(0.45), q);
  const deep: N = mix(s.z.mul(2.9).add(0.9).add(sin(time.mul(0.5).add(s.w.mul(9))).mul(0.25)), float(-5), q.mul(q));
  // Each one turns around itself.
  const [b, c]: N[] = [time.mul(s.w.mul(0.7).add(0.35)).add(s.y.mul(TAU)).add(q.mul(7)), time.mul(s.y.mul(0.5).add(0.2)).add(s.x.mul(40))];
  const k: N = s.z.mul(0.55).add(0.6).mul(float(1).sub(smoothstep(0.35, 0.95, q)));
  const p: N = positionLocal;
  const bow: N = p.x.mul(p.x).mul(2.4).sub(0.04);
  const spin = (v: N): N => { const y1: N = v.y.mul(cos(b)).sub(v.z.mul(sin(b))); const z1: N = v.y.mul(sin(b)).add(v.z.mul(cos(b))); return vec3(v.x.mul(cos(c)).add(z1.mul(sin(c))), y1, z1.mul(cos(c)).sub(v.x.mul(sin(c)))); };
  const body: N = spin(vec3(p.x, p.y, bow)).mul(k);
  const y: N = max(sin(angle).mul(wide).mul(0.74).add(2.7), 0.3);
  it.positionNode = world(cos(angle).mul(wide), y, deep).add(body);
  it.normalNode = toEye(varying(spin(vec3(p.x.mul(-4.8), 0, 1)).mul(vec3(-1, 1, 1)).zyx.normalize()));
  const line: N = varying(vec2(p.x, p.y));
  const ink: N = step(0.5, fract(line.y.mul(17))).mul(step(abs(line.x), 0.125)).mul(step(abs(line.y), 0.18));
  it.colorNode = mix(paper(), color(new Color('#8A6A48')), ink.mul(0.7));
  it.roughnessNode = float(0.85);
  it.emissiveNode = (it.colorNode as N).mul(color(new Color('#FFE2B4'))).mul(0.55);
  const mesh = still(new InstancedMesh(g, it as any, count));
  mesh.castShadow = true;
  set.extra.add(mesh);
}
function still(mesh: InstancedMesh): InstancedMesh {
  const none = new Matrix4();
  for (let i = 0; i < mesh.count; i++) mesh.setMatrixAt(i, none);
  mesh.frustumCulled = false;
  return mesh;
}

/** Specks of gold leaf in the light of the book. */
function dust(set: LiveSet, air: Air, pull: N, shine: N, fine: boolean): void {
  const count = fine ? 170 : 90;
  const g = new PlaneGeometry(1, 1);
  const seed = new Float32Array(count * 4);
  const roll = dice(97);
  for (let i = 0; i < seed.length; i++) seed[i] = roll();
  g.setAttribute('seed', new InstancedBufferAttribute(seed, 4));
  const it = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false });
  const s: N = attribute('seed', 'vec4');
  const life: N = fract(air.time.mul(s.w.mul(0.05).add(0.035)).add(s.x));
  // They come out, and when the two of them go in they go back too.
  const t: N = mix(life, float(1).sub(life), smoothstep(0.1, 0.6, pull));
  const angle: N = s.y.mul(TAU).add(t.mul(1.6));
  const wide: N = t.mul(3.6).mul(s.z.mul(0.7).add(0.5)).add(0.5);
  const spin: N = air.time.mul(s.z.mul(3).add(1.5)).add(s.y.mul(30));
  const size: N = s.z.mul(0.04).add(0.024);
  const [px, py]: N[] = [positionLocal.x.mul(cos(spin)), positionLocal.y];
  it.positionNode = world(cos(angle).mul(wide).add(px.mul(size)), sin(angle).mul(wide).mul(0.8).add(2.3).add(t.mul(0.8)).add(py.mul(size)).max(0.05), t.mul(7.5).sub(1.2));
  const out: N = varying(sin(life.mul(Math.PI)).mul(cos(spin).abs().mul(0.8).add(0.3)));
  it.colorNode = color(new Color('#FFC45A')).mul(out).mul(shine.mul(1.1).add(0.8));
  set.extra.add(still(new InstancedMesh(g, it as any, count)));
}

/** The light itself: blades that turn slowly, brighter at the way in. */
function rays(set: LiveSet, air: Air, shine: N): void {
  const g = new PlaneGeometry(17, 17);
  const it = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false });
  const mid = 2.25;
  it.positionNode = world(positionLocal.x, positionLocal.y.add(mid), float(1.75));
  const [x, y]: N[] = [positionWorld.z.sub(PORTAL.z), positionWorld.y.sub(mid)];
  const r: N = length(vec2(x, y.mul(0.86)));
  const a: N = atan(y, x);
  const { time } = air;
  // Whole numbers, so that there is no seam where the angle starts again.
  const blades: N = sin(a.mul(7).add(time.mul(0.21))).mul(0.5).add(sin(a.mul(11).sub(time.mul(0.33))).mul(0.32)).add(sin(a.mul(19).add(time.mul(0.27))).mul(0.18));
  const beam: N = smoothstep(-0.15, 0.95, blades);
  const fall: N = float(1).sub(smoothstep(1.2, mix(float(4.6), float(8.2), min(shine, 1)), r));
  const core: N = float(1).sub(smoothstep(0, 3.1, r)).pow(2);
  const away: N = smoothstep(1.2, 4.2, length(cameraPosition.sub(positionWorld)));
  it.colorNode = color(new Color('#FFB24A')).mul(fall.mul(fall).mul(beam).mul(smoothstep(0.3, 2.2, r)).mul(0.42).add(core.mul(0.2))).mul(shine.mul(0.75).add(0.55)).mul(away);
  const mesh = new Mesh(g, it);
  mesh.frustumCulled = false; mesh.renderOrder = 5;
  set.extra.add(mesh);
}
