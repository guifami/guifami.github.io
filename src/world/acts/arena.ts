import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, LatheGeometry, Mesh, MeshBasicNodeMaterial, OctahedronGeometry,
  PlaneGeometry, SphereGeometry, Vector2,
} from 'three/webgpu';
import {
  Fn, abs, atan, attribute, cameraPosition, cameraWorldMatrix, color, cos, dot, exp, float, floor, fract, fwidth, max, mix, normalize, positionGeometry, positionWorld, pow, saturate, sin, smoothstep,
  step, texture, uniform, uv, varying, vec2, vec3, vec4,
} from 'three/tsl';
import { STAGE } from '../../app/domain/journey.ts';
import type { Air } from '../paint.ts';
import { UNSHAPED } from '../shaped.ts';
import type { LiveSet } from '../world.ts';

type N = any;
const C = STAGE.middle;
/** A place on the picture, turned to the camera, as a step in the world. */
const facing = (across: N, up: N): N => (cameraWorldMatrix as N).mul((vec4 as N)(across, up, 0, 0)).xyz;

/** Where everything that hangs, stands or shines is. The studio builds the metal, and this file makes the light come out of it. */
export const RIG = {
  /** Height of the trusses, and how far each one is: over the audience, over the band, and behind it. */
  high: 10.3, front: 1.7, back: -6.7, from: 11.2, to: 32.8,
  /** The big screen and its two wings: middle, size, and distance. */
  wall: { x: C, y: 6.1, z: -8.3, w: 12.6, h: 6.6 }, wing: { x: 8.75, y: 5.3, z: -7.9, w: 3.3, h: 6.4 },
  /** The tower of the technicians, in the middle of the audience. */
  tower: { x: C, z: 32, w: 5.6, d: 4.2 },
} as const;
/** The moving lights: where they are, where they look (forwards and sideways, in radians), and the part of the show they belong to. */
interface Head { at: [number, number, number]; pitch: number; roll: number; sway: [number, number]; phase: number; cool: boolean }
export const HEADS: readonly Head[] = [
  ...Array.from({ length: 10 }, (_, i): Head => { const t = i / 9 - 0.5; return { at: [C + t * 19.4, RIG.high - 0.42, RIG.back], pitch: 0.78, roll: t * 0.9, sway: [0.24, 0.3], phase: i * 0.7, cool: i % 2 === 0 }; }),
  ...Array.from({ length: 8 }, (_, i): Head => { const t = i / 7 - 0.5; return { at: [C + t * 20.6, STAGE.high + 0.42, -7.3], pitch: 2.62, roll: Math.PI - t * 1.5, sway: [0.2, 0.26], phase: i * 0.9 + 2, cool: i % 2 === 1 }; }),
  ...Array.from({ length: 6 }, (_, i): Head => { const s = i < 3 ? -1 : 1; const k = i % 3; return { at: [C + s * (5.4 + k * 1.5), RIG.high - 0.42, RIG.front], pitch: 0.95, roll: s * (0.35 + k * 0.22), sway: [0.2, 0.2], phase: i * 1.1 + 1, cool: i % 2 === 0 }; }),
];

/** What the act moves: everything here is decided by the place of the visitor, and the rest by the music. */
export interface Lights {
  /** Light of the moving heads, of the audience, of the phones and of the end. */
  readonly beams: N; readonly house: N; readonly phones: N; readonly finale: N;
  /** How high the sun of the screen is. */
  readonly sun: N;
  readonly warm: { value: Color }; readonly cool: { value: Color };
  /** What can only be seen from the stage. */
  readonly far: Group;
}

const dice = (seed: number) => { let s = seed; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0) / 4294967296; };
/** The field goes up, so that who is far can also see. */
export const field = (z: number): number => Math.max(0, z - 23) ** 1.35 * 0.021;

const [SHIRT, HEAD, SLEEVE, HAND, EYE] = [0, 1, 2, 3, 4];
/** The middle of a head, and its radius. */
const [NECK, ROUND] = [0.94, 0.19];
/** A head whose hair is a little thicker than its skin. Where one ends and the other begins is decided by the shader. */
function head(across: number, down: number): BufferGeometry {
  const g = new SphereGeometry(ROUND, across, down);
  const p = g.attributes['position'];
  for (let i = 0; i < p.count; i++) {
    const [y, z] = [p.getY(i) / ROUND, p.getZ(i) / ROUND];
    const k = y > 0.4 - 0.85 * Math.max(0, Math.min(1, (z + 0.6) / 1)) ? 1.09 : 1;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
  }
  return g.translate(0, NECK, 0);
}
/** Puts pieces together, and writes on each point what it is a piece of. */
function person(parts: [BufferGeometry, number][]): InstancedBufferGeometry {
  const [p, n, kind, index]: number[][] = [[], [], [], []];
  for (const [g, what] of parts) {
    const from = kind.length;
    const [a, b] = [g.attributes['position'], g.attributes['normal']];
    for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); n.push(b.getX(i), b.getY(i), b.getZ(i)); kind.push(what); }
    if (g.index) for (let i = 0; i < g.index.count; i++) index.push(from + g.index.getX(i));
    else for (let i = 0; i < a.count; i++) index.push(from + i);
  }
  const it = new InstancedBufferGeometry();
  it.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  it.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3));
  it.setAttribute('kind', new BufferAttribute(new Float32Array(kind), 1));
  it.setIndex(index);
  return it;
}
/** Somebody of the audience, who looks to -Z: less and less detail for who is far. */
function fan(detail: 0 | 1 | 2): InstancedBufferGeometry {
  if (detail === 2) return person([[new CylinderGeometry(0.1, 0.19, 0.74, 4, 1, true).translate(0, 0.37, 0), SHIRT], [new OctahedronGeometry(0.21).translate(0, NECK - 0.02, 0), HEAD]]);
  const sides = detail ? 5 : 8;
  const profile = (detail ? [[0.17, 0], [0.18, 0.45], [0.07, 0.75]] : [[0.165, 0], [0.185, 0.3], [0.17, 0.58], [0.12, 0.7], [0.05, 0.77]]).map(([x, y]) => new Vector2(x, y));
  const parts: [BufferGeometry, number][] = [
    [new LatheGeometry(profile, sides), SHIRT], [head(detail ? 7 : 11, detail ? 5 : 8), HEAD],
  ];
  for (const s of [-1, 1]) {
    const arm = new CylinderGeometry(0.052, 0.072, 0.5, detail ? 3 : 6, 1, true).rotateZ(-s * 0.2).translate(s * 0.215, 0.85, 0);
    parts.push([arm, SLEEVE]);
    if (!detail) parts.push([new SphereGeometry(0.06, 7, 5).translate(s * 0.27, 1.12, 0), HAND], [new SphereGeometry(0.024, 5, 4).scale(1, 1.4, 0.5).translate(s * 0.068, 0.93, -0.186), EYE]);
  }
  return person(parts);
}

const SHIRTS = ['#4D6FD9', '#E9E4D8', '#6AC3FF', '#D98A7A', '#C23A2A', '#F2C46A', '#8FBF9A', '#2F3E57', '#FF7A2A', '#3A3F4A'].map((c) => new Color(c));
const SKINS = ['#E9AE86', '#C98A62', '#8D5A3C', '#F1C3A0', '#6B432C'].map((c) => new Color(c));
type Seat = { x: number; z: number; k: number; phase: number; energy: number; phone: number; seed: number };
/** The places of the audience between two distances from the stage, wider and wider. */
function seats(from: number, to: number, gap: number, seed: number, side = false): Seat[] {
  const rnd = dice(seed);
  const out: Seat[] = [];
  const { tower } = RIG;
  for (let z = from, r = 0; z < to; z += gap * 0.92, r++) {
    const wide = Math.max(side ? 20 : 12.4, 8.6 + (z + 5) * 0.66);
    for (let x = C - wide + (r % 2) * gap * 0.5; x < C + wide; x += gap) {
      const at = { x: x + (rnd() - 0.5) * gap * 0.4, z: z + (rnd() - 0.5) * gap * 0.35 };
      const [k, phase, energy, phone, who] = [0.98 + rnd() * 0.34, rnd(), rnd(), rnd(), rnd()];
      if (Math.abs(at.x - tower.x) < tower.w / 2 + 0.7 && Math.abs(at.z - tower.z) < tower.d / 2 + 0.8) continue;
      // Beside the stairs there is only somebody when the stage is seen from the front.
      if ((at.x < STAGE.from + 0.4 && at.z < 9.5) !== side) continue;
      out.push({ ...at, k, phase, energy, phone, seed: who });
    }
  }
  return out;
}

/** Everything of the last show that is not sculpted: thousands of people, the light in the air, the screens and the end. */
export function arena(set: LiveSet, air: Air, fine: boolean): Lights {
  const { extra } = set;
  const far = new Group();
  extra.add(far);
  const it: Lights = { beams: uniform(1), house: uniform(1), phones: uniform(1), finale: uniform(0), sun: uniform(0), warm: uniform(new Color('#FFB45A')) as any, cool: uniform(new Color('#6AC3FF')) as any, far };
  const [warm, cool]: N[] = [it.warm, it.cool];
  const beat = (sixteenths: number, shift: N = 0): N => sin(air.tick.mul((Math.PI * 2) / sixteenths).add(shift));
  const local: N = vec3(positionWorld.x.sub(set.from), positionWorld.y, positionWorld.z);
  const glowing = (): MeshBasicNodeMaterial => new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, fog: false, mrtNode: UNSHAPED });
  const show = (g: BufferGeometry, material: MeshBasicNodeMaterial, where: Group = extra, order = 0): Mesh => {
    const mesh = new Mesh(g, material as any);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    where.add(mesh);
    return mesh;
  };

  /** The light of the stage that gets to somebody of the audience, and the beams that walk over the heads. */
  const house = (at: N, n: N, albedo: N): N => {
    const to: N = vec3(C, 5.4, -3).sub(at);
    const away: N = to.length();
    const l: N = to.div(away);
    const eye: N = normalize(cameraPosition.sub(positionWorld));
    const fall: N = float(1).div(float(1).add(away.div(15).pow(2)));
    const front: N = saturate(dot(n, l).mul(0.8).add(0.12));
    const edge: N = pow(float(1).sub(saturate(dot(n, eye))), 2.4).mul(saturate(dot(n, l).mul(1.3).add(0.35)));
    const spot = (a: number, b: number, c: number, d: number): N => smoothstep(0.45, 1, sin(at.x.mul(a).add(air.time.mul(c))).mul(sin(at.z.mul(b).add(air.time.mul(d)))));
    const sweep: N = mix(warm, cool, 0.2).mul(spot(0.27, 0.21, 0.5, -0.34)).add(cool.mul(spot(0.19, 0.24, -0.42, 0.3)));
    const night: N = color('#2A4078').mul(0.3);
    const wash: N = mix(warm, cool, saturate(n.x.mul(0.5).add(0.45))).mul(front).mul(fall).mul(2.7);
    const passing: N = sweep.mul(saturate(n.y.mul(0.55).add(0.5))).mul(fall.mul(2).add(0.55));
    const rim: N = mix(warm, vec3(1), 0.25).mul(edge).mul(fall).mul(1.7).mul(albedo.mul(0.6).add(0.4));
    return albedo.mul(night.add(wash).add(passing)).add(rim).mul(it.house);
  };

  // The audience, in three bands.
  const near = seats(4.6, 20.4, fine ? 0.7 : 0.88, 3);
  const middle = seats(20.8, 36, fine ? 0.82 : 1.15, 5);
  const back = seats(36.4, 86, fine ? 1.05 : 1.7, 7);
  const corner = seats(4.6, 9.5, fine ? 0.7 : 0.88, 9, true);
  const energy = (s: N): N => step(0.42, s.y);
  /** How much somebody hops, and the slow wave of the arms that crosses the whole field. */
  const hop = (s: N): N => abs(mix(beat(16, s.x.mul(1.6)), beat(8, s.x.mul(0.8)), step(0.6, s.y))).mul(s.y.mul(0.13).add(0.02));
  const wave = (s: N, seat: N): N => mix(beat(16, s.x.mul(6.28)), beat(32, seat.x.mul(0.12)), step(s.z, 0.2)).mul(0.34);
  ([[near, 0, extra], [corner, 1, far], [middle, 1, far], [back, 2, far]] as const).forEach(([list, detail, where]) => {
    const g = fan(detail);
    const row = (size: number, of: (s: Seat) => number[]) => new InstancedBufferAttribute(new Float32Array(list.flatMap(of)), size);
    g.instanceCount = list.length;
    g.setAttribute('seat', row(4, (s) => [s.x, field(s.z), s.z, s.k]));
    g.setAttribute('who', row(4, (s) => [s.phase, s.energy, s.phone, s.seed]));
    g.setAttribute('shirt', row(3, (s) => SHIRTS[Math.floor(s.seed * 997) % SHIRTS.length].toArray()));
    g.setAttribute('skin', row(3, (s) => SKINS[Math.floor(s.seed * 7919) % SKINS.length].toArray()));
    const [seat, who, kind]: N[] = [attribute('seat', 'vec4'), attribute('who', 'vec4'), attribute('kind', 'float')];
    const is = (k: number): N => step(abs(kind.sub(k)), 0.5);
    const arm: N = is(SLEEVE).add(is(HAND));
    const ahead: N = normalize(vec2(float(C).sub(seat.x), float(-2).sub(seat.z)));
    const turn = (v: N): N => vec3(ahead.y.negate().mul(v.x).sub(ahead.x.mul(v.z)), v.y, ahead.x.mul(v.x).sub(ahead.y.mul(v.z)));
    const m = new MeshBasicNodeMaterial();
    m.positionNode = Fn(() => {
      const p: N = mix(positionGeometry, vec3(0, 0.5, 0), arm.mul(float(1).sub(energy(who))));
      const high: N = p.y.sub(0.6);
      const swing: N = wave(who, seat).mul(max(high, 0)).mul(arm).add(beat(32, seat.x.mul(0.2)).mul(0.05).mul(p.y));
      const own: N = vec3(p.x.add(swing), p.y.add(hop(who)), p.z).mul(seat.w);
      return seat.xyz.add(turn(own));
    })();
    // Hair on the top and on the back of the head, with a line that is clean at any distance.
    const q: N = (varying(positionGeometry) as N).sub(vec3(0, NECK, 0)).div(ROUND);
    const hair: N = smoothstep(-0.05, 0.05, q.y.sub(mix(float(0.42), float(-0.45), smoothstep(-0.62, 0.35, q.z)).add(who.w.sub(0.5).mul(0.2))));
    const dark: N = mix(color('#17110F'), color('#7A4C28'), pow(fract(who.w.mul(53.7)), 3));
    const cloth: N = varying(attribute('shirt', 'vec3').mul(is(SHIRT).add(is(SLEEVE))).add(attribute('skin', 'vec3').mul(is(HEAD).add(is(HAND)))).add(color('#120C0A').mul(is(EYE))));
    const albedo: N = mix(cloth, varying(dark), hair.mul(varying(is(HEAD))));
    const n: N = normalize(varying(turn(attribute('normal', 'vec3'))));
    m.colorNode = house(local, n, albedo);
    show(g, m, where);
  });

  // The phones: one more point of light for each six people, all with the same slow wave.
  {
    const list = [...near, ...corner, ...middle, ...back].filter((s) => s.phone < 0.17);
    const g = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(1, 1);
    g.setAttribute('position', quad.attributes['position']); g.setAttribute('normal', quad.attributes['normal']); g.setAttribute('uv', quad.attributes['uv']); g.setIndex(quad.index);
    g.instanceCount = list.length;
    g.setAttribute('seat', new InstancedBufferAttribute(new Float32Array(list.flatMap((s) => [s.x, field(s.z), s.z, s.k])), 4));
    g.setAttribute('who', new InstancedBufferAttribute(new Float32Array(list.flatMap((s) => [s.phase, s.energy, s.phone, s.seed])), 4));
    const [seat, who]: N[] = [attribute('seat', 'vec4'), attribute('who', 'vec4')];
    const m = glowing();
    const hand: N = vec3(seat.x.add(wave(who, seat).mul(0.62)).add(0.2), seat.y.add(seat.w.mul(1.24)).add(hop(who)), seat.z.sub(0.1));
    const away: N = hand.add(vec3(set.from, 0, 0)).sub(cameraPosition).length();
    m.positionNode = Fn(() => {
      const size: N = away.mul(0.0085).add(0.16);
      return hand.add(facing((positionGeometry as N).x.mul(size), (positionGeometry as N).y.mul(size)));
    })();
    const r: N = uv().sub(0.5).length().mul(2);
    // The light looks at the stage. From behind, only a small screen is seen.
    const seen: N = varying(smoothstep(-0.3, 0.5, normalize(cameraPosition.sub(hand.add(vec3(set.from, 0, 0)))).z.negate()).mul(1.5).add(0.5));
    const twinkle: N = varying(sin(air.time.mul(1.3).add(who.x.mul(40))).mul(0.2).add(0.85));
    m.colorNode = vec4(mix(color('#FFF4DC'), color('#CFE6FF'), varying(step(0.6, who.w))).mul(exp(r.mul(r).mul(-16)).mul(2.6).add(exp(r.mul(-5)).mul(0.22)).mul(smoothstep(1, 0.7, r))).mul(seen).mul(twinkle).mul(it.phones), 1);
    show(g, m, far, 6);
  }

  // The ground of the field, and the city that sleeps behind it.
  {
    const g = new PlaneGeometry(1, 94, 1, 40).rotateX(-Math.PI / 2).translate(0, 0, 49.6);
    const p = g.attributes['position'];
    // On the left it begins after the stairs, so that it does not get under the set before this one.
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setXYZ(i, p.getX(i) > 0 ? 100 : 9 - Math.max(0, z - 12) * 1.7, field(z) - 0.03, z); }
    const m = new MeshBasicNodeMaterial();
    m.colorNode = house(local, vec3(0, 1, 0), color('#4A4650').mul((texture(air.noise, (positionWorld as N).xz.mul(0.31)) as N).y.mul(0.6).add(0.4)));
    show(g, m);
    const s = new MeshBasicNodeMaterial({ fog: false, side: DoubleSide, transparent: true, depthWrite: false });
    const at: N = uv();
    const bay: N = at.x.mul(74);
    const luck = (v: N): N => fract(sin(v.mul(127.1)).mul(43758.5453));
    const tall: N = luck(floor(bay)).mul(0.5).add(luck(floor(bay.div(3)).add(7)).mul(0.4)).add(0.08);
    const pane: N = vec2(fract(bay).mul(5), at.y.mul(26));
    const lit: N = step(0.8, luck(floor(pane.x).add(floor(pane.y).mul(17.3)).add(floor(bay).mul(5.1)))).mul(step(0.25, fract(pane.x))).mul(step(0.35, fract(pane.y)));
    s.colorNode = vec4(mix(color('#070C1A'), color('#FFCE86').mul(0.55), lit.mul(step(at.y, tall.sub(0.03)))), step(at.y, tall));
    show(new PlaneGeometry(190, 13).translate(C, field(94) + 6, 95), s, far, 1);
  }

  // The moving heads: a cone of light in the air, and the glare when one of them looks at us.
  {
    const long = 15;
    const cone = new CylinderGeometry(0.1, 1.05, long, fine ? 18 : 12, 1, true).translate(0, -long / 2, 0);
    const quad = new PlaneGeometry(1, 1);
    const rows = (g: InstancedBufferGeometry) => {
      g.instanceCount = HEADS.length;
      g.setAttribute('root', new InstancedBufferAttribute(new Float32Array(HEADS.flatMap((h) => [...h.at, h.phase])), 4));
      g.setAttribute('aim', new InstancedBufferAttribute(new Float32Array(HEADS.flatMap((h) => [h.pitch, h.roll, ...h.sway])), 4));
      g.setAttribute('cool', new InstancedBufferAttribute(new Float32Array(HEADS.map((h) => +h.cool)), 1));
      return g;
    };
    const copy = (from: BufferGeometry) => { const g = new InstancedBufferGeometry(); for (const [name, a] of Object.entries(from.attributes)) g.setAttribute(name, a); g.setIndex(from.index); return rows(g); };
    const [root, aim]: N[] = [attribute('root', 'vec4'), attribute('aim', 'vec4')];
    const pitch: N = aim.x.add(aim.z.mul(beat(64, root.w)));
    const roll: N = aim.y.add(aim.w.mul(beat(96, root.w.mul(1.7))));
    const swing = (v: N): N => {
      const [c, s, d, e]: N[] = [cos(pitch), sin(pitch), cos(roll), sin(roll)];
      const y: N = v.y.mul(c).add(v.z.mul(s));
      return vec3(v.x.mul(d).sub(y.mul(e)), v.x.mul(e).add(y.mul(d)), v.z.mul(c).sub(v.y.mul(s)));
    };
    const tone: N = varying(mix(warm, cool, attribute('cool', 'float')));
    // Each one breathes with the kick, but it never goes out: nothing on this stage blinks.
    const force: N = it.beams.mul(air.kick.mul(0.3).add(0.8));
    const m = glowing();
    m.positionNode = root.xyz.add(swing(positionGeometry));
    const n: N = normalize(varying(swing(attribute('normal', 'vec3'))));
    const slant: N = abs(dot(n, normalize(cameraPosition.sub(positionWorld))));
    const along: N = varying(positionGeometry.y.negate().div(long));
    const dust: N = (texture(air.noise, vec2(local.x.add(local.z.mul(0.7)).mul(0.07).add(air.time.mul(0.013)), local.y.mul(0.09).sub(air.time.mul(0.02)))) as N).y;
    const close: N = smoothstep(1.5, 11, positionWorld.sub(cameraPosition).length());
    // They get thin where the people stand and in front of the name, so that nobody loses their colours.
    const low: N = smoothstep(STAGE.high + 0.2, STAGE.high + 4.6, local.y).mul(0.82).add(0.18);
    const name: N = smoothstep(8, 5.2, abs(local.x.sub(C))).mul(smoothstep(8.9, 7.7, local.y)).mul(smoothstep(3.2, 4.6, local.y)).mul(0.72);
    const thin: N = mix(low.mul(float(1).sub(name)), float(1), smoothstep(3.2, 6, local.z));
    m.colorNode = vec4(tone.mul(pow(slant, 2.2)).mul(pow(float(1).sub(along), 1.7).mul(0.62).add(exp(along.mul(-22)).mul(0.9))).mul(dust.mul(1.1).add(0.3)).mul(force).mul(close).mul(thin), 1);
    show(copy(cone), m, extra, 5);

    const f = glowing();
    f.positionNode = Fn(() => root.xyz.add(facing((positionGeometry as N).x.mul(2.6), (positionGeometry as N).y.mul(2.6))))();
    const at: N = root.xyz.add(vec3(set.from, 0, 0));
    const straight: N = varying(saturate(dot(swing(vec3(0, -1, 0)), normalize(cameraPosition.sub(at)))));
    const q: N = uv().sub(0.5).mul(2);
    const r: N = q.length();
    f.colorNode = vec4(mix(tone, vec3(1), 0.35).mul(exp(r.mul(r).mul(-60)).mul(2.2).add(exp(r.mul(-7)).mul(0.5)).mul(smoothstep(1, 0.6, r))).mul(pow(straight, 5).mul(1.5).add(0.16)).mul(force), 1);
    show(copy(quad), f, extra, 6);
  }

  // Pools of light that walk on the stage, where the beams would fall.
  {
    const count = fine ? 9 : 6;
    const g = new InstancedBufferGeometry();
    const disc = new PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    g.setAttribute('position', disc.attributes['position']); g.setAttribute('normal', disc.attributes['normal']); g.setAttribute('uv', disc.attributes['uv']); g.setIndex(disc.index);
    g.instanceCount = count;
    g.setAttribute('row', new InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, (_, i) => [C + (i / (count - 1) - 0.5) * 18, -2.4 + ((i * 5) % 4) * 0.8, i * 1.3, 1.5 + (i % 3) * 0.35]).flat()), 4));
    const row: N = attribute('row', 'vec4');
    const m = glowing();
    m.positionNode = vec3(row.x.add(beat(64, row.z).mul(1.5)).add(positionGeometry.x.mul(row.w)), STAGE.high + 0.018, row.y.add(beat(96, row.z.mul(1.9)).mul(1.2)).add(positionGeometry.z.mul(row.w.mul(0.8))));
    const r: N = uv().sub(0.5).length().mul(2);
    const inside: N = smoothstep(2.62, 2.5, local.z).mul(smoothstep(STAGE.from + 0.1, STAGE.from + 0.3, local.x)).mul(smoothstep(33.8, 33.6, local.x));
    m.colorNode = vec4(varying(mix(warm, cool, step(0.5, fract(row.z.mul(0.385))))).mul(smoothstep(1, 0.45, r).mul(0.17)).mul(inside).mul(it.beams), 1);
    show(g, m, extra, 4);
  }

  // The screens. In the middle, the sun of the first scenes comes up, and the cable is a wave that follows the song.
  {
    const { wall, wing } = RIG;
    /** The points of a screen, that join when they are too small to be seen. */
    const points = (at: N, pitch: number): { cell: N; mask: N } => {
      const v: N = at.div(pitch);
      const d: N = fract(v).sub(0.5).length();
      return { cell: floor(v).add(0.5).mul(pitch), mask: mix(smoothstep(0.52, 0.3, d).mul(1.5), float(0.92), saturate(fwidth(v).length().mul(1.3))) };
    };
    const m = new MeshBasicNodeMaterial({ fog: false });
    const metres: N = uv().sub(0.5).mul(vec2(wall.w, wall.h));
    const { cell, mask } = points(metres, 0.062);
    const from: N = cell.sub(vec2(0, mix(float(-4.9), float(0.5), it.sun)));
    const d: N = from.length();
    const ray: N = smoothstep(0.1, 0.9, sin(atan(from.y, from.x).mul(14).add(air.time.mul(0.16))).mul(0.5).add(0.5));
    const night: N = mix(color('#070B1C'), color('#4A1A10'), smoothstep(2.4, -3.3, cell.y).mul(it.sun.mul(0.8).add(0.2)));
    const halo: N = color('#FF7A2A').mul(exp(d.sub(2.3).max(0).mul(-0.72)).mul(0.26)).add(color('#D9602A').mul(ray).mul(exp(d.mul(-0.32))).mul(0.2));
    const disc: N = mix(color('#C9341A'), color('#FF9A3A'), saturate(from.y.mul(0.22).add(0.5)));
    const line: N = beat(32, cell.x.mul(1.1)).mul(0.34).add(beat(8, cell.x.mul(2.7)).mul(0.16)).add(beat(12, cell.x.mul(-4.3)).mul(0.09)).mul(air.tune.mul(0.55).add(0.75)).mul(cos(cell.x.mul(Math.PI / wall.w)));
    const cable: N = exp(abs(cell.y.add(2.35).sub(line)).mul(-9));
    m.colorNode = night.add(halo.mul(it.sun.mul(0.75).add(0.25))).mul(float(1).sub(smoothstep(2.28, 2.2, d))).add(disc.mul(smoothstep(2.28, 2.2, d)).mul(0.82)).add(color('#FFD21A').mul(cable).mul(1.15)).mul(mask).mul(it.beams.mul(0.75).add(0.25));
    show(new PlaneGeometry(wall.w, wall.h).translate(wall.x, wall.y, wall.z + 0.06), m);

    // On the sides, the levels of the two brothers: orange for Gui, and green for Rafa.
    for (const s of [-1, 1]) {
      const w = new MeshBasicNodeMaterial({ fog: false });
      const own: N = uv().mul(vec2(wing.w, wing.h));
      const dots = points(own, 0.062);
      const [column, level]: N[] = [floor(own.x.div(wing.w / 6)), floor(own.y.div(0.32))];
      const loud: N = abs(beat(16, column.mul(1.9 + s * 0.3))).mul(0.42).add(abs(beat(12, column.mul(3.1))).mul(0.3)).add(air.tune.mul(0.12)).add(0.1).mul(wing.h / 0.32);
      const box: N = step(0.14, fract(own.x.div(wing.w / 6))).mul(step(0.22, fract(own.y.div(0.32))));
      const tone: N = s < 0 ? mix(color('#2E9E4F'), color('#C8F0A0'), level.div(20)) : mix(color('#FF5A1F'), color('#FFD98A'), level.div(20));
      w.colorNode = tone.mul(box).mul(mix(float(0.05), float(0.6), smoothstep(level.sub(0.5), level.add(0.5), loud))).add(color('#070B1C')).mul(dots.mask).mul(it.beams.mul(0.75).add(0.25));
      show(new PlaneGeometry(wing.w, wing.h).translate(C + s * wing.x, wing.y, wing.z + 0.06), w);
    }
  }

  // The end: fountains of sparks at the edge of the stage, and paper that rains over everybody.
  {
    const strip = (count: number, of: (r: () => number, i: number) => number[], w: number, h: number) => {
      const rnd = dice(count);
      const g = new InstancedBufferGeometry();
      const quad = new PlaneGeometry(w, h);
      for (const name of ['position', 'normal', 'uv']) g.setAttribute(name, quad.attributes[name]);
      g.setIndex(quad.index);
      g.instanceCount = count;
      g.setAttribute('row', new InstancedBufferAttribute(new Float32Array(Array.from({ length: count }, (_, i) => of(rnd, i)).flat()), 4));
      return g;
    };
    const jets = [-9.2, -7.4, -5.6, 5.6, 7.4, 9.2];
    const s = glowing();
    const row: N = attribute('row', 'vec4');
    const t: N = fract(row.y.add(air.time.mul(0.85)));
    const up: N = t.mul(row.w.mul(1.6).add(5.6)).sub(t.mul(t).mul(5.4));
    const place: N = vec3(row.x.add(row.z.mul(t).mul(1.25)), up.add(STAGE.high + 0.1), (sin(row.z.mul(91)) as N).mul(t).mul(0.7).add(2.25));
    s.positionNode = Fn(() => place.add(facing((positionGeometry as N).x.mul(it.finale), (positionGeometry as N).y.mul(it.finale))))();
    const r: N = uv().sub(0.5).mul(vec2(2, 2)).length();
    s.colorNode = vec4(varying(mix(color('#FFF3CF'), color('#FF9A3C'), t)).mul(smoothstep(1, 0.1, r)).mul(varying(float(1).sub(t))).mul(3), 1);
    show(strip(fine ? 420 : 200, (rnd, i) => [C + jets[i % jets.length], rnd(), (rnd() - 0.5) * 1.5, rnd()], 0.055, 0.15), s, extra, 6);

    const c = new MeshBasicNodeMaterial({ side: DoubleSide });
    const tones = ['#FF6A1F', '#2E9E4F', '#FFD21A', '#F3F5F2', '#6AC3FF'];
    const fall: N = fract(row.y.sub(air.time.mul(row.w.mul(0.035).add(0.05))));
    const spin: N = air.time.mul(row.w.mul(2).add(1.6)).add(row.y.mul(40));
    c.positionNode = Fn(() => {
      const p: N = positionGeometry.mul(it.finale);
      const flat: N = vec3(p.x, p.y.mul(cos(spin)), p.y.mul(sin(spin)));
      return vec3(row.x.add(sin(spin.mul(0.31)).mul(0.5)).add(flat.x), fall.mul(12).sub(0.4).add(flat.y), row.z.add(cos(spin.mul(0.27)).mul(0.4)).add(flat.z));
    })();
    const pick: N = varying(floor(fract(row.w.mul(37.7)).mul(tones.length)));
    const tone: N = tones.reduce((sum: N, hex, i) => sum.add(color(hex).mul(step(abs(pick.sub(i)), 0.5))), vec3(0));
    c.colorNode = tone.mul(varying(abs(sin(spin)).mul(0.6).add(0.28)));
    show(strip(fine ? 900 : 380, (rnd) => [C + (rnd() - 0.5) * 27, rnd(), rnd() * 21 - 5, rnd()], 0.09, 0.055), c);
  }

  // Seen from the stage, the way he came by is only dark.
  show(new PlaneGeometry(4.4, 9).rotateY(Math.PI / 2).translate(STAGE.from + 0.16, STAGE.high + 4.4, 0.3), new MeshBasicNodeMaterial({ color: '#05070D', side: DoubleSide }), far);
  {
    // And from the audience, black cloth closes the two sides of the stage.
    const m = new MeshBasicNodeMaterial({ side: DoubleSide, fog: false });
    const fold: N = sin(positionWorld.x.mul(5.2)).mul(0.5).add(0.5);
    const edge: N = exp(abs(local.x.sub(C)).sub(11.8).max(0).mul(-0.3));
    m.colorNode = (color('#05070E') as N).add(mix(warm, cool, 0.6).mul(edge).mul(fold.mul(0.6).add(0.4)).mul(0.035).mul(it.beams));
    for (const s of [-1, 1]) show(new PlaneGeometry(26, 12.4).translate(C + s * (13 + 11.8), 6.2, 2.45), m, far);
  }

  // Smoke, low on the stage and under the trusses.
  if (fine) {
    const g = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(1, 1);
    for (const name of ['position', 'normal', 'uv']) g.setAttribute(name, quad.attributes[name]);
    g.setIndex(quad.index);
    const rows = [[14, 2.2, -5.6, 7], [19, 2.1, -6.4, 8], [25, 2.1, -6.2, 8], [30, 2.3, -5.4, 7], [16.5, 8.6, -5, 10], [27.5, 8.8, -5, 10]];
    g.instanceCount = rows.length;
    g.setAttribute('row', new InstancedBufferAttribute(new Float32Array(rows.flat()), 4));
    const row: N = attribute('row', 'vec4');
    const m = glowing();
    m.positionNode = Fn(() => row.xyz.add(facing((positionGeometry as N).x.mul(row.w), (positionGeometry as N).y.mul(row.w.mul(0.42)))))();
    const q: N = uv();
    const puff: N = (texture(air.noise, q.mul(vec2(0.5, 0.26)).add(vec2((varying(row.x) as N).mul(0.13).add(air.time.mul(0.008)), air.time.mul(0.005)))) as N).y;
    const soft: N = smoothstep(0.5, 0.05, q.sub(0.5).length());
    m.colorNode = vec4((varying(mix(cool, warm, step(20, row.x))) as N).mul(smoothstep(0.35, 0.8, puff)).mul(soft).mul(0.16).mul(it.beams).mul(smoothstep(0.8, 4, positionWorld.sub(cameraPosition).length())), 1);
    show(g, m, extra, 5);
  }
  return it;
}
