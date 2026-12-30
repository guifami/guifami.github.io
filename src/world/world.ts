import {
  BufferAttribute, BufferGeometry, Color, DataTexture, DataUtils, DirectionalLight, FloatType, Frustum, Group, type Material, Matrix4, Mesh, NearestFilter, NeutralToneMapping, Object3D, PCFShadowMap, PMREMGenerator,
  PerspectiveCamera, RGBAFormat, Scene, Sphere, type Texture, TextureLoader, Vector3, WebGPURenderer,
} from 'three/webgpu';
import { uniform } from 'three/tsl';
import { addressOf } from '../app/domain/address.ts';
import { type Chunk, type SetFile, unpack16, unpack8 } from './format.ts';
import type { SceneInfo, Shot } from './look.ts';
import { Air, JOINT_WIDTH, Paint, penumbra, photoTexture } from './paint.ts';
import type { Pond } from './pond.ts';
import { Print, type Tier } from './print.ts';
import type { Build, Limb, Person } from './puppet.ts';
import { haze, sky } from './sky.ts';

/** What the music is doing right now. Without sound, a silent clock answers. */
export interface Pulse {
  /** Seconds since the start. */
  time: number;
  /** Sixteenth notes since the start, with decimals. */
  tick: number;
  kick: number;
  snare: number;
  tune: number;
}
export interface Moment {
  /** Place inside the set, in metres. */
  x: number;
  pulse: Pulse;
  /** 1 when the visitor has stopped, and 0 when they are moving. */
  rest: number;
  /** 1 forwards, -1 backwards, and everything between while turning around. */
  way: number;
  /** Metres in a second, without the jerks of a wheel. */
  speed: number;
  /** 0 on a wide screen, 1 on a phone that stands up. */
  tall: number;
  /** Things that the visitor did here. */
  state: Readonly<Record<string, number>>;
}
export interface Mood {
  flash?: number;
  tint?: [number, number, number];
  contrast?: number;
  colour?: number;
  exposure?: number;
  fault?: number;
  shake?: number;
  /** What is left of the key light out of the pools of the follow spots, each one with its x, z, radius and floor. */
  dim?: number;
  pools?: readonly [Pool, Pool];
  /** The sets around this one do not stop its light, while they only wait for their turn. */
  alone?: boolean;
}
export type Pool = readonly [x: number, z: number, radius: number, floor: number];

/** The brain of a set: it knows where everything is for each place of the path. */
export interface Act {
  length: number;
  camera(m: Moment): Shot;
  play(set: LiveSet, m: Moment): Mood | void;
  /** Things that are not sculpted, but made on the page. */
  dress?(set: LiveSet, air: Air, fine: boolean, tier: Tier['name']): void;
  /** For places where the light changes along the way. */
  light?(m: Moment, info: SceneInfo): SceneInfo;
}

export class Rig {
  readonly joints: Object3D[];
  readonly root: Object3D;
  visible = true;
  private readonly byName = new Map<string, Object3D>();
  private person_?: Person;
  readonly rest: Matrix4[];
  constructor(readonly name: string, readonly first: number, joints: SetFile['rigs'][number]['joints'], readonly data: Record<string, number>) {
    this.rest = joints.map((j) => new Matrix4().fromArray(j.matrix));
    this.joints = joints.map((j, i) => {
      const it = new Object3D();
      it.name = j.name;
      this.rest[i].decompose(it.position, it.quaternion, it.scale);
      this.byName.set(j.name, it);
      return it;
    });
    joints.forEach((j, i) => j.parent >= 0 && this.joints[j.parent].add(this.joints[i]));
    this.root = this.joints[0];
    this.root.updateMatrixWorld(true);
  }
  get(name: string): Object3D {
    const it = this.byName.get(name);
    if (!it) throw new Error(`${this.name} has no joint ${name}`);
    return it;
  }
  /** Back to the pose in which it was sculpted. */
  reset(): void {
    this.joints.forEach((j, i) => this.rest[i].decompose(j.position, j.quaternion, j.scale));
  }
  get person(): Person {
    if (this.person_) return this.person_;
    const b = this.data as unknown as Build;
    const limb = (names: string[], lengths: [number, number]): Limb => ({ top: this.get(names[0]), mid: this.get(names[1]), end: this.get(names[2]), lengths });
    const shin = b.leg - b.thigh - b.foot * 1.22;
    return (this.person_ = {
      root: this.root, hips: this.get('hips'), spine: this.get('spine'), neck: this.get('neck'), build: b,
      arms: [limb(['armLeft', 'foreLeft', 'handLeft'], [b.arm, b.fore]), limb(['armRight', 'foreRight', 'handRight'], [b.arm, b.fore])],
      legs: [limb(['thighLeft', 'shinLeft', 'footLeft'], [b.thigh - 0.03, shin]), limb(['thighRight', 'shinRight', 'footRight'], [b.thigh - 0.03, shin])],
    });
  }
}

export class LiveSet {
  readonly group = new Group();
  /** For what the page makes by itself. */
  readonly extra = new Group();
  readonly rigs = new Map<string, Rig>();
  readonly loose: Record<string, any> = {};
  info!: SceneInfo;
  private table?: Float32Array;
  joints?: DataTexture;
  private probes?: { from: number[]; to: number[]; count: number[]; light: Float32Array };
  paint?: Paint;
  readonly figures: Mesh[] = [];
  readonly stills: Mesh[] = [];
  /** Everything that never moves, with the light in the air too. */
  private readonly fixed: Mesh[] = [];
  /** What its floor shows, when it is wet. */
  pond?: Pond;

  /** `from` is where the zero of the set is in the world, from left to right. */
  constructor(readonly id: string, readonly act: Act, readonly from: number) {
    this.group.position.x = from;
    this.group.add(this.extra);
  }
  rig(name: string): Rig {
    const it = this.rigs.get(name);
    if (!it) throw new Error(`No figure called ${name} in ${this.id}`);
    return it;
  }

  async fill(file: SetFile, bytes: ArrayBuffer, start: number, air: Air, photos: Record<string, Texture>, blank: Texture, fine: boolean): Promise<void> {
    this.info = file.info;
    const total = Math.max(1, file.rigs.reduce((n, r) => n + r.joints.length, 0));
    this.table = new Float32Array(JOINT_WIDTH * total * 4);
    this.joints = new DataTexture(this.table, JOINT_WIDTH, total, RGBAFormat, FloatType);
    this.joints.minFilter = this.joints.magFilter = NearestFilter;
    this.paint = new Paint(air, blank, photos, fine);
    const { probes } = file;
    const n = probes.count[0] * probes.count[1] * probes.count[2] * 18;
    this.probes = { ...probes, light: new Float32Array(bytes.slice(start + probes.at, start + probes.at + n * 4)) };
    for (const r of file.rigs) this.rigs.set(r.name, new Rig(r.name, r.first, r.joints, r.data));
    const add = (chunk: Chunk, live: boolean) => {
      const whole = geometry(chunk, bytes, start);
      const paint = this.paint!.material(chunk.family, chunk.photo, live ? this.joints! : null);
      for (const it of live || this.act.length < LONG ? [whole] : pieces(whole, chunk)) {
        const mesh = new Mesh(it, paint);
        mesh.userData = { k: chunk.k, o: chunk.o, rig: chunk.rig };
        mesh.frustumCulled = false;
        if (live) {
          whole.boundingSphere = new Sphere();
          mesh.userData['holds'] = holds(whole, chunk);
          this.figures.push(mesh);
        } else {
          mesh.scale.setScalar(chunk.k);
          mesh.position.set(...chunk.o);
          this.fixed.push(mesh);
          if (chunk.family !== 'beam') this.stills.push(mesh);
        }
        mesh.castShadow = chunk.shadow;
        mesh.receiveShadow = chunk.family !== 'beam';
        if (chunk.family === 'beam') mesh.renderOrder = 5;
        this.group.add(mesh);
      }
    };
    // It opens a set while another one is on the screen, so it gives way before the next frame is late.
    let since = performance.now();
    for (const [i, chunk] of [...file.stills, ...file.figures].entries()) {
      add(chunk, i >= file.stills.length);
      if (performance.now() - since > 5) { await breath(); since = performance.now(); }
    }
  }

  /** Writes where each joint is, and the light that gets to each figure. */
  settle(): void {
    if (!this.table) return;
    const t = this.table;
    for (const rig of this.rigs.values()) {
      // Who is not here was already taken out of the table.
      if (!rig.visible && this.away.has(rig)) continue;
      if (rig.visible) { rig.root.updateMatrixWorld(true); this.away.delete(rig); } else this.away.add(rig);
      const sides = this.lightAt(rig.root.position);
      rig.joints.forEach((joint, i) => {
        const o = (rig.first + i) * JOINT_WIDTH * 4;
        const e = joint.matrixWorld.elements;
        const k = rig.visible ? 1 : 0;
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) t[o + r * 4 + c] = e[c * 4 + r] * k;
        for (let s = 0; s < 6; s++) for (let c = 0; c < 3; c++) t[o + 12 + s * 4 + c] = sides[s * 3 + c];
      });
    }
    this.joints!.needsUpdate = true;
  }
  private readonly away = new Set<Rig>();
  private fresh = 3;
  /**
   * What nobody sees costs nothing. A thing has to be drawn when it is in the picture, and it has to stop the light when its shadow
   * may fall there. In the first frames everything is drawn, so that nothing has to be prepared later.
   */
  cull(lens: Frustum, lamp: Frustum, from: Vector3): void {
    if (this.fresh > 0) return void this.fresh--;
    const { y } = this.group.position;
    if (y !== this.stood) { this.stood = y; this.group.updateMatrixWorld(); }
    if (!this.settled) { this.settled = true; for (const mesh of [...this.fixed, ...this.figures, ...this.extra.children.filter((it) => it.userData['later'])]) mesh.frustumCulled = true; }
    for (const mesh of this.figures) {
      const { rig: name, holds } = mesh.userData as { rig?: string; holds: Float32Array };
      mesh.visible = !name || this.rigs.get(name)!.visible;
      if (!mesh.visible) continue;
      this.wrap(mesh.geometry.boundingSphere!, holds);
      this.lit(mesh, lens, lamp, from);
    }
    for (const mesh of this.fixed) this.lit(mesh, lens, lamp, from);
  }
  private lit(mesh: Mesh, lens: Frustum, lamp: Frustum, from: Vector3): void {
    if (!(mesh.userData['shade'] ??= mesh.castShadow)) return;
    const { center, radius } = BALL.copy(mesh.geometry.boundingSphere!).applyMatrix4(mesh.matrixWorld);
    let falls = this.shades && lamp.intersectsSphere(BALL);
    for (let i = 0; falls && i < 6; i++) {
      const side = lens.planes[i];
      const d = side.distanceToPoint(center);
      falls = Math.max(d, d - side.normal.dot(from) * FALL) >= -radius;
    }
    mesh.castShadow = falls;
  }
  /** The ball around what a figure is now, wherever its joints have gone. */
  private wrap(ball: Sphere, holds: Float32Array): void {
    const middle = ball.center.set(0, 0, 0);
    let count = 0;
    for (let i = 0; i < holds.length; i += 2) {
      const e = this.joint(holds[i]).matrixWorld.elements;
      if (e[0] || e[1] || e[2]) { middle.x += e[12]; middle.y += e[13]; middle.z += e[14]; count++; }
    }
    middle.multiplyScalar(1 / Math.max(1, count));
    ball.radius = 0;
    for (let i = 0; i < holds.length; i += 2) {
      const e = this.joint(holds[i]).matrixWorld.elements;
      const big = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
      if (big > 1e-3) ball.radius = Math.max(ball.radius, Math.hypot(e[12] - middle.x, e[13] - middle.y, e[14] - middle.z) + holds[i + 1] * big);
    }
  }
  private settled = false;
  private stood = NaN;
  private readonly rows: Object3D[] = [];
  private joint(row: number): Object3D {
    if (!this.rows.length) for (const rig of this.rigs.values()) rig.joints.forEach((it, i) => (this.rows[rig.first + i] = it));
    return this.rows[row];
  }

  private readonly sides = new Float32Array(18);
  private lightAt(at: Vector3): Float32Array {
    const { from, to, count, light } = this.probes!;
    const t = [at.x, at.y + 0.6, at.z].map((v, i) => Math.max(0, Math.min(count[i] - 1.001, ((v - from[i]) / (to[i] - from[i])) * (count[i] - 1))));
    const base = t.map(Math.floor);
    this.sides.fill(0);
    for (let c = 0; c < 8; c++) {
      const o = [c & 1, (c >> 1) & 1, c >> 2];
      const w = o.reduce((p, b, i) => p * (b ? t[i] - base[i] : 1 - t[i] + base[i]), 1);
      const p = base[0] + o[0] + count[0] * (base[1] + o[1] + count[1] * (base[2] + o[2]));
      for (let k = 0; k < 18; k++) this.sides[k] += light[p * 18 + k] * w;
    }
    return this.sides;
  }

  /** Whether its things stop the light. */
  shade(on: boolean): void {
    if (this.shades === on) return;
    this.shades = on;
    this.group.traverse((it) => { if (it instanceof Mesh) { it.userData['shade'] ??= it.castShadow; it.castShadow = on && it.userData['shade']; } });
  }
  private shades = true;

  dispose(): void {
    this.group.removeFromParent();
    this.group.traverse((it) => it instanceof Mesh && it.geometry.dispose());
    this.paint?.dispose();
    this.joints?.dispose();
    this.pond?.dispose();
    this.loose['dispose']?.();
  }
}

function geometry(chunk: Chunk, bytes: ArrayBuffer, start: number): BufferGeometry {
  const it = new BufferGeometry();
  const { at, points, corners } = chunk;
  const view = (from: number, size: number) => new Uint8Array(bytes, start + from, size);
  it.setAttribute('position', new BufferAttribute(unpack16(view(at.position!, points * 8), new Int16Array(points * 4), 4), 4, true));
  it.setAttribute('normal', new BufferAttribute(new Int8Array(unpack8(view(at.normal!, points * 4), points * 4, 4).buffer), 4, true));
  for (const name of ['tint', 'mat', 'light', 'tint2', 'tint3'] as const)
    if (at[name] !== undefined) it.setAttribute(name, new BufferAttribute(unpack8(view(at[name], points * 4), points * 4, 4), 4, true));
  if (at.own !== undefined) {
    // Not every graphics card takes half floats, so the page opens them.
    it.setAttribute('own', new BufferAttribute(Float32Array.from(unpack16(view(at.own, points * 8), new Uint16Array(points * 4), 4), DataUtils.fromHalfFloat), 4));
  }
  it.setIndex(new BufferAttribute(unpack16(view(at.index!, corners * 2), new Uint16Array(corners), 3), 1));
  const p = it.attributes['position'].array;
  const low = [1, 1, 1];
  const high = [-1, -1, -1];
  for (let i = 0; i < p.length; i += 4) for (let c = 0; c < 3; c++) { const v = p[i + c] / 32767; if (v < low[c]) low[c] = v; if (v > high[c]) high[c] = v; }
  const middle = new Vector3(...low.map((v, i) => (v + high[i]) / 2));
  it.boundingSphere = new Sphere(middle, middle.distanceTo(new Vector3(...high)));
  return it;
}

const BALL = new Sphere();
/** The longest shadow, in metres. */
const FALL = 60;
/** How far from each joint its points go: pairs of joint and radius. */
function holds(it: BufferGeometry, { k, o }: Chunk): Float32Array {
  const p = it.attributes['position'].array;
  const far = new Map<number, number>();
  for (let i = 0; i < p.length; i += 4) {
    const [x, y, z] = [(p[i] / 32767) * k + o[0], (p[i + 1] / 32767) * k + o[1], (p[i + 2] / 32767) * k + o[2]];
    const d = x * x + y * y + z * z;
    if (d > (far.get(p[i + 3]) ?? -1)) far.set(p[i + 3], d);
  }
  return Float32Array.from([...far].flatMap(([joint, d]) => [joint, Math.sqrt(d) + 0.05]));
}

/** Metres of each piece of the scenery. */
const PIECE = 8;
/** A shorter set than this one is always in the picture. */
const LONG = 30;
/** A long scenery in pieces, from left to right, that use the same points: only the ones that are seen get drawn. */
function pieces(whole: BufferGeometry, { k, o, corners }: Chunk): BufferGeometry[] {
  if (corners < 6000 || whole.boundingSphere!.radius * k < PIECE) return [whole];
  const p = whole.attributes['position'].array;
  const index = whole.index!.array;
  const lists = new Map<number, number[]>();
  for (let i = 0; i < corners; i += 3) {
    const x = ((p[index[i] * 4] + p[index[i + 1] * 4] + p[index[i + 2] * 4]) / 98301) * k + o[0];
    const cell = Math.floor(x / PIECE);
    let list = lists.get(cell);
    if (!list) lists.set(cell, (list = []));
    list.push(index[i], index[i + 1], index[i + 2]);
  }
  if (lists.size === 1) return [whole];
  return [...lists.values()].map((list) => {
    const it = new BufferGeometry();
    for (const [name, attribute] of Object.entries(whole.attributes)) it.setAttribute(name, attribute);
    it.setIndex(new BufferAttribute(Uint16Array.from(list), 1));
    const [low, high] = [new Vector3(1, 1, 1), new Vector3(-1, -1, -1)];
    for (const c of list) { const v = V0.set(p[c * 4] / 32767, p[c * 4 + 1] / 32767, p[c * 4 + 2] / 32767); low.min(v); high.max(v); }
    const middle = low.clone().add(high).multiplyScalar(0.5);
    it.boundingSphere = new Sphere(middle, middle.distanceTo(high));
    return it;
  });
}
const V0 = new Vector3();

export interface Place {
  id: string;
  /** Metres of the path until its door. */
  from: number;
  act: Act;
  /** Where its zero is built: along the world, and how high. */
  at: readonly [x: number, y: number];
}

const smooth = (t: number) => t * t * (3 - 2 * t);
/** Lets the page draw and answer, and comes back. */
const breath = (): Promise<void> => { const { scheduler } = globalThis as { scheduler?: { yield?: () => Promise<void> } }; return scheduler?.yield?.() ?? pause(0); };
const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
/** A graphics card may never answer. Nobody waits for it forever. */
const within = <T>(ms: number, work: Promise<T>, what: string): Promise<T> => Promise.race([work, pause(ms).then(() => { throw new Error(`${what} took too long`); })]);
/** The network blinks, so it asks three times. From the second one on, it does not trust what the browser has kept. */
async function unpack(url: string, tell: (part: number) => void): Promise<ArrayBuffer> {
  for (let turn = 0; ; turn++) {
    try {
      const packed = await fetch(url, turn ? { cache: 'reload' } : {});
      if (!packed.ok) throw new Error(`${url}: ${packed.status}`);
      const all = Number(packed.headers.get('content-length')) || 0;
      let got = 0;
      const count = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform: (piece, out) => { got += piece.length; if (all) tell(Math.min(1, got / all)); out.enqueue(piece); } });
      return await new Response(packed.body!.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    } catch (error) {
      if (turn === 2) throw error;
      await pause(500 * 3 ** turn);
    }
  }
}
/** Half of the stretch in which the light of a set gives way to the next one. */
const SEAM = 2.6;

export class World {
  readonly air = new Air();
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(30, 1, 0.3, 260);
  readonly sets = new Map<string, LiveSet>();
  private readonly loading = new Map<string, Promise<void>>();
  /** How much of each set is ready, from 0 to 1, for who is waiting for it. */
  readonly done = new Map<string, number>();
  private readonly sun = new DirectionalLight(0xffffff, 1);
  private readonly spread = uniform(0);
  private readonly pmrem: PMREMGenerator;
  private readonly blank: Texture;
  private readonly photos: Record<string, Texture> = {};
  readonly print: Print;
  private readonly eyes = [new Frustum(), new Frustum()] as const;
  private clock = 0;
  /** How high the zero of the set of now is built. */
  private floor = 0;
  private queue: Promise<void> = Promise.resolve();
  readonly size = { width: 1, height: 1 };

  private constructor(readonly renderer: WebGPURenderer, private readonly base: string, private readonly places: readonly Place[], readonly tier: Tier) {
    this.pmrem = new PMREMGenerator(renderer);
    const empty = new Scene();
    empty.background = new Color('#8899aa');
    this.blank = this.pmrem.fromScene(empty).texture;
    (this.scene as any).backgroundNode = sky(this.air);
    (this.scene as any).fogNode = haze(this.air);
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(tier.shadow);
    sun.shadow.normalBias = 0.025;
    sun.shadow.bias = -0.0005;
    if (tier.name === 'high') sun.shadow.filterNode = penumbra(this.spread, 14);
    this.scene.add(sun, sun.target);
    this.print = new Print(renderer, this.scene, this.camera, tier);
  }

  static async open(canvas: HTMLCanvasElement, base: string, places: readonly Place[], tier: Tier, webgl = false): Promise<World> {
    const renderer = new WebGPURenderer({ canvas, antialias: false, forceWebGL: webgl, powerPreference: 'high-performance' });
    renderer.toneMapping = NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    try {
      await within(webgl ? 20_000 : 8_000, renderer.init(), 'The graphics card');
    } catch (error) {
      // It may still answer, when nobody needs it anymore.
      void renderer.init().then(() => renderer.dispose(), () => undefined);
      throw error;
    }
    // Without WebGPU the shade of the corners comes out too dark. The scenery already has its own, from the bake.
    const modern = (renderer.backend as unknown as { isWebGPUBackend?: boolean }).isWebGPUBackend === true;
    return new World(renderer, base, places, modern ? tier : { ...tier, corners: false });
  }

  /** Brings one set. Nobody waits: what is already here goes on. */
  load(id: string): Promise<void> {
    const known = this.loading.get(id);
    if (known) return known;
    const job = this.bring(id);
    this.loading.set(id, job);
    return job;
  }

  private async bring(id: string): Promise<void> {
    const place = this.places.find((p) => p.id === id)!;
    const set = new LiveSet(id, place.act, place.at[0]);
    {
      const bytes = await unpack(addressOf(`world/${id}.bin`, new URL(this.base, location.href).href), (part) => this.done.set(id, part * 0.6));
      const head = new DataView(bytes).getUint32(0, true);
      const file = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, head))) as SetFile;
      for (const chunk of [...file.stills, ...file.figures]) if (chunk.photo && !this.photos[chunk.photo]) this.photos[chunk.photo] = photoTexture(await new TextureLoader().loadAsync(this.base + chunk.photo));
      if (!this.loading.has(id)) return;
      await set.fill(file, bytes, 4 + head, this.air, this.photos, this.blank, this.tier.fine);
      if (!this.loading.has(id)) return set.dispose();
    }
    place.act.dress?.(set, this.air, this.tier.fine, this.tier.name);
    this.done.set(id, 0.7);
    set.settle();
    set.group.visible = false;
    this.scene.add(set.group);
    // One at a time: what a set prepares would mix with what the other one is preparing.
    const before = this.queue;
    this.queue = before.then(async () => {
      if (!this.loading.has(id)) return;
      if (this.tier.fine && set.paint) this.mirror(set);
      this.done.set(id, 0.78);
      await this.warm(set, (part) => this.done.set(id, 0.78 + part * 0.2));
    });
    await this.queue;
    if (!this.loading.has(id)) return set.dispose();
    this.sets.set(id, set);
    this.done.set(id, 1);
  }

  /** Reflections: the set as seen from its middle, without the figures. */
  private mirror(set: LiveSet): void {
    const alone = new Scene();
    (alone as any).backgroundNode = sky(this.air);
    this.air.mix(set.info, set.info, 0);
    const parent = set.group.parent;
    set.group.position.y = 0;
    alone.add(set.group);
    // This photograph has one output, and the lens has two: without a key of its own, one would use the program of the other.
    const materials = new Set<Material>();
    set.group.traverse((it) => it instanceof Mesh && materials.add(it.material as Material));
    materials.forEach((it) => { const own = it.customProgramCacheKey(); it.customProgramCacheKey = () => `mirror-${own}`; it.needsUpdate = true; });
    for (const it of set.figures) it.visible = false;
    set.extra.visible = false;
    const [x, y, z] = set.info.mirror;
    const target = this.pmrem.fromScene(alone, 0.01, 0.1, 200, { size: 128, position: new Vector3(x + set.from, y, z) } as any);
    materials.forEach((it) => { Reflect.deleteProperty(it, 'customProgramCacheKey'); it.needsUpdate = true; });
    set.paint!.reflectFrom(target.texture);
    for (const it of set.figures) it.visible = true;
    set.extra.visible = true;
    if (parent) parent.add(set.group);
    else set.group.removeFromParent();
  }

  /** Prepares the materials before the set is seen, so that the walk does not stop. */
  private async warm(set: LiveSet, tell: (part: number) => void): Promise<void> {
    set.group.visible = true;
    const work = this.print.compile(set.group, tell);
    // It is already in line. If it stayed visible, the frames drawn in the meantime would show it before it is ready.
    set.group.visible = false;
    try {
      await within(15_000, work, set.id);
      await set.pond?.compile(this.renderer, this.camera);
    } catch { /* The first frame will do it. */ }
  }

  drop(id: string): void {
    this.sets.get(id)?.dispose();
    this.sets.delete(id);
    this.loading.delete(id);
    this.done.delete(id);
  }

  resize(width: number, height: number, ratio: number): void {
    Object.assign(this.size, { width, height });
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
  }

  /** Draws the world for one place of the path. Returns false while that place has not arrived. */
  frame(s: number, still: Omit<Moment, 'x' | 'state'>, states: Record<string, Record<string, number>>, nudge = 0): boolean {
    const i = Math.max(0, this.places.findLastIndex((p) => s >= p.from));
    const here = this.places[i];
    const end = here.from + here.act.length;
    const set = this.sets.get(here.id);
    if (!set) return false;
    // Near an end, the next set starts to show.
    const side = s - here.from < SEAM && i > 0 ? this.places[i - 1] : end - s < SEAM && this.places[i + 1] ? this.places[i + 1] : null;
    const other = side && this.sets.get(side.id);
    const before = other && side!.from < here.from;
    const t = !other ? 0 : before ? smooth(0.5 + (s - here.from) / (2 * SEAM)) : smooth(0.5 - (end - s) / (2 * SEAM));
    const moods: [LiveSet, Mood, number][] = [];
    const infos = new Map<LiveSet, SceneInfo>();
    const shots: [Shot, readonly [number, number], number][] = [];
    // The floor of where the visitor is, is always at zero. What is above or below it moves instead.
    const up = (this.floor = here.at[1]);
    for (const [id, it] of this.sets) {
      const p = this.places.find((q) => q.id === id)!;
      const near = s > p.from - 13 && s < p.from + p.act.length + 13;
      it.group.visible = near;
      if (!near) continue;
      const spot = [p.at[0], p.at[1] - up] as const;
      it.group.position.y = spot[1];
      const m: Moment = { ...still, x: s - p.from, state: states[id] ?? {} };
      const mood = p.act.play(it, m) ?? {};
      it.settle();
      const w = it === set ? (other ? (before ? t : 1 - t) : 1) : it === other ? (before ? 1 - t : t) : 0;
      if (w > 0) infos.set(it, p.act.light?.(m, it.info) ?? it.info);
      if (w > 0) { moods.push([it, mood, w]); shots.push([p.act.camera(m), spot, w]); }
    }
    const alone = moods.some(([, m]) => m.alone);
    for (const it of this.sets.values()) if (it.group.visible) it.shade(!alone || infos.has(it));
    const [a, b] = (other ? (before ? [other, set] : [set, other]) : [set, set]).map((it) => infos.get(it) ?? it.info);
    const { exposure, bloom } = this.air.mix(a, b, other ? t : 0);
    const sum = (key: 'flash' | 'fault' | 'shake', none = 0) => moods.reduce((n, [, m, w]) => n + (m[key] ?? none) * w, 0);
    const mean = (key: 'contrast' | 'colour' | 'exposure' | 'dim') => moods.reduce((n, [, m, w]) => n + (m[key] ?? 1) * w, 0);
    this.renderer.toneMappingExposure = exposure * mean('exposure');
    this.print.set({
      bloom, flash: sum('flash'), contrast: mean('contrast'), colour: mean('colour'),
      tint: [0, 1, 2].map((c) => moods.reduce((n, [, m, w]) => n + (m.tint?.[c] ?? 1) * w, 0)) as [number, number, number],
    });

    const { pulse } = still;
    const { air, camera } = this;
    air.time.value = pulse.time; air.tick.value = pulse.tick; air.kick.value = pulse.kick; air.snare.value = pulse.snare; air.tune.value = pulse.tune;
    air.fault.value = sum('fault');
    air.dim.value = mean('dim');
    for (const [it, { pools }] of moods) pools?.forEach(([x, z, r, y], i) => air.pools[i].value.set(x + it.from, z, r, y + it.group.position.y));

    const blend = (pick: (shot: Shot) => readonly number[], world: boolean) =>
      shots.reduce((out, [shot, from, w]) => out.map((v, c) => v + (pick(shot)[c] + (world && c < 2 ? from[c] : 0)) * w), [0, 0, 0]);
    const eye = blend((q) => q.at, true);
    const look = blend((q) => q.look, true);
    const lens = blend((q) => q.focus, false);
    const shake = sum('shake');
    camera.fov = shots.reduce((n, [q, , w]) => n + q.fov * w, 0);
    camera.position.set(eye[0] + nudge + Math.sin(pulse.time * 31) * shake, eye[1] + Math.sin(pulse.time * 27) * shake, eye[2]);
    camera.lookAt(look[0] + nudge * 0.4, look[1], look[2]);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    this.print.focus(lens[0], lens[1], lens[2]);
    air.sunset2.value.set(0.03, 0.165, -1).normalize();

    // The key light walks with the camera, in whole pixels of the shadow, so that the edges do not shimmer.
    const [ka, kb] = [a.key, b.key];
    const k = other ? t : 0;
    const reach = ka.reach + (kb.reach - ka.reach) * k;
    const aim = V1.set(look[0], ka.to[1] + (kb.to[1] - ka.to[1]) * k + (look[1] - 1.6) * 0.6, ka.to[2] + (kb.to[2] - ka.to[2]) * k);
    const dir = air.keyDir.value as Vector3;
    const right = V2.crossVectors(UP, dir).normalize();
    const over = V3.crossVectors(dir, right);
    const texel = (reach * 2) / this.tier.shadow;
    const [u, v, w] = [aim.dot(right), aim.dot(over), aim.dot(dir)];
    aim.copy(right).multiplyScalar(Math.round(u / texel) * texel).addScaledVector(over, Math.round(v / texel) * texel).addScaledVector(dir, w);
    const { sun } = this;
    sun.target.position.copy(aim);
    sun.position.copy(aim).addScaledVector(dir, 40);
    sun.color.copy(air.keyRgb.value as Color);
    sun.intensity = Math.PI;
    sun.shadow.radius = ka.soft + (kb.soft - ka.soft) * k;
    this.spread.value = (ka.spread ?? 0) * (1 - k) + (kb.spread ?? 0) * k;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 90 });
    sun.shadow.camera.updateProjectionMatrix();
    // The two that look: the camera, and the light from where it is now.
    const { coordinateSystem, reversedDepth } = camera;
    this.eyes[0].setFromProjectionMatrix(M1.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), coordinateSystem, reversedDepth);
    M2.lookAt(sun.position, sun.target.position, UP).setPosition(sun.position).invert();
    const eye2 = sun.shadow.camera;
    this.eyes[1].setFromProjectionMatrix(M1.multiplyMatrices(eye2.projectionMatrix, M2), eye2.coordinateSystem, eye2.reversedDepth);
    for (const it of this.sets.values()) if (it.group.visible) it.cull(...this.eyes, dir);
    for (const it of this.sets.values()) if (it.group.visible && it.pond?.awake) it.pond.draw(this.renderer, camera, it.group.position);
    this.print.render();
    this.clock++;
    return true;
  }

  close(): void {
    for (const id of [...this.sets.keys()]) this.drop(id);
    this.renderer.dispose();
  }

  /** Where a point of a set falls on the screen, in pixels. */
  project(id: string, at: readonly [number, number, number], out: { x: number; y: number; depth: number }): boolean {
    const p = this.places.find((q) => q.id === id)!;
    V1.set(at[0] + p.at[0], at[1] + p.at[1] - this.floor, at[2]).project(this.camera);
    out.x = (V1.x * 0.5 + 0.5) * this.size.width;
    out.y = (-V1.y * 0.5 + 0.5) * this.size.height;
    out.depth = V1.z;
    return V1.z < 1;
  }
}
const [V1, V2, V3] = [new Vector3(), new Vector3(), new Vector3()];
const UP = new Vector3(0, 1, 0);
const [M1, M2] = [new Matrix4(), new Matrix4()];
