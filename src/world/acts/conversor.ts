import { Vector3, BoxGeometry, BufferAttribute, BufferGeometry, Color, CylinderGeometry, InstancedBufferAttribute, InstancedMesh, Mesh, MeshBasicNodeMaterial, MeshStandardNodeMaterial, BackSide, CircleGeometry, DoubleSide, TorusGeometry } from 'three/webgpu';
import { Fn, abs, attribute, cameraPosition, color, dot, exp, float, floor, fract, max, min, mix, mod, normalLocal, normalWorld, normalize, positionGeometry, positionWorld, pow, saturate, sin, smoothstep, step, texture, uniform, varying, vec2, vec3, vec4 } from 'three/tsl';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BYE, INPUT, JOURNEY, ROAD as track, WAVES, grain, inCable, stepped, wave } from '../../app/domain/journey.ts';
import { type SceneInfo, type Shot, mixInfo } from '../look.ts';
import type { Air } from '../paint.ts';
import { sky } from '../sky.ts';
import { PART, type Row, mixRows, put, stand } from '../puppet.ts';
import type { Act, LiveSet, Moment, Rig } from '../world.ts';
import { burst, dive } from './dive.ts';
import { calm, clamp, ease, hide, lerp, mixShots, office, ramp, side, travel, window } from './common.ts';
import { settle } from './gigs.ts';

type N = any;
const { length } = JOURNEY.find((s) => s.id === 'conversor')!.track;

/** The hills behind move with the music, but the path never does. */
const depth = (z: number): number => Math.min(1, Math.max(0, (Math.abs(z) - 0.75) / 2.2));
/** The same wave seen in other places of the cable: taller at the back, always in tune with the path. */
export function hills(x: number, z: number): number {
  const k = depth(z);
  if (z > 0) return wave(x) * (1 - k * 0.6) - k * 0.9;
  return wave(x + z * 0.32) * (1 + k * 0.45) + k * (0.55 * Math.sin(x * 0.42 + z * 0.9) + -z * 0.21);
}

/** From the place of the goodbye a second cable leaves, a green one, up to a hill of its own. `u` goes from 0 to 1 along it. */
const TURNS = [[14.2, 0.46], [14.55, -1.0], [14.75, -2.5], [14.25, -3.9], [13.35, -5.15]] as const;
export const HILL = { x: 13.35, z: -5.15 } as const;
export function branch(u: number): { x: number; y: number; z: number } {
  const t = clamp(u) * (TURNS.length - 1);
  const i = Math.min(TURNS.length - 2, Math.floor(t));
  const f = t - i;
  const [a, b, c, d] = [TURNS[Math.max(0, i - 1)], TURNS[i], TURNS[i + 1], TURNS[Math.min(TURNS.length - 1, i + 2)]];
  const at = (k: 0 | 1): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3);
  const [x, z] = [at(0), at(1)];
  return { x, y: hills(x, z) + 0.05, z };
}
/** The post with the two names. */
export const POST = { x: 16.25, z: -1.25 } as const;
/** The three letters of the world that is only his: where each one stands, and when it comes up. */
export const LETTERS = [{ id: 'letra-g', x: 25.9, y: 1.85, z: -1.95, up: 24 }, { id: 'letra-u', x: 28.0, y: 2.0, z: -1.95, up: 25.4 }, { id: 'letra-i', x: 29.55, y: 2.15, z: -1.95, up: 26.8 }] as const;

const DIGITAL: Partial<SceneInfo> = {
  key: { from: [6, 9, 8], to: [0, 0.5, -1.5], color: '#D8EBFF', power: 1.15, reach: 8.5, soft: 3 },
  rim: { from: [0.7, 0.5, -0.9], color: '#6AC3FF', power: 2.4 },
  sky: { top: '#0C1C4A', horizon: '#2F63C8', ground: '#0A1230', power: 0.55, seen: 0.6 },
  fog: { color: '#1C3A86', from: 13, to: 40, high: '#0C1C4A' },
  exposure: 0.95, bloom: 0.34,
};

/** The end of the cable is already the morning of the city. */
const MORNING: Partial<SceneInfo> = {
  key: { from: [10, 10, 9.5], to: [0.6, 1, -1.6], color: '#FFE2BE', power: 1.5, reach: 9.5, soft: 3 },
  rim: { from: [-0.7, 0.6, -0.6], color: '#9CD0FF', power: 1.1 },
  sky: { top: '#5DA9EA', horizon: '#FCE6CC', ground: '#9DB2C8', power: 0.6, seen: 1.05 },
  fog: { color: '#F1E6DA', from: 13, to: 40, high: '#DCE8F2' },
  exposure: 0.88, bloom: 0.16, mood: { morning: 0.55 },
};
/** Where the loose blocks become streets, and the night of the cable becomes day. */
const DAY = [40, 49] as const;

/** The steps of the goodbye, in metres of the page after the place where they stop. */
const STEP = { meet: 1.1, hug: 1.9, loose: 4.0, clap: 4.7, leave: 5.3, arrive: 10.4 } as const;

export const conversor: Act = {
  length,

  light: (m, info) => { const x = inCable(m.x); return x < 39 ? mixInfo(info, DIGITAL, ramp(x, 20, 37)) : mixInfo({ ...info, ...DIGITAL }, MORNING, ramp(x, DAY[0], DAY[1])); },

  camera({ x: page, tall }) {
    const x = inCable(page);
    const s = page - BYE.x;
    const fast = ramp(x, 38, 46);
    const wide = window(x, 6, 19, 3);
    const close = window(x, 24, 32, 3);
    const y = lerp(calm(track, x, 2.6), track.at(x).y, 0.45);
    const shot = side(x, y * 0.94 - 0.12, tall, { fov: 33, wide: 9.8 + wide * 1.6 - close * 1.2 + fast * 0.8, near: 11 + wide - close * 1.2, ahead: 0.7 + fast * 0.9, up: 0.25 + wide * 0.35 + close * 0.55 });
    // While the wave is a wave, the camera leans with it.
    const leaned: Shot = { ...shot, at: [shot.at[0] - wide * 1.5 - fast * 1.6, shot.at[1] + 0.35 * wide, shot.at[2]], fov: shot.fov + fast * 6 };
    let own = dive(leaned, x, tall, (at) => track.at(Math.max(0, at)).y);
    // Near for the hug, and then far enough to see where each one goes.
    const here = wave(BYE.x);
    const hug: Shot = tall > 0.5
      ? { at: [BYE.x + 0.15, here + 1.6, 7.6], look: [BYE.x + 0.3, here + 1.4, -0.3], fov: 33, focus: [6.9, 3.2, 0.6] }
      : { at: [BYE.x - 1.2, here + 1.35, 5.4], look: [BYE.x - 0.55, here + 1.0, -0.3], fov: 33, focus: [5.8, 3, 0.7] };
    const apart: Shot = tall > 0.5
      ? { at: [BYE.x + 0.1, here + 2.5, 11.8], look: [BYE.x - 0.05, here + 2.5, -1.8], fov: 37, focus: [12.6, 7.5, 0.45] }
      : { at: [BYE.x + 0.2, here + 2.2, 8.8], look: [BYE.x - 0.45, here + 1.75, -1.8], fov: 35, focus: [10.6, 7, 0.45] };
    // On a phone it goes back at the three letters, so that they are read in one piece.
    if (tall > 0.5) own = mixShots(own, { at: [27.6, 3.1, 14.4], look: [27.6, 3.0, 0], fov: 37, focus: [15, 7, 0.45] }, window(x, 25.4, 30.4, 1.3));
    own = mixShots(own, hug, ramp(s, -0.9, 1.6) * (1 - ramp(s, 4.4, 6.2)));
    return mixShots(own, apart, ramp(s, 4.4, 6.6) * (1 - ramp(s, BYE.long + 0.4, BYE.long + 4.2)));
  },

  dress(set, air, fine) {
    const extra = landscape(set, air, fine);
    set.loose['walker'] = extra;
  },

  play(set, moment) {
    const page = moment.x;
    const x = inCable(page);
    // Inside the cable everything is counted in its own metres.
    const m: Moment = { ...moment, x };
    const [gui, rafa, teen] = ['gui', 'rafa', 'gui-aprendiz'].map((n) => set.rig(n));
    set.loose['walker'].value = x;
    set.loose['sun'].visible = x < 15.1;
    hide(gui, rafa, teen);
    // He grows in steps, like everything else in here: three measures of the same person.
    const pop = (at: number) => Math.exp(-Math.max(0, x - at) * 5) * (x >= at ? 1 : 0);
    if (page < 0 || page >= length) return {};
    goodbye(set, m, page - BYE.x, gui, rafa);
    if (x >= 31.2) {
      gui.visible = false;
      travel(teen, track, x, m, { ...office(m), size: 1 + 0.08 * pop(31.2), energy: 1.05 });
    } else if (x >= 24) {
      const size = 1.065 + (x >= 27.2 ? 0.065 : 0);
      gui.root.scale.setScalar(size * (1 + 0.07 * (pop(24) + pop(27.2))));
    }
    // His own world comes up in front of him, one letter after the other.
    for (const [i, { id, x: at, y: high, z, up }] of LETTERS.entries()) {
      const it = set.rig(id);
      const t = clamp((x - up) / 1.5);
      it.visible = t > 0 && x < 40;
      if (!it.visible) continue;
      it.reset();
      const spring = 1 - Math.exp(-5.2 * t) * Math.cos(t * 9.5);
      it.root.position.set(at, lerp(-3.6, high, spring) + Math.abs(Math.sin(moment.pulse.tick * Math.PI * 0.25 + i)) * 0.03, z);
      it.root.rotation.set(0, (1 - spring) * -0.7, Math.sin(moment.pulse.time * 0.9 + i * 1.7) * 0.012);
    }

    const spark = pop(24) + pop(27.2) + pop(31.2);
    return { exposure: 1 + spark * 0.35 + burst(x) * 0.7, contrast: lerp(lerp(1.15, 1.35, ramp(x, 20, 36)), 1, ramp(x, DAY[0], DAY[1])), colour: lerp(1.08, 1, ramp(x, DAY[0], DAY[1])) };
  },
};

/** An arm that goes around somebody, or up in the air to say goodbye. */
function arm(r: Row, i: 0 | 1, to: readonly [number, number, number], bend: readonly [number, number, number], k: number): void {
  const p = PART.ARM0 * 3 + i * 6;
  to.forEach((v, c) => (r[p + c] += (v - r[p + c]) * k));
  bend.forEach((v, c) => (r[p + 3 + c] += (v - r[p + 3 + c]) * k));
}
/** The two of them surf until the fork. There they hug, clap hands, and each one takes his own way. */
function goodbye(set: LiveSet, m: Moment, s: number, gui: Rig, rafa: Rig): void {
  const { time, tick } = m.pulse;
  const { x } = m;
  const hug = ramp(s, STEP.hug - 0.7, STEP.hug) * (1 - ramp(s, STEP.loose - 0.5, STEP.loose));
  const clap = ramp(s, STEP.loose, STEP.clap) * (1 - ramp(s, STEP.clap + 0.15, STEP.leave));
  const wave_ = ramp(s, STEP.leave + 0.2, STEP.leave + 0.8) * (1 - ramp(s, BYE.long - 0.3, BYE.long + 1.1));
  /** From surfing to standing, and back to surfing. */
  const still = ramp(s, -0.7, 0.5) * (1 - ramp(s, BYE.long + 0.2, BYE.long + 1.1));
  const arms = (r: Row, rig: Rig, mine: 1 | -1): Row => {
    const b = rig.person.build;
    const own = still ? mixRows(r, stand(b, Math.sin(time * 2.1 + mine)), still) : r;
    const chest = b.leg + b.torso * 0.72;
    if (hug) {
      // One arm goes over the shoulder, and the other one around the back.
      arm(own, mine > 0 ? 0 : 1, [mine * 0.15, chest + 0.1, 0.4], [mine, 0.3, -0.2], hug);
      arm(own, mine > 0 ? 1 : 0, [-mine * 0.2, chest - 0.13, 0.36], [-mine, -0.5, -0.2], hug);
      own[PART.SPINE * 3] += 0.1 * hug;
      own[PART.SPINE * 3 + 2] += mine * (0.05 + Math.sin(time * 1.5) * 0.02) * hug;
      own[PART.NECK * 3] += 0.1 * hug;
      own[PART.NECK * 3 + 2] -= mine * 0.16 * hug;
    }
    if (clap) arm(own, 1, [-0.05, chest + 0.42, 0.34], [-1, -0.6, -0.3], clap);
    return own;
  };
  // Where they stand while they hug: chest to chest, each head on its own side.
  const near = ramp(s, STEP.meet - 0.9, STEP.meet + 0.3);
  const back = ramp(s, STEP.loose - 0.4, STEP.loose + 0.3);
  if (x < 31.2) {
    const facing = ramp(s, 0.1, STEP.hug - 0.5) * (1 - ramp(s, BYE.long - 0.2, BYE.long + 0.9));
    const away = ramp(s, STEP.leave - 0.2, STEP.leave + 0.8);
    travel(gui, track, x, m, { then: (r, rig) => { const own = arms(r, rig, 1); if (wave_) arm(own, 0, [0.24 + Math.sin(time * 6.5) * 0.09, rig.person.build.leg + 0.86, 0.04], [1, -0.4, -0.5], wave_); return own; } });
    gui.root.position.x += lerp(0, lerp(0.05, 0.24, back), near) * (s < BYE.long ? 1 : 1 - ramp(s, BYE.long, BYE.long + 1.4));
    gui.root.position.z += lerp(0, lerp(0.13, 0, back), near) * (s < BYE.long ? 1 : 1 - ramp(s, BYE.long, BYE.long + 1.4));
    // He turns to his brother, follows him with his eyes, and at the end looks ahead again.
    if (facing) gui.root.rotation.y = lerp(gui.root.rotation.y, lerp(-Math.PI / 2 + 0.12, -2.55, away), facing);
    if (away * facing) gui.get('neck').rotation.y += 0.55 * away * facing;
  }
  if (s > 19) return;
  const from = Math.min(x - 0.9, BYE.x - 0.9);
  const p = ramp(s, STEP.leave, STEP.arrive);
  const u = p && 0.15 + p * 0.85;
  const top = ramp(s, STEP.arrive - 1.1, STEP.arrive);
  const z0 = lerp(lerp(-0.72, -1.7, ramp(from, INPUT.end, INPUT.end + 3.4)), -0.62, ramp(x, 11.4, 14.6));
  const joins = ramp(s, -0.4, STEP.meet);
  travel(rafa, track, from, m, { z: z0, lift: hills(from, z0) - track.at(from).y, shift: 0.4, then: (r, rig) => arms(r, rig, -1) });
  const { root } = rafa;
  root.position.x = lerp(from, BYE.x + lerp(-0.39, -0.62, back), joins);
  root.position.z = lerp(z0, lerp(-0.12, -0.2, back), joins);
  root.position.y = lerp(root.position.y, wave(BYE.x), joins);
  root.rotation.y = lerp(root.rotation.y, Math.PI / 2 - 0.12, joins);
  if (u > 0) {
    // Up his own cable, with his back to us, and at the top he turns around and plays.
    const [here, next] = [branch(u), branch(u + 0.03)];
    const k = ramp(p, 0, 0.1);
    root.position.set(lerp(root.position.x, here.x, k), lerp(root.position.y, here.y + 0.05, k), lerp(root.position.z, here.z, k));
    const way = Math.atan2(next.x - here.x, next.z - here.z);
    root.rotation.y = lerp(lerp(root.rotation.y, way < 0 ? way + Math.PI * 2 : way, k), Math.PI * 2 + 0.36, top);
    root.position.y += Math.sin(top * Math.PI) * 0.25;
    root.rotation.x = 0;
  }
  if (top) {
    settle(rafa, ramp(top, 0.35, 1));
    rafa.get('neck').rotation.z += Math.sin(tick * Math.PI * 0.25) * 0.06 * top;
    rafa.get('foreRight').rotation.x += Math.sin(tick * Math.PI * 0.5) * 0.09 * top;
  }
  const front = top > 0.5;
  rafa.get('behind').scale.setScalar(front ? 1e-4 : 1);
  rafa.get('ahead').scale.setScalar(front ? 1 : 1e-4);
  // A ring of green light waits for him on top of his hill.
  const stage = set.rig('palco-rafa');
  const lit = ramp(s, STEP.leave, STEP.arrive - 0.6);
  stage.visible = lit > 0;
  stage.reset();
  stage.root.position.set(HILL.x, hills(HILL.x, HILL.z) + 0.06, HILL.z);
  stage.root.scale.set(lit, lit * (1 + m.pulse.kick * 0.04), lit);
}

function landscape(set: LiveSet, air: Air, fine: boolean): N {
  const walker = uniform(0);
  const { extra } = set;
  const L = track.length;
  /** 0 in the warm half, 1 in the cold one. */
  const cold = (x: N): N => smoothstep(20, 37, x);
  const local: N = positionWorld.x.sub(set.from);
  const day: N = smoothstep(DAY[0], DAY[1], local);
  const warm: N = mix(mix(color('#8E1F24'), color('#F2701F'), smoothstep(-1.6, 1.4, positionWorld.y)), color('#FFC04A'), smoothstep(1.1, 3.4, positionWorld.y));
  const cool: N = mix(mix(color('#13296B'), color('#3B6FE0'), smoothstep(-1.2, 1.9, positionWorld.y)), color('#9FDCFF'), smoothstep(1.7, 4.4, positionWorld.y));
  const ground: N = mix(warm, cool, cold(local));
  const step8: N = air.tick.div(2);
  // Light that runs through the copper, from the past to the future.
  const wire: N = fract(local.mul(0.052).sub(step8.mul(0.125)));
  const current: N = exp(wire.mul(-9)).mul(smoothstep(0, 0.06, wire)).mul(1.4).mul(air.kick.mul(0.6).add(0.55));
  const under: N = exp(abs(local.sub(walker)).mul(-1.15)).mul(smoothstep(1.5, 0, abs(positionWorld.z)));

  // The waves: one smooth skin, with grooves like a record. Inside the first metres of the cable it is only a road.
  {
    const parts = [[INPUT.end - 1.5, WAVES.wave + 0.2, -11, 3.6, fine ? 210 : 140, fine ? 84 : 56], [-0.35, INPUT.end + 1.2, -1.5, 1.5, fine ? 60 : 40, 26]] as const;
    /** The land comes up from the dark around the end of the pipe. */
    const land = (x: number, z: number): number => hills(x, z) - 7.5 * (1 - ramp(x, INPUT.end - 1.5, INPUT.end + 2.6)) ** 1.6;
    const [ps, ns, index]: number[][] = [[], [], []];
    parts.forEach(([x0, x1, z0, z1, nx, nz], part) => {
      const rise = part ? (x: number, z: number) => hills(x, z * 0.5) - 0.012 : land;
      const first = ps.length / 3;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
        const [x, z] = [x0 + ((x1 - x0) * i) / nx, z0 + ((z1 - z0) * j) / nz];
        ps.push(x, rise(x, z), z);
        const h = 0.04;
        const [a, b] = [rise(x - h, z) - rise(x + h, z), rise(x, z - h) - rise(x, z + h)];
        const len = Math.hypot(a, 2 * h, b);
        ns.push(a / len, (2 * h) / len, b / len);
        if (i < nx && j < nz) { const q = first + j * (nx + 1) + i; index.push(q, q + nx + 1, q + 1, q + 1, q + nx + 1, q + nx + 2); }
      }
    });
    const [p, n] = [new Float32Array(ps), new Float32Array(ns)];
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(p, 3));
    g.setAttribute('normal', new BufferAttribute(n, 3));
    g.setIndex(index);
    const it = new MeshStandardNodeMaterial();
    const far: N = smoothstep(0.75, 2.95, abs(positionGeometry.z));
    it.positionNode = positionGeometry.add(vec3(0, (sin(positionGeometry.x.mul(1.7).add(air.time.mul(1.3)).add(positionGeometry.z)).mul(0.1).mul(air.tune.mul(0.9).add(0.35)).mul(far)) as N, 0));
    const groove: N = smoothstep(0.86, 0.98, sin(positionWorld.z.mul(17)).mul(0.5).add(0.5));
    it.colorNode = ground.mul(float(1).sub(groove.mul(0.3)));
    it.roughnessNode = float(0.42);
    const glint: N = pow(saturate(float(1).sub(dot(normalWorld, normalize(cameraPosition.sub(positionWorld))))), 3);
    it.emissiveNode = ground.mul(current.mul(0.8).add(0.12)).add(color('#FFD21A').mul(under.mul(0.5))).add(ground.mul(glint).mul(0.7)).add(color('#FFE0A0').mul(groove).mul(current).mul(0.5));
    const mesh = new Mesh(g, it);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    extra.add(mesh);
  }

  // The steps: the same skin, now in columns, coarser and coarser, until the columns let go.
  {
    const cells: number[][] = [];
    let x = 19.2;
    while (x < 47) {
      const g = grain(x + 0.01);
      for (let z = -11; z < 3.4; z += g) {
        const [cx, cz] = [x + g / 2, z + g / 2];
        const rise = g * 0.5;
        const own = Math.abs(cz) < 0.8;
        const h = own ? (cx < 41 ? stepped(cx) : track.at(cx).y) : Math.round(hills(cx, cz) / rise) * rise;
        const seed = Math.abs(Math.sin(cx * 91.7 + cz * 47.3) * 43758.5453) % 1;
        // From here on some of them are missing: they are already on their way.
        const gone = ramp(cx, 33, 42);
        if (!own && seed < gone) continue;
        if (own && cx > 41) continue;
        cells.push([cx, h, cz, g, seed]);
      }
      x += g;
    }
    const box = new RoundedBoxGeometry(1, 1, 1, 2, 0.06);
    const mesh = new InstancedMesh(box, undefined as any, cells.length);
    box.setAttribute('cell', new InstancedBufferAttribute(new Float32Array(cells.flatMap((c) => c.slice(0, 4))), 4));
    box.setAttribute('seed', new InstancedBufferAttribute(new Float32Array(cells.map((c) => c[4])), 1));
    const it = new MeshStandardNodeMaterial();
    const cell: N = attribute('cell', 'vec4');
    const seed: N = attribute('seed', 'float');
    const free: N = smoothstep(33, 44, cell.x.add(seed.mul(3)));
    const back: N = smoothstep(0.8, 2.4, abs(cell.z));
    // Columns are long below the ground. Blocks are not.
    const tall: N = mix(float(5), cell.w.mul(0.9), smoothstep(31, 35, cell.x));
    const float_: N = free.mul(back).mul(sin(air.time.mul(1.1).add(seed.mul(20))).mul(0.5).add(seed.mul(2.6)));
    const beat: N = back.mul(air.kick).mul(step(0.55, seed)).mul(cell.w).mul(0.5);
    it.positionNode = Fn(() => {
      const wide: N = cell.w.mul(mix(float(1.0), float(0.9), smoothstep(22, 33, cell.x)));
      const p: N = positionGeometry;
      return vec3(cell.x.add(p.x.mul(wide)), cell.y.sub(tall.mul(0.5)).add(p.y.mul(tall)).add(float_).add(beat), cell.z.add(p.z.mul(wide)));
    })();
    const topSide: N = varying(smoothstep(0.42, 0.5, positionGeometry.y));
    const s: N = varying(seed);
    const lit: N = step(0.9, fract(s.mul(7.3).add(floor(step8).mul(0.137))));
    it.colorNode = ground.mul(mix(float(0.8), float(1.12), s));
    it.roughnessNode = float(0.38);
    it.emissiveNode = ground.mul(current.mul(0.55).add(0.1)).add(mix(color('#FFC45E'), color('#9FE4FF'), cold(local)).mul(topSide).mul(lit).mul(1.5)).add(color('#FFD21A').mul(under.mul(topSide).mul(1.1)));
    mesh.material = it as any;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    for (let i = 0; i < cells.length; i++) mesh.setMatrixAt(i, IDENTITY);
    extra.add(mesh);
  }

  // The skyline: the last blocks fall into line, and go up one after another while he walks by.
  {
    const rows: number[][] = [];
    [-3.4, -5.6, -8.2, -11.4].forEach((z, r) => {
      for (let i = 0, x = 36 + r * 0.7; x < L - 0.6; i++, x += 2.1 + r * 0.35) rows.push([x, z, 1.35 + r * 0.25, 1.4 + r * 1.25 + (x - 36) * 0.16 + [0, 0.9, 0.3, 1.3][(i + r) % 4]]);
    });
    const box = new RoundedBoxGeometry(1, 1, 1, 1, 0.012);
    box.setAttribute('tower', new InstancedBufferAttribute(new Float32Array(rows.flat()), 4));
    const it = new MeshStandardNodeMaterial();
    const tower: N = attribute('tower', 'vec4');
    const base = -3.2;
    const grown: N = smoothstep(tower.x.sub(9.5), tower.x.sub(3), walker.add(tower.y.mul(0.12)));
    const p: N = positionGeometry;
    it.positionNode = vec3(tower.x.add(p.x.mul(tower.z)), float(base).add(p.y.add(0.5).mul(tower.w.sub(base)).mul(grown.mul(0.94).add(0.06))), tower.y.add(p.z.mul(tower.z)));
    // Three bays of glass between white fins, with a floor each 80 centimetres.
    const bay: N = varying(p.x.add(0.5).mul(3));
    const front: N = varying(smoothstep(0.4, 0.5, p.z));
    const high: N = varying(positionGeometry.y);
    const level: N = positionWorld.y.sub(base).div(0.8);
    const id: N = varying(tower.x.mul(3.7).add(tower.y));
    const glass: N = step(0.07, fract(bay)).mul(step(fract(bay), 0.93)).mul(step(0.07, fract(level))).mul(front).mul(step(high, 0.485));
    const lit: N = step(0.86, fract(sin(floor(bay).mul(12.9).add(floor(level).mul(78.2)).add(id)).mul(43758.5))).mul(glass);
    it.colorNode = mix(mix(color('#2E5BD0'), color('#EEF1F3'), day), mix(color('#13296B'), color('#5F8DBD'), day), glass);
    it.roughnessNode = mix(float(0.5), float(0.16), glass);
    it.emissiveNode = mix(color('#9FE4FF'), color('#FFE3B0'), day).mul(lit).mul(mix(float(1.7), float(0.55), day)).add((it.colorNode as N).mul(color('#A9C6E8')).mul(day).mul(0.5));
    const mesh = new InstancedMesh(box, it as any, rows.length);
    for (let i = 0; i < rows.length; i++) mesh.setMatrixAt(i, IDENTITY);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    extra.add(mesh);
  }

  // The packets: they leave the blocks behind and run ahead, on the beat.
  {
    const count = fine ? 200 : 120;
    const rows = new Float32Array(count * 4);
    const tones = new Float32Array(count * 3);
    const palette = ['#FFFFFF', '#9FE4FF', '#6AC3FF', '#FFD21A', '#FFFFFF', '#4D6FD9'].map((c) => new Color(c));
    for (let i = 0; i < count; i++) {
      const r = (k: number) => Math.abs(Math.sin((i + 1) * k) * 43758.5453) % 1;
      const lane = Math.floor(r(12.7) * 9);
      const z = [-1.7, -2.6, -3.6, -4.9, -6.4, -8.2, 1.5, 2.4, -10][lane];
      rows.set([r(3.1), r(7.7) * (z > 0 ? 0.6 : 3.6) + (z > 0 ? -1.1 : -0.4), z + r(5.9) * 0.4, 0.5 + r(9.1)], i * 4);
      palette[Math.floor(r(17.3) * palette.length)].toArray(tones, i * 3);
    }
    const box = new RoundedBoxGeometry(1, 1, 1, 2, 0.16);
    box.setAttribute('row', new InstancedBufferAttribute(rows, 4));
    box.setAttribute('tone', new InstancedBufferAttribute(tones, 3));
    const it = new MeshStandardNodeMaterial();
    const row: N = attribute('row', 'vec4');
    const from = 30;
    const to = 48;
    const run: N = fract(row.x.add(step8.mul(0.018).mul(row.w)));
    const cx: N = float(from).add(run.mul(to - from));
    const grown: N = smoothstep(32, 41, cx).mul(smoothstep(to, to - 5, cx));
    const p: N = positionGeometry;
    it.positionNode = vec3(cx.add(p.x.mul(grown).mul(mix(float(0.3), float(0.95), smoothstep(36, 46, cx)))), row.y.add(cx.sub(from).mul(0.02)).add(p.y.mul(0.17).mul(grown)), row.z.add(p.z.mul(0.17).mul(grown)));
    const tone: N = varying(attribute('tone', 'vec3'));
    it.colorNode = tone;
    it.roughnessNode = float(0.3);
    it.emissiveNode = tone.mul(air.tune.mul(1.4).add(1.3));
    const mesh = new InstancedMesh(box, it as any, count);
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, IDENTITY);
    mesh.frustumCulled = false;
    extra.add(mesh);
  }

  // The cable on the ground: rubber on the waves, light at the end.
  {
    const points: number[] = [];
    // Along the wave it is a curve. Along the steps it only knows two directions, like everything else there.
    const way: [number, number][] = [];
    for (let x = -0.4; x < 19.2; x += 0.07) way.push([x, wave(x)]);
    let edge = 19.2;
    let last = way.at(-1)![1];
    while (edge < 41) {
      const g = grain(edge + 0.01);
      const h = stepped(edge + g / 2);
      const slip = h > last ? -0.055 : 0.055;
      if (h !== last) way.push([edge + slip, last], [edge + slip, h]);
      last = h;
      edge += g;
    }
    for (let x = 41; x <= L; x += 0.5) way.push([x, track.at(Math.min(x, L - 0.001)).y]);
    const n = way.length - 1;
    const sides = 8;
    const index: number[] = [];
    const normals: number[] = [];
    for (let i = 0; i <= n; i++) {
      const [x, y] = way[i];
      const z = 0.5 + Math.sin(x * 1.1) * 0.13 * (1 - ramp(x, 18, 30));
      const r = 0.05;
      const [p0, p1] = [way[Math.max(0, i - 1)], way[Math.min(n, i + 1)]];
      const tilt = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2;
        const [u, w] = [Math.sin(a), Math.cos(a)];
        points.push(x - Math.sin(tilt) * u * r, y + r + Math.cos(tilt) * u * r, z + w * r);
        normals.push(-Math.sin(tilt) * u, Math.cos(tilt) * u, w);
        if (i < n) { const [q, t] = [i * sides + s, i * sides + ((s + 1) % sides)]; index.push(q, q + sides, t, t, q + sides, t + sides); }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
    g.setIndex(index);
    const it = new MeshStandardNodeMaterial();
    it.colorNode = color('#FFD21A');
    it.roughnessNode = float(0.35);
    it.emissiveNode = color('#FFD21A').mul(cold(local).mul(1.6).mul(float(1).sub(day)).add(0.12).add(current.mul(1.5).mul(float(1).sub(day))));
    const mesh = new Mesh(g, it);
    mesh.castShadow = true;
    extra.add(mesh);
  }

  // The other cable: a green one, that lights up behind who goes along it.
  {
    const [points, normals, along, index]: number[][] = [[], [], [], []];
    const [n, sides, r] = [90, 8, 0.05];
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const [a, b] = [branch(Math.max(0, u - 0.01)), branch(Math.min(1, u + 0.01))];
      const here = branch(u);
      const way = new Vector3(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
      const across = new Vector3(0, 1, 0).cross(way).normalize();
      const up = way.clone().cross(across);
      for (let k = 0; k < sides; k++) {
        const t = (k / sides) * Math.PI * 2;
        const q = across.clone().multiplyScalar(Math.cos(t)).addScaledVector(up, Math.sin(t));
        points.push(here.x + q.x * r, here.y + r + q.y * r, here.z + q.z * r);
        normals.push(q.x, q.y, q.z);
        along.push(u);
        if (i < n) { const [c, d] = [i * sides + k, i * sides + ((k + 1) % sides)]; index.push(c, c + sides, d, d, c + sides, d + sides); }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
    g.setAttribute('along', new BufferAttribute(new Float32Array(along), 1));
    g.setIndex(index);
    const it = new MeshStandardNodeMaterial();
    const u: N = varying(attribute('along', 'float'));
    const run: N = fract(u.mul(2.2).sub(step8.mul(0.125)));
    it.colorNode = color('#2E9E4F');
    it.roughnessNode = float(0.35);
    it.emissiveNode = color('#3BE06E').mul(exp(run.mul(-7)).mul(1.3).add(0.32));
    const mesh = new Mesh(g, it);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    extra.add(mesh);
  }

  // The rail of light on which he runs at the end.
  {
    const slab = new Mesh(new RoundedBoxGeometry(L - 41 + 0.6, 0.12, 1.5, 2, 0.05), new MeshStandardNodeMaterial());
    const it = slab.material as unknown as MeshStandardNodeMaterial;
    it.colorNode = mix(color('#2E5BD0'), color('#EEF1F3'), day);
    it.emissiveNode = color('#6AC3FF').mul(step(0.92, fract(positionWorld.x.mul(1.25))).mul(0.9).add(under.mul(0.9)).add(0.06)).mul(float(1).sub(day)).add(color('#B9CBE0').mul(day).mul(0.42));
    const p = slab.geometry.attributes['position'] as BufferAttribute;
    const mid = 41 + (L - 41) / 2;
    const g = new BoxGeometry(L - 41 + 0.4, 0.14, 1.5, 24, 1, 1);
    const q = g.attributes['position'];
    for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) + mid, q.getY(i) - 0.07 + track.at(Math.min(L, Math.max(41.01, q.getX(i) + mid))).y, q.getZ(i));
    slab.geometry = g as any;
    void p;
    slab.receiveShadow = true;
    extra.add(slab);
  }

  // The pipe behind the socket: rubber outside, copper inside, and in it the light of every television they were on.
  {
    const { y, r, end } = INPUT;
    const long = end + 0.35;
    const lying = (g: BufferGeometry, x: number): BufferGeometry => { g.rotateZ(Math.PI / 2); g.translate(x, y, 0); return g; };
    const inner = new MeshBasicNodeMaterial({ side: BackSide, fog: false });
    const angle: N = positionWorld.y.sub(y).atan(positionWorld.z.negate()).div(Math.PI * 2).add(0.5);
    const lane: N = floor(angle.mul(46));
    const seed: N = fract(sin(lane.mul(91.7)).mul(43758.5));
    const ray: N = pow(sin(fract(angle.mul(46)).mul(Math.PI)), 5);
    const run: N = fract(local.mul(seed.mul(0.1).add(0.1)).sub(air.time.mul(seed.mul(0.35).add(0.3))).add(seed.mul(7)));
    const tail: N = exp(run.oneMinus().mul(-5.5)).mul(smoothstep(1, 0.97, run));
    const pick: N = floor(fract(seed.mul(17.3)).mul(6));
    const tones = ['#6AC3FF', '#FFD98A', '#FF7FB0', '#7FE09A', '#FFB070', '#B79CFF'].map((c) => color(c));
    const hue: N = tones.reduce((out: N, tone, i) => mix(out, tone, step(i - 0.5, pick)), tones[0]);
    const weave: N = pow(sin(fract(local.mul(1.5).add(angle.mul(22))).mul(Math.PI)), 1.4).mul(pow(sin(fract(local.mul(1.5).sub(angle.mul(22))).mul(Math.PI)), 0.8));
    // Near the mouth it is dark, and at the end the light of the waves comes in.
    const out: N = smoothstep(1.5, end, local);
    inner.colorNode = vec4(mix(color('#2A0C10'), color('#C4541C'), weave).mul(out.mul(0.75).add(0.16)).add(mix(hue, color('#FFB24A'), out.mul(0.75)).mul(tail).mul(ray).mul(1.7)).add(color('#FFD21A').mul(exp(abs(local.sub(walker)).mul(-1.4))).mul(weave).mul(0.3)), 1);
    extra.add(new Mesh(lying(new CylinderGeometry(r, r, long, fine ? 72 : 44, 1, true), end / 2 - 0.175), inner as any));
    const rubber = new MeshStandardNodeMaterial();
    rubber.colorNode = color('#FFD21A'); rubber.roughnessNode = float(0.4); rubber.emissiveNode = color('#FFB21A').mul(0.1);
    const skin = new Mesh(lying(new CylinderGeometry(r + 0.3, r + 0.3, end - 0.35, fine ? 72 : 44, 1, true), (end + 0.35) / 2), rubber as any);
    skin.castShadow = true;
    const lip = new Mesh(new TorusGeometry(r + 0.15, 0.17, 12, fine ? 72 : 44).rotateY(Math.PI / 2).translate(end, y, 0) as any, rubber as any);
    extra.add(skin, lip);
    // Rings of copper, that light up one by one when somebody goes through.
    const ring = new TorusGeometry(r - 0.05, 0.065, 10, fine ? 72 : 44).rotateY(Math.PI / 2);
    const rows = Array.from({ length: 8 }, (_, i) => 0.35 + i * 0.84);
    ring.setAttribute('spot', new InstancedBufferAttribute(new Float32Array(rows), 1));
    const copper = new MeshStandardNodeMaterial();
    const spot: N = attribute('spot', 'float');
    copper.positionNode = positionGeometry.add(vec3(spot, y, 0));
    const near: N = varying(exp(abs(spot.sub(walker).sub(0.6)).mul(-1.5)));
    const chase: N = varying(step(0.74, fract(spot.mul(0.3).sub(step8.mul(0.25)))));
    copper.colorNode = color('#D98A45'); copper.roughnessNode = float(0.35);
    copper.emissiveNode = mix(color('#FF7A2A'), color('#FFE2A0'), near).mul(near.mul(2.6).add(chase.mul(0.9)).add(0.1));
    const rings = new InstancedMesh(ring as any, copper as any, rows.length);
    for (let i = 0; i < rows.length; i++) rings.setMatrixAt(i, IDENTITY);
    rings.frustumCulled = false;
    extra.add(rings);
  }

  // The light at the end, while the camera looks along the cable: from there everything becomes digital.
  {
    const it = new MeshBasicNodeMaterial({ fog: false, transparent: true, side: DoubleSide });
    const p: N = vec2(positionWorld.z, positionWorld.y.sub(3.4));
    const d: N = p.length();
    const turn: N = p.y.atan(p.x);
    const rays: N = pow(sin(turn.mul(9).add(air.time.mul(0.12))).mul(0.5).add(0.5), 2).mul(0.35).add(pow(sin(turn.mul(23).sub(air.time.mul(0.2))).mul(0.5).add(0.5), 3).mul(0.25));
    const glow: N = exp(d.mul(-0.2)).mul(rays.mul(smoothstep(1.5, 7, d)).add(1));
    const tone: N = mix(mix(color('#14307E'), color('#FF6A2A'), smoothstep(0.05, 0.3, glow)), color('#FFF1C8'), smoothstep(0.34, 0.8, glow));
    it.colorNode = vec4(tone.mul(glow.mul(1.5).add(0.35)), smoothstep(16, 12.5, walker));
    const mesh = new Mesh(new CircleGeometry(13.4, 64).rotateY(-Math.PI / 2).translate(40.5, 1.5, 0) as any, it as any);
    mesh.frustumCulled = false;
    extra.add(mesh);
    set.loose['sun'] = mesh;
  }

  // The wall of the cable: a braid of copper, that becomes a bundle of glass.
  {
    const g = new CylinderGeometry(13.5, 13.5, L - 0.2, fine ? 64 : 40, 1, true);
    g.rotateZ(Math.PI / 2);
    g.translate((L + 0.6) / 2, 1.5, 0);
    const it = new MeshBasicNodeMaterial({ side: BackSide, fog: false });
    const angle: N = positionWorld.y.sub(1.5).atan(positionWorld.z.negate()).mul(13.5);
    const strand = (d: number): N => { const v: N = fract(local.mul(0.55).add(angle.mul(0.5 * d))); return sin(v.mul(Math.PI)); };
    const over: N = step(0.5, fract(floor(local.mul(0.55).add(angle.mul(0.5))).add(floor(local.mul(0.55).sub(angle.mul(0.5)))).mul(0.5)));
    const braid: N = mix(strand(1), strand(-1), over);
    const copper: N = mix(color('#3A0C12'), color('#C2541F'), pow(braid, 1.6)).mul(0.3).add(color('#FF9A3C').mul(pow(braid, 6)).mul(current).mul(0.9));
    const fibre: N = pow(sin(fract(angle.mul(0.42)).mul(Math.PI)), 8);
    const glass: N = color('#0B1A48').mul(0.55).add(color('#6AC3FF').mul(fibre).mul(exp(fract(local.mul(0.03).sub(step8.mul(0.11)).add(floor(angle.mul(0.42)).mul(0.371))).mul(-8)).mul(1.5).add(0.09)));
    const dust: N = (texture(air.noise, vec2(local.mul(0.02), angle.mul(0.05))) as N).y;
    it.colorNode = vec4(mix(mix(copper, glass, cold(local)).mul(dust.mul(0.7).add(0.6)), sky(air).xyz, smoothstep(DAY[0] - 4, DAY[1] - 1, local)), 1);
    const mesh = new Mesh(g, it as any);
    mesh.frustumCulled = false;
    extra.add(mesh);
  }
  void [max, min, mod, normalLocal, ease, put];
  return walker;
}
import { Matrix4 } from 'three/webgpu';
const IDENTITY = new Matrix4();
