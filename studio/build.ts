// node studio/build.ts <set>… [--quick] [--count] [--near=from,to]
// Sculpts the sets, bakes their light and writes what the page downloads.
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier } from 'meshoptimizer';
import { BufferAttribute, BufferGeometry, Color, DataUtils, Group, Matrix3, Matrix4, Mesh, type Object3D, Quaternion, Vector3 } from 'three';
import { type Lamp, type Look, type SceneInfo, reaction } from '../src/world/look.ts';
import { type Chunk, type Family, LIGHT_RANGE, type RigFile, type SetFile, pack16, pack8 } from '../src/world/format.ts';
import { bake } from './bake.ts';
import { setCoarse } from './sculpt/sdf.ts';
import { setEdge } from './sculpt/shapes.ts';

export interface Set3D {
  info: SceneInfo;
  lamps: Lamp[];
  /** Everything: a group with `userData.live` moves, and the rest gets baked light. */
  world: Group;
  /** Corners of the area where figures can be. */
  probes: { from: [number, number, number]; to: [number, number, number]; step: number };
}

const OUT = new URL('../public/world/', import.meta.url);
await MeshoptSimplifier.ready;
const slim = new WeakMap<BufferGeometry, BufferGeometry>();
/** Takes out the points that nobody would miss. `slack` is how far the surface may move, in the units of the thing. */
function lighten(g: BufferGeometry, slack: number): BufferGeometry {
  const known = slim.get(g);
  if (known) return known;
  const position = new Float32Array(g.attributes.position.array);
  const normal = new Float32Array(g.attributes.normal.array);
  const tone = g.attributes['tone']?.array;
  const wide = tone ? 6 : 3;
  const traits = tone ? new Float32Array(normal.length * 2) : normal;
  if (tone) for (let v = 0; v < normal.length / 3; v++) for (let c = 0; c < 3; c++) { traits[v * 6 + c] = normal[v * 3 + c]; traits[v * 6 + 3 + c] = tone[v * 3 + c]; }
  const index = new Uint32Array(g.index?.array ?? Array.from({ length: position.length / 3 }, (_, i) => i));
  const k = MeshoptSimplifier.getScale(position, 3);
  const [found] = MeshoptSimplifier.simplifyWithAttributes(index, position, 3, traits, wide, Array(wide).fill(0.35), null, 0, slack / k, []);
  const place = new Map<number, number>();
  const [p, n, t]: number[][] = [[], [], []];
  const order = Array.from(found, (v) => {
    let at = place.get(v);
    if (at === undefined) {
      place.set(v, (at = place.size));
      for (let c = 0; c < 3; c++) { p.push(position[v * 3 + c]); n.push(normal[v * 3 + c]); if (tone) t.push(tone[v * 3 + c]); }
    }
    return at;
  });
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  out.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3));
  if (tone) out.setAttribute('tone', new BufferAttribute(new Float32Array(t), 3));
  out.setIndex(order);
  slim.set(g, out);
  return out;
}

const SOLID = new Set(['plain', 'lamp', 'metal', 'cloth', 'cloud', 'sky']);
const LIMIT = 60000;
const CHUNK = 9;

const tint = (hex: string) => new Color(hex).toArray() as [number, number, number];
const bytes = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const full = (hex: string) => (hex.length === 4 ? '#' + [...hex.slice(1)].map((c) => c + c).join('') : hex);
/** The colour that a patterned surface throws on the others. */
const average = (look: Look) => {
  const a = tint(look.color);
  const b = look.color2 ? tint(look.color2) : a;
  return a.map((v, i) => Math.min(0.85, v * 0.65 + b[i] * 0.35)) as [number, number, number];
};
const family = (look: Look): Family => (SOLID.has(look.kind) ? 'solid' : (look.kind as Family));

/** The place of a point on the pattern: turned so that the grain runs along X, and in units of the pattern. */
function onPattern(look: Look, x: number, y: number, z: number): [number, number, number] {
  const k = look.scale ?? 1;
  if (look.kind === 'wood') return look.axis === 'y' ? [y * k, x * k, z * k] : look.axis === 'z' ? [z * k, x * k, y * k] : [x * k, y * k, z * k];
  if (look.kind === 'tolex') return [x * k * 0.02, y * k * 0.02, z * k * 0.02];
  if (look.kind === 'photo') return [x / k + 0.5, y / (k * (look.ratio ?? 213 / 236)) + 0.5, 0];
  return [x * k, y * k, z * k];
}

class Bin {
  position: number[] = []; normal: number[] = []; own: number[] = []; tag: number[] = []; look: Look[] = []; runs: number[] = []; index: number[] = [];
  /** Colours point by point, of the runs that have them. */
  tones: (ArrayLike<number> | undefined)[] = [];
  readonly family: Family; readonly photo: string | undefined; readonly shadow: boolean;
  constructor(family: Family, photo: string | undefined, shadow: boolean) { this.family = family; this.photo = photo; this.shadow = shadow; }
  get points() { return this.position.length / 3; }
}

/** Takes the teeth out of the shadows on big walls, where the points are far from each other. */
function soften(light: Float32Array, { position: p, normal: n, index }: { position: Float32Array; normal: Float32Array; index: Uint32Array }): void {
  for (let round = 0; round < 3; round++) {
    const sum = new Float32Array(light.length);
    const count = new Uint16Array(light.length / 3);
    const join = (a: number, b: number) => {
      const [i, j] = [a * 3, b * 3];
      if (n[i] * n[j] + n[i + 1] * n[j + 1] + n[i + 2] * n[j + 2] < 0.9) return;
      if ((p[i] - p[j]) ** 2 + (p[i + 1] - p[j + 1]) ** 2 + (p[i + 2] - p[j + 2]) ** 2 < 0.004) return;
      for (let c = 0; c < 3; c++) { sum[i + c] += light[j + c]; sum[j + c] += light[i + c]; }
      count[a]++; count[b]++;
    };
    for (let t = 0; t < index.length; t += 3) { join(index[t], index[t + 1]); join(index[t + 1], index[t + 2]); join(index[t + 2], index[t]); }
    for (let v = 0; v < count.length; v++) if (count[v]) for (let c = 0; c < 3; c++) light[v * 3 + c] = light[v * 3 + c] * 0.5 + (sum[v * 3 + c] / count[v]) * 0.5;
  }
}

async function build(name: string, quick: boolean): Promise<void> {
  const clock = performance.now();
  setCoarse(1.7);
  setEdge(1.5);
  const { default: make } = (await import(`./scenes/${name}.ts`)) as { default: () => Set3D };
  const set = make();
  set.world.updateMatrixWorld(true);
  const chunks: Uint8Array[] = [];
  let size = 0;
  const store = (data: Uint8Array): number => {
    const at = size;
    chunks.push(data);
    size += data.byteLength;
    return at;
  };

  const bins = new Map<string, Bin[]>();
  const pick = (where: string, look: Look, points: number): Bin => {
    const shadow = !look.glow && look.kind !== 'beam';
    const key = `${where}/${family(look)}/${look.photo ?? ''}/${shadow}`;
    const list = bins.get(key) ?? bins.set(key, []).get(key)!;
    if (!list.length || list.at(-1)!.points + points > LIMIT) list.push(new Bin(family(look), look.photo, shadow));
    return list.at(-1)!;
  };
  const [v, n, s] = [new Vector3(), new Vector3(), new Vector3()];
  const pour = (mesh: Mesh<BufferGeometry>, matrix: Matrix4, bin: Bin, tag: number) => {
    const look = mesh.userData.look as Look;
    const { position: p, normal: q } = mesh.geometry.attributes;
    const m = new Matrix3().getNormalMatrix(matrix);
    const start = bin.points;
    matrix.decompose(new Vector3(), new Quaternion(), s);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const flat = look.kind === 'photo' ? 1 : 0;
      bin.own.push(...onPattern(look, v.x * (flat || s.x), v.y * (flat || s.y), v.z * (flat || s.z)));
      v.applyMatrix4(matrix);
      bin.position.push(v.x, v.y, v.z);
      n.fromBufferAttribute(q, i).applyMatrix3(m).normalize();
      bin.normal.push(n.x, n.y, n.z);
      bin.tag.push(tag);
    }
    bin.look.push(look);
    bin.runs.push(p.count);
    bin.tones.push(mesh.geometry.attributes['tone']?.array);
    const index = mesh.geometry.index?.array ?? Array.from({ length: p.count }, (_, i) => i);
    const flip = matrix.determinant() < 0;
    for (let i = 0; i < index.length; i += 3) bin.index.push(start + index[i], start + index[i + (flip ? 2 : 1)], start + index[i + (flip ? 1 : 2)]);
  };

  const rigs: RigFile[] = [];
  let joints = 0;
  const rig = (top: Object3D) => {
    const file: RigFile = { name: top.name || `rig${rigs.length}`, first: joints, joints: [], data: top.userData.data ?? {} };
    const walk = (node: Object3D, joint: number, local: Matrix4, above = 0.0016) => {
      const slack = node.userData.slack ?? above;
      node.updateMatrix();
      const m = local.clone().multiply(node.matrix);
      if (node.userData.joint) {
        joint = file.joints.push({ name: node.name, parent: joint, matrix: m.toArray() }) - 1;
        m.identity();
      }
      if (node instanceof Mesh) {
        const size = node.getWorldScale(s).x;
        node.geometry = lighten(node.geometry, slack / size);
      }
      if (node instanceof Mesh) pour(node, m, pick(`figures/${file.name}`, node.userData.look, node.geometry.attributes.position.count), file.first + joint);
      node.children.forEach((child) => walk(child, joint, m, slack));
    };
    file.joints.push({ name: 'root', parent: -1, matrix: top.matrixWorld.toArray() });
    top.children.forEach((child) => walk(child, 0, new Matrix4()));
    joints += file.joints.length;
    rigs.push(file);
  };
  const near = process.argv.find((a) => a.startsWith('--near='))?.slice(7).split(',').map(Number);
  const visit = (node: Object3D) => {
    if (node.userData.live) return rig(node);
    if (node instanceof Mesh) {
      if (node.geometry.userData.sculpted) node.geometry = lighten(node.geometry, 0.004 / node.getWorldScale(s).x);
      node.geometry.computeBoundingSphere();
      const x = v.copy(node.geometry.boundingSphere!.center).applyMatrix4(node.matrixWorld).x;
      const wide = node.geometry.boundingSphere!.radius > CHUNK * 0.8;
      if (near && !wide && (x < near[0] || x > near[1])) return;
      const bin = pick(wide ? 'wide' : `x${Math.floor(x / CHUNK)}`, node.userData.look, node.geometry.attributes.position.count);
      pour(node, node.matrixWorld, bin, reaction(node.userData.look));
    }
    node.children.forEach(visit);
  };
  visit(set.world);

  const parts = [...bins.entries()].flatMap(([key, list]) => list.map((bin) => ({ live: key.startsWith('figures'), rig: key.startsWith('figures') ? key.split('/')[1] : undefined, bin })));
  const still = parts.filter((p) => !p.live && p.bin.family !== 'beam').map((p) => p.bin);
  const total = still.reduce((sum, b) => sum + b.position.length, 0);
  const corners = still.reduce((sum, b) => sum + b.index.length, 0);
  const all = { position: new Float32Array(total), normal: new Float32Array(total), tone: new Float32Array(total), glow: new Float32Array(total), index: new Uint32Array(corners) };
  const starts = new Map<Bin, number>();
  let [at, ti] = [0, 0];
  for (const b of still) {
    starts.set(b, at);
    all.position.set(b.position, at);
    all.normal.set(b.normal, at);
    let o = at;
    b.runs.forEach((count, r) => {
      const look = b.look[r];
      const [tone, glow] = [average(look), tint(look.color).map((c) => c * (look.glow ?? 0))];
      const own = b.tones[r];
      for (let i = 0; i < count * 3; i++, o++) {
        const c = own ? own[i] ** 2.2 : 0;
        all.tone[o] = own ? c : look.metal ? tone[i % 3] * 0.6 : tone[i % 3];
        all.glow[o] = own ? c * (look.glow ?? 0) : glow[i % 3];
      }
    });
    for (const i of b.index) all.index[ti++] = i + at / 3;
    at += b.position.length;
  }
  const { from, to, step } = set.probes;
  const count = from.map((p, i) => Math.max(2, Math.round((to[i] - p) / step) + 1)) as [number, number, number];
  const probes: number[] = [];
  for (let k = 0; k < count[2]; k++) for (let j = 0; j < count[1]; j++) for (let i = 0; i < count[0]; i++)
    probes.push(...[i, j, k].map((p, a) => from[a] + ((to[a] - from[a]) * p) / (count[a] - 1)));
  const live = parts.filter((p) => p.live).reduce((sum, p) => sum + p.bin.points, 0);
  console.log(`${name}: ${(total / 3).toLocaleString('pt-BR')} pontos parados, ${live.toLocaleString('pt-BR')} em ${rigs.length} figuras, modelado em ${((performance.now() - clock) / 1000).toFixed(1)} s`);
  if (process.argv.includes('--count')) {
    const by = new Map<string, number>();
    for (const { bin } of parts) bin.look.forEach((look, i) => { const k = `${look.kind} ${look.color}`; by.set(k, (by.get(k) ?? 0) + bin.runs[i]); });
    for (const [k, c] of [...by].toSorted((a, b) => b[1] - a[1]).slice(0, 16)) console.log(c, k);
    const along = new Map<number, number>();
    for (const b of still) for (let i = 0; i < b.position.length; i += 3) { const x = Math.floor(b.position[i] / 5) * 5; along.set(x, (along.get(x) ?? 0) + 1); }
    console.log([...along].toSorted((a, b) => a[0] - b[0]).map(([x, c]) => `${x}: ${Math.round(c / 1000)}k`).join('  '));
    return;
  }
  const { light, probeLight } = await bake(all, set.info, set.lamps, new Float32Array(probes), quick ? 24 : 96);
  soften(light, all);

  const write = ({ bin, live: moving, rig: whose }: (typeof parts)[number]): Chunk => {
    const points = bin.points;
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < bin.position.length; i++) { low[i % 3] = Math.min(low[i % 3], bin.position[i]); high[i % 3] = Math.max(high[i % 3], bin.position[i]); }
    const o = low.map((l, i) => (l + high[i]) / 2) as [number, number, number];
    const k = Math.max(...low.map((l, i) => (high[i] - l) / 2), 1e-3) * 1.0001;
    const position = new Int16Array(points * 4);
    const normal = new Uint8Array(points * 4);
    const [tone, mat, tint2, tint3] = Array.from({ length: 4 }, () => new Uint8Array(points * 4));
    const own = new Uint16Array(points * 4);
    let p = 0;
    bin.runs.forEach((run, r) => {
      const look = bin.look[r];
      const [a, b, c] = [bytes(full(look.color)), bytes(full(look.color2 ?? look.color)), bytes(full(look.color3 ?? look.color))];
      const mixed = look.kind === 'cloth' ? a.map((x, i) => Math.round((x + b[i]) / 2)) : a;
      const rough = Math.round((look.rough ?? 0.55) * 255);
      const m = [(look.metal ?? 0) * 255, (look.coat ?? 0) * 255, Math.sqrt((look.glow ?? 0) / 10) * 255, (look.soft ?? 0) * 255].map((x) => Math.min(255, Math.round(x)));
      const [hue, start] = [bin.tones[r], p];
      for (let e = p + run; p < e; p++) {
        for (let i = 0; i < 3; i++) {
          position[p * 4 + i] = Math.round(((bin.position[p * 3 + i] - o[i]) / k) * 32767);
          normal[p * 4 + i] = Math.round(bin.normal[p * 3 + i] * 127) & 255;
          own[p * 4 + i] = DataUtils.toHalfFloat(bin.own[p * 3 + i]);
        }
        position[p * 4 + 3] = bin.tag[p];
        normal[p * 4 + 3] = look.kind === 'cloth' ? 127 : 0;
        const at = (p - start) * 3;
        tone.set(hue ? [hue[at] * 255, hue[at + 1] * 255, hue[at + 2] * 255, rough] : [...mixed, rough], p * 4);
        mat.set(m, p * 4);
        tint2.set([...b, (look.kind === 'grille' || look.kind === 'photo') && look.color3 ? 255 : 0], p * 4);
        tint3.set([...c, 0], p * 4);
      }
    });
    const chunk: Chunk = { rig: whose, family: bin.family, photo: bin.photo, points, corners: bin.index.length, k, o, shadow: bin.shadow, at: {
      position: store(pack16(position, 4)), normal: store(pack8(normal, 4)), tint: store(pack8(tone, 4)), mat: store(pack8(mat, 4)),
      index: store(pack16(new Uint16Array(bin.index), 3)),
    } };
    if (bin.family !== 'solid') Object.assign(chunk.at, { own: store(pack16(own, 4)), tint2: store(pack8(tint2, 4)), tint3: store(pack8(tint3, 4)) });
    if (!moving && bin.family !== 'beam') {
      const lit = new Uint8Array(points * 4);
      const start = starts.get(bin)!;
      for (let i = 0; i < points; i++) {
        const c = [0, 1, 2].map((j) => Math.sqrt(Math.min(1, Math.max(0, light[start + i * 3 + j]) / LIGHT_RANGE)));
        const top = Math.max(...c, 1 / 255);
        const m = Math.ceil(top * 255) / 255;
        lit.set([...c.map((x) => Math.round((x / m) * 255)), Math.round(m * 255)], i * 4);
      }
      chunk.at.light = store(pack8(lit, 4));
    }
    return chunk;
  };
  const stills = parts.filter((p) => !p.live).map(write);
  const figures = parts.filter((p) => p.live).map(write);
  const lightAt = store(new Uint8Array(new Float32Array(probeLight).buffer));
  const file: SetFile = { info: set.info, stills, figures, rigs, probes: { from, to, count, at: lightAt } };
  const head = new TextEncoder().encode(JSON.stringify(file));
  const pad = (4 - ((head.length + 4) % 4)) % 4;
  const lead = new Uint8Array(4 + head.length + pad).fill(32);
  new DataView(lead.buffer).setUint32(0, head.length + pad, true);
  lead.set(head, 4);
  mkdirSync(OUT, { recursive: true });
  const packed = gzipSync(Buffer.concat([lead, ...chunks]), { level: 9 });
  writeFileSync(new URL(`${name}.bin`, OUT), packed);
  console.log(`${name}: ${(packed.length / 1e6).toFixed(2)} MB (${(size / 1e6).toFixed(1)} aberto), ${stills.length} + ${figures.length} malhas, pronto em ${((performance.now() - clock) / 1000).toFixed(1)} s`);
}

const names = process.argv.slice(2).filter((a) => !a.startsWith('--'));
for (const name of names) await build(name, process.argv.includes('--quick'));
