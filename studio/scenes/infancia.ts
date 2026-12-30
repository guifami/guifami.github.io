import { Color, type Mesh, Group, PlaneGeometry, Shape, Vector2 } from 'three';
import { HOME, TWIN } from '../../src/app/domain/journey.ts';
import { PANE } from '../../src/world/acts/avenida.ts';
import { PLANK, RAILS, SLIDE, slideAt } from '../../src/world/acts/infancia.ts';
import type { Look } from '../../src/world/look.ts';
import { PALETTE } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { plain, roll } from '../cast/people.ts';
import { DUO, dressed } from '../cast/wardrobe.ts';
import { Q, cable, lamp, metal, partition, wood, word } from '../kit.ts';
import { pelt } from '../cast/pelt.ts';
import { chain, leaves, mottled, plank as board, sheet, tree, waves } from '../nature.ts';
import { type P3, type Sdf, ellipsoid, melt, mesh, sphere } from '../sculpt/sdf.ts';
import { ball, block, dice, fine, group, hoop, hose, pill, piece, rod, slab } from '../sculpt/shapes.ts';

/** Few colours: the blue and the water green of the cover, now in the light of a morning, with white and pale wood. */
const [AQUA, BLUE, WHITE, PINE] = [wood('#5CC0B4', '#48A99E', 'x', 3), wood('#4683BB', '#366C9F', 'x', 3), wood('#F3F4F1', '#E2E4DF', 'y', 3), wood('#D9B88C', '#BE9462', 'y', 2.4)];
const cloth = (color: string): Look => ({ kind: 'cloth', color, color2: color, rough: 0.92, scale: 0.35 });
const live = (name: string, at: P3, ...parts: (Mesh | Group)[]): Group => { const it = group(at, ...parts); it.name = name; it.userData.live = true; return it; };
const joint = (name: string, ...parts: (Mesh | Group)[]): Group => { const it = group([0, 0, 0], ...parts); it.name = name; it.userData.joint = true; return it; };
const bar = (a: P3, b: P3, r: number, look: Look, sides = 16): Mesh => piece(hose([a, b], r, 2, sides), look);

/** A pillow with something in it: full in the middle, and flat at its seams. */
function pillow(w: number, d: number, h: number, look: Look): Group {
  const puff = (u: number, v: number, s: number): P3 => {
    const [a, b] = [u * 2 - 1, v * 2 - 1];
    const full = Math.sqrt(Math.max(0, (1 - a ** 4) * (1 - b ** 4)));
    const pull = 1 - 0.07 * (1 - Math.abs(a * b));
    return [(a * w * pull) / 2, s * h * full * (1 - 0.16 * Math.exp(-(a * a + b * b) * 5)) + 0.012 * waves(a * 3, b * 3) * full, (-b * d * pull) / 2];
  };
  return group([0, 0, 0], ...sheet(look, 22, 18, (u, v) => puff(u, v, 1)), ...sheet(look, 14, 12, (u, v) => puff(1 - u, v, -0.7)));
}

/** A blanket that lies on the bed, falls over its side, and is folded back near the pillow. */
function blanket(x0: number, x1: number, y: number, d: number, fall: number, look: Look, back: Look): Group {
  const total = d + fall;
  const at = (u: number, v: number, up = 0): P3 => {
    const x = x0 + (x1 - x0) * u;
    const way = v * total;
    const over = Math.max(0, way - d);
    const top = Math.min(way, d);
    const wrinkle = 0.02 * waves(x * 2.3, way * 2.6) + 0.011 * Math.sin(x * 9 + way * 5 + waves(x, way) * 3);
    // Where it hangs, the folds get deeper to the hem.
    const hang = 0.05 * (over / fall) * Math.sin(x * 7.5 + 1.2 * Math.sin(x * 2.2));
    const round = Math.min(1, over / 0.1);
    return [x, y + up + (over ? -over * 0.98 : wrinkle) - (top > d - 0.12 && !over ? ((top - d + 0.12) / 0.12) ** 2 * 0.035 : 0) - (over ? 0.035 : 0), -d / 2 + top + (over ? 0.05 * round + hang + up : 0)];
  };
  return group([0, 0, 0], ...sheet(look, 60, 52, (u, v) => at(u, 1 - v)), ...sheet(back, 7, 52, (u, v) => { const p = at(u * 0.13, 1 - v, 0.045 * Math.sin(u * Math.PI) + 0.006); return [p[0] - 0.05, p[1], p[2]]; }), piece(hose(Array.from({ length: 30 }, (_, i) => at(i / 29, 1)), 0.014, 60, 6), look));
}

/** A bear of plush, with the ears a little apart. */
function bear(): Group {
  const it = group([0, 0, 0]);
  const legs: Sdf[] = []; for (const s of [-1, 1]) legs.push(roll([[s * 0.09, 0.09, 0.02], [s * 0.15, 0.075, 0.17]], [0.07, 0.066], 0.03), roll([[s * 0.13, 0.27, 0.02], [s * 0.2, 0.16, 0.09]], [0.052, 0.05], 0.03), ellipsoid([s * 0.115, 0.585, -0.01], [0.055, 0.055, 0.03]));
  const skin = melt(0.03, ellipsoid([0, 0.18, 0], [0.145, 0.17, 0.125]), ellipsoid([0, 0.445, 0.015], [0.135, 0.125, 0.12]), ellipsoid([0, 0.41, 0.115], [0.062, 0.05, 0.05]), ...legs);
  const area = { from: [-0.32, -0.02, -0.18] as P3, to: [0.32, 0.7, 0.32] as P3 };
  const [dark, mid, light] = ['#8E6238', '#B98A57', '#DDB785'].map((c) => new Color().setStyle(c, ''));
  it.add(piece(mesh(skin, area, 0.022), plain('#A87A4B', 0.95)), piece(pelt(skin, area, 2600, 5, { long: () => 0.026, way: () => [0, -0.6, 0.3], lift: 0.9, fall: 0.2, wide: 0.0055, tone: (p, k, luck, out) => out.copy(dark).lerp(mid, 0.4 + k * 0.6).lerp(light, k * luck * 0.6 + (p[2] > 0.11 && p[1] > 0.35 ? 0.35 : 0)) }), plain('#FFFFFF', 0.95, { soft: 0.4 })));
  for (const s of [-1, 1]) it.add(piece(ball(0.0155, 14), { ...plain('#15100D', 0.15), coat: 1 }, [s * 0.052, 0.468, 0.129]));
  it.add(piece(ball(0.021, 14), plain('#2A1B14', 0.4), [0, 0.432, 0.17], [0, 0, 0], [1.25, 0.8, 0.7]), piece(hose([[0, 0.418, 0.171], [0, 0.4, 0.168], [-0.018, 0.39, 0.162]], 0.003, 8, 5), plain('#2A1B14', 0.6)), piece(hose([[0, 0.4, 0.168], [0.018, 0.39, 0.162]], 0.003, 6, 5), plain('#2A1B14', 0.6)));
  return it;
}

/** Two beds, one over the other. Each blanket has the colour of who sleeps there. */
function bunk(x: number, z: number): Group {
  const it = group([x, 0, z]);
  const [w, d, h] = [3.7, 1.9, 3.5];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) it.add(piece(fine(block(0.17, h, 0.17, 0.05, 3), 0.3), WHITE, [(sx * w) / 2, h / 2, (sz * d) / 2]));
  for (const [y, tone] of [[0.62, '#2E9E4F'], [2.2, '#FF7A2A']] as const) {
    it.add(piece(fine(block(w, 0.2, d, 0.04, 2), 0.3), PINE, [0, y, 0]), piece(fine(block(w - 0.24, 0.26, d - 0.12, 0.1, 4), 0.2), plain('#FBFCFC', 0.9), [0, y + 0.2, 0]));
    const warm: Look = { kind: 'plaid', color: tone, color2: tone === '#2E9E4F' ? '#5FB87A' : '#FF9F63', color3: '#FBF3E4', rough: 0.95, scale: 2.7 };
    it.add(blanket(-w / 2 + 1.42, w / 2 - 0.13, y + 0.345, d - 0.02, 0.44, warm, plain('#FBFCFC', 0.92)));
    const soft = pillow(0.98, 1.3, 0.17, plain('#FFFFFF', 0.95, { soft: 0.3 }));
    soft.position.set(-w / 2 + 0.72, y + 0.45, 0); soft.rotation.set(0, 0.05, 0.09);
    it.add(soft);
    for (let i = 0; i < 9; i++) it.add(piece(block(0.12, 0.03, d - 0.1, 0.008, 1), PINE, [-w / 2 + 0.3 + i * 0.39, y - 0.115, 0]));
  }
  it.add(piece(fine(block(w, 0.12, 0.09, 0.03, 2), 0.3), WHITE, [0, 2.82, d / 2]), piece(fine(block(w, 0.12, 0.09, 0.03, 2), 0.3), WHITE, [0, 2.82, -d / 2]));
  // The ladder.
  for (const s of [-1, 1]) it.add(bar([-1.25 + s * 0.3, 0, d / 2 + 0.42], [-1.25 + s * 0.3, 3.0, d / 2 + 0.1], 0.055, WHITE));
  for (let i = 0; i < 5; i++) { const t = (0.42 + i * 0.52) / 3; it.add(bar([-1.55, t * 3, d / 2 + 0.42 - 0.32 * t], [-0.95, t * 3, d / 2 + 0.42 - 0.32 * t], 0.045, PINE)); }
  return it;
}

/** A tent of cloth on four sticks, with a small warm light inside. */
function tent(x: number, z: number): Group {
  const it = group([x, 0, z]);
  const [w, h] = [1.15, 2.75];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) it.add(bar([sx * w, 0, sz * w], [-sx * 0.16, h + 0.42, -sz * 0.16], 0.04, PINE, 10));
  // Three walls, and a front that is open like a curtain.
  const lean = Math.atan2(w, h);
  const tall = h * 1.06;
  /** Tied to the sticks, and loose between them, with folds that all come from the knot. */
  const loose = (a: number, t: number): P3 => { const half = w * (1 - t) + 0.03; const slack = (1 - a * a) * (1 - t) ** 0.7; return [a * half, 0.015 + t * tall - 0.02 * (1 - a * a) * (1 - t), -0.1 * slack * t ** 0.3 + 0.016 * Math.sin(a * 11 + 2 * waves(a, t * 2)) * (1 - t) + 0.01 * waves(a * 4, t * 7)]; };
  const cotton = cloth('#EFE9DA');
  for (const a of [Q, -Q, Math.PI]) { const g = group([0, 0, 0]); g.rotation.y = a; const side = group([0, 0, w], ...sheet(cotton, 30, 26, (u, v) => loose(u * 2 - 1, v), true)); side.rotation.x = -lean; g.add(side); it.add(g); }
  const front = group([0, 0, w]); front.rotation.x = -lean;
  // The two halves of the door are tied to the sides, and hang from there.
  for (const s of [-1, 1]) {
    const inner = (t: number) => (t < 0.36 ? 0.74 + 0.05 * Math.sin((t / 0.36) * Math.PI) : 0.74 * (1 - ((t - 0.36) / 0.64) ** 1.5));
    front.add(...sheet(cotton, 16, 34, (u, v) => { const k = s > 0 ? u : 1 - u; const t = v; const p = loose(s * (inner(t) + (1 - inner(t)) * k), t); const gather = Math.exp(-(((t - 0.36) / 0.13) ** 2)); return [p[0], p[1], 0.02 + 0.03 * Math.sin(k * 15) * (1 - t) * (0.5 + gather) + p[2] * 0.3]; }, true));
    front.add(piece(hose([[s * w * 0.66 * 0.74, tall * 0.375, 0.05], [s * w * 0.66 * 0.88, tall * 0.35, 0.085], [s * w * 0.66, tall * 0.365, 0.03]], 0.022, 14, 8), AQUA));
  }
  for (let i = 0; i < 5; i++) it.add(piece(hoop(0.105 + (i % 2) * 0.012, 0.011, 20), plain('#CDB48C', 0.9), [0, h + 0.06 + i * 0.022, 0], [Q + 0.12, 0.1 * i, 0]));
  const seat = pillow(1.7, 1.6, 0.17, cloth('#56B9AE')); seat.position.set(0, 0.13, 0.05);
  it.add(front, seat, piece(ball(0.085, 16), lamp('#FFD9A0', 2.6), [0, 1.5, 0]), piece(rod(0.006, 1.2, 6), plain('#7A6A55', 0.8), [0, 2.15, 0]));
  return it;
}

/** A train of wood. Its front is +X. */
function train(): Group {
  const it = live('trem', [0, 0, 0]);
  const wheels = (w: number) => [-1, 1].flatMap((s) => [-w, w].map((x) => piece(rod(0.075, 0.05, 18), plain('#173A52', 0.5), [x, 0.085, s * 0.12], [Q, 0, 0])));
  it.add(joint('maquina', piece(block(0.52, 0.09, 0.24, 0.03, 2), BLUE, [0, 0.14, 0]), piece(rod(0.105, 0.3, 20), AQUA, [0.09, 0.27, 0], [0, 0, Q]), piece(block(0.18, 0.28, 0.24, 0.03, 2), BLUE, [-0.16, 0.31, 0]), piece(block(0.24, 0.04, 0.29, 0.015, 2), WHITE, [-0.16, 0.47, 0]), piece(rod(0.035, 0.15, 12, 0.05), WHITE, [0.17, 0.42, 0]), piece(ball(0.035, 10), lamp('#FFE9B8', 3), [0.25, 0.27, 0]), ...wheels(0.16)));
  it.add(joint('vagao-0', piece(block(0.46, 0.2, 0.25, 0.03, 2), PINE, [0, 0.21, 0]), piece(ball(0.1, 16), plain('#FF7A2A', 0.5), [-0.08, 0.35, 0]), piece(ball(0.08, 16), WHITE, [0.1, 0.34, 0.02]), ...wheels(0.13)));
  it.add(joint('vagao-1', piece(block(0.46, 0.2, 0.25, 0.03, 2), WHITE, [0, 0.21, 0]), piece(block(0.2, 0.16, 0.16, 0.02, 2), AQUA, [0.02, 0.37, 0], [0, 0.3, 0]), ...wheels(0.13)));
  return it;
}

function room(world: Group): void {
  const W = HOME.wall;
  const rnd = dice(41);
  // A floor of boards, no two alike, that goes under the walls.
  for (let z = -6.45, row = 0; z < 7; z += 0.46, row++) for (let x = -0.1 - rnd() * 1.6; x < W;) {
    const long = Math.min(1.9 + rnd() * 2.1, W - x);
    const [a, b] = [Math.max(-0.1, x), x + long];
    if (b - a > 0.06) world.add(piece(fine(block(b - a - 0.006, 0.05, 0.454, 0.006, 1), 0.34), board('#D9BC92', rnd(), { rough: 0.42, coat: 0.25 }), [(a + b) / 2, -0.025, z + 0.23]));
    x += long;
  }
  world.add(piece(block(W, 0.5, 0.1, 0.01, 1), PINE, [W / 2, -0.25, 6.98]));
  // Paper with wide, quiet stripes over painted boards, with a rail between them and a skirting on the floor.
  const paper = plain('#B9D7E2', 0.88);
  const wide = W / 34;
  for (let i = 0; i < 34; i++) world.add(piece(fine(new PlaneGeometry(wide, 9.7), 0.5), i % 2 ? paper : plain('#C6DFE7', 0.88), [(i + 0.5) * wide, 1.3 + 4.85, -6.4]));
  for (let i = 0; i < 52; i++) world.add(piece(fine(block(W / 52 - 0.004, 1.2, 0.06, 0.014, 2), 0.4), WHITE, [((i + 0.5) * W) / 52, 0.7, -6.37]));
  world.add(piece(fine(block(W, 0.1, 0.14, 0.03, 3), 0.4), WHITE, [W / 2, 1.33, -6.32]), piece(fine(block(W, 0.05, 0.09, 0.02, 2), 0.4), WHITE, [W / 2, 1.255, -6.32]));
  const skirting = (long: number, at: P3, turn = 0) => world.add(piece(fine(block(long, 0.24, 0.05, 0.012, 2), 0.35), WHITE, [at[0], 0.12, at[2]], [0, turn, 0]), piece(fine(block(long, 0.05, 0.075, 0.02, 2), 0.35), WHITE, [at[0], 0.025, at[2]], [0, turn, 0]));
  skirting(W, [W / 2, 0, -6.32]); skirting(5.3, [W - 0.225, 0, -3.8], Q);
  // The wall of the window through which the camera comes in.
  const [front, back] = [1.25, -6.4];
  const [y0, y1, z1] = [PANE.y - PANE.h / 2, PANE.y + PANE.h / 2, PANE.w / 2];
  for (const [za, zb, ya, yb] of [[back, -z1, 0, 11], [z1, front, 0, 11], [-z1, z1, 0, y0], [-z1, z1, y1, 11]]) world.add(piece(fine(block(0.2, yb - ya, zb - za, 0.008, 1), 0.4), paper, [0.1, (ya + yb) / 2, (za + zb) / 2]));
  world.add(piece(fine(block(0.202, 11, 0.1, 0.02, 2), 0.5), WHITE, [0.1, 5.5, front]));
  for (const [py, pz, a, b] of [[y1 + 0.06, 0, 0.13, PANE.w + 0.3], [y0 - 0.06, 0, 0.13, PANE.w + 0.4], [PANE.y, -z1 - 0.05, PANE.h, 0.11], [PANE.y, z1 + 0.05, PANE.h, 0.11]]) world.add(piece(fine(block(0.34, a, b, 0.02, 2), 0.4), WHITE, [0.14, py, pz]));

  skirting(7.65, [0.225, 0, -2.575], Q);
  const linen = cloth('#F3EFE4');
  for (const [za, zb] of [[-1.62, -0.84], [0.84, 1.18]]) world.add(...sheet(linen, 40, 24, (u, v) => { const z = za + (zb - za) * u; const wave = 0.05 * Math.sin(z * 38 + waves(z * 4, v * 2) * 1.2) * (0.6 + 0.4 * (1 - v)); return [0.36 + wave, 0.66 + v * 2.15, z]; }, true));
  world.add(bar([0.36, 2.84, -1.74], [0.36, 2.84, 1.2], 0.022, PINE), piece(ball(0.045, 14), PINE, [0.36, 2.84, -1.76]));

  // On the mat: the rails, the tower that he builds, and nothing else.
  // The mat is one long braid, rolled around itself.
  const yarn = ['#E9E3D3', '#E9E3D3', '#8CC9C2', '#E9E3D3', '#5DB0AC', '#E9E3D3', '#E9E3D3', '#7FB4CE', '#E9E3D3', '#5DB0AC'];
  for (let i = 0; i < 24; i++) {
    const r = 0.06 + i * 0.106;
    const n = Math.max(14, Math.round(r * 46));
    const way = Array.from({ length: n + 1 }, (_, k): P3 => { const a = (k / n) * Math.PI * 2; return [RAILS.x + r * Math.cos(a), 0.024 + 0.006 * (k % 2), RAILS.z + r * Math.sin(a)]; });
    world.add(piece(hose(way, 0.056, n * 2, 7), cloth(yarn[Math.floor(i / 1.7) % yarn.length]), [0, 0.012, 0], [0, 0, 0], [1, 0.62, 1]));
  }
  const loop = (k: number): P3[] => Array.from({ length: 49 }, (_, i): P3 => { const a = (i / 48) * Math.PI * 2; return [RAILS.x + (RAILS.rx + k) * Math.cos(a), 0.085, RAILS.z + (RAILS.rz + k) * Math.sin(a)]; });
  for (const k of [-0.1, 0.1]) world.add(piece(hose(loop(k), 0.018, 96, 6), plain('#8A6A48', 0.5)));
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; world.add(piece(block(0.32, 0.02, 0.07, 0.008, 1), PINE, [RAILS.x + RAILS.rx * Math.cos(a), 0.07, RAILS.z + RAILS.rz * Math.sin(a)], [0, -Math.atan2(Math.sin(a) * RAILS.rx, Math.cos(a) * RAILS.rz), 0])); }
  const cube = (x: number, y: number, z: number, look: Look, turn = 0, k = 0.27) => world.add(piece(fine(block(k, k, k, 0.03, 3), 0.12), look, [x, y + k / 2, z], [0, turn, 0]));
  // Everything to build with is on the side to which he does not go.
  cube(4.12, 0.06, 0.2, BLUE, 0.2); cube(4.11, 0.33, 0.2, WHITE, -0.15); cube(4.14, 0.6, 0.19, AQUA, 0.35); cube(3.86, 0.06, -0.08, PINE, 0.6);
  // What he wrote with them.
  for (const [letter, x, y, z, turn, look] of [['I', 4.12, 0.06, 0.2, 0.2, plain('#F6F4EC', 0.5)], ['U', 4.11, 0.33, 0.2, -0.15, plain('#FF7A2A', 0.5)], ['G', 4.14, 0.6, 0.19, 0.35, plain('#F6F4EC', 0.5)]] as const) {
    const own = word(letter, 0.17, look, { depth: 0.008, wght: 800 });
    const face = group([x, y + 0.135, z]); face.rotation.y = turn;
    own.position.z += 0.133; face.add(own); world.add(face);
  }

  // The big things: a tent, a shelf with three toys, and the two beds.
  world.add(tent(2.35, -4.0), bunk(9.6, -4.7));
  world.add(piece(fine(block(2.7, 0.1, 0.55, 0.03, 2), 0.3), PINE, [5.75, 2.45, -6.05]));
  // A globe, a ball, and a rocket.
  const globe = group([4.85, 2.5, -6.02]);
  globe.add(piece(pill(0.2, 0.05, 0.4, 24), PINE), piece(rod(0.02, 0.2, 8), metal(), [0, 0.13, 0]), piece(ball(0.29, 28), BLUE, [0, 0.5, 0]), piece(hoop(0.34, 0.014, 40), metal(), [0, 0.5, 0], [0, 0.5, 0.35]));
  for (const [a, b, r] of [[0.4, 0.3, 0.15], [-0.7, -0.1, 0.12], [1.3, -0.4, 0.11], [-0.2, 0.75, 0.1]]) globe.add(piece(ball(r, 14), AQUA, [Math.sin(a) * Math.cos(b) * 0.245, 0.5 + Math.sin(b) * 0.245, Math.cos(a) * Math.cos(b) * 0.245], [0, 0, 0], [1, 1, 0.55]));
  const rocket = group([6.65, 2.5, -6.02]);
  rocket.add(piece(mesh(melt(0.05, ellipsoid([0, 0.55, 0], [0.19, 0.52, 0.19])), { from: [-0.3, 0, -0.3], to: [0.3, 1.15, 0.3] }, 0.035), WHITE), piece(rod(0.1, 0.12, 20, 0.14), BLUE, [0, 0.09, 0]), piece(ball(0.085, 16), AQUA, [0, 0.66, 0.15], [0, 0, 0], [1, 1, 0.5]));
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; rocket.add(piece(block(0.05, 0.32, 0.24, 0.02, 2), BLUE, [Math.sin(a) * 0.21, 0.2, Math.cos(a) * 0.21], [0, a, 0])); }
  world.add(globe, rocket, piece(ball(0.23, 24), AQUA, [5.75, 2.73, -5.98]));

  // Under it a low case with his books, and the bear on top.
  const chest = group([5.75, 0, -5.98]);
  chest.add(piece(fine(block(2.9, 0.06, 0.62, 0.015, 2), 0.3), PINE, [0, 1.06, 0]), piece(fine(block(2.8, 0.06, 0.58, 0.01, 1), 0.3), PINE, [0, 0.12, 0]), piece(fine(block(2.8, 0.94, 0.03, 0.005, 1), 0.3), PINE, [0, 0.57, -0.27]));
  for (const x of [-1.39, -0.02, 1.39]) chest.add(piece(fine(block(0.05, 1.03, 0.58, 0.01, 1), 0.3), PINE, [x, 0.52, 0]));
  const covers = ['#C8553D', '#3D6E8F', '#E6B65C', '#5B8C6A', '#EDE6D6', '#7D4E57', '#2F4858', '#D98E5F', '#89A7B1'];
  for (let x = -1.33, i = 0; x < 0.98; i++) {
    const [w, h, d] = [0.045 + rnd() * 0.06, 0.52 + rnd() * 0.24, 0.36 + rnd() * 0.08];
    if (x < -0.07 && x + w > -0.07) { x = 0.03; continue; }
    const lean = i % 9 === 7 ? -0.12 : 0;
    const tint = covers[Math.floor(rnd() * covers.length)];
    const one = group([x + w / 2 + (lean ? 0.03 : 0), 0.15, 0.02]); one.rotation.z = lean;
    one.add(piece(block(w, h, d, 0.008, 2), plain(tint, 0.6), [0, h / 2, 0]), piece(block(w - 0.014, h - 0.02, d, 0.002, 1), plain('#F4EEDD', 0.9), [0, h / 2 + 0.0125, -0.004]), piece(block(w + 0.002, 0.02, 0.01, 0.002, 1), plain('#F0E2B8', 0.5), [0, h * 0.8, d / 2 - 0.002]), piece(block(w + 0.002, 0.012, 0.01, 0.002, 1), plain('#F0E2B8', 0.5), [0, h * 0.2, d / 2 - 0.002]));
    chest.add(one);
    x += w + 0.004 + (lean ? 0.07 : 0);
  }
  chest.add(piece(fine(pill(0.13, 0.2, 0.3, 26, 0.15), 0.1), cloth('#D9C7A2'), [1.18, 0.15, 0.03]));
  const friend = bear(); friend.position.set(0.86, 1.085, 0.02); friend.rotation.y = -0.22; friend.scale.setScalar(1.12); chest.add(friend);
  world.add(chest);
  // Two drawings of his: the two of them under the sun, and the house.
  const crayon = (at: Group, points: [number, number][], color: string, r = 0.011) => at.add(piece(hose(points.map(([x, y]): P3 => [x, y, 0.028]), r, points.length * 5, 5), plain(color, 0.9), [0, 0, 0], [0, 0, 0], [1, 1, 1]));
  const round = (x: number, y: number, r: number): [number, number][] => Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [x + r * Math.cos(a) * (1 + 0.06 * Math.sin(a * 3)), y + r * Math.sin(a)]; });
  const frame = (x: number, y: number, w: number, h: number, tilt: number): Group => {
    const it = group([x, y, -6.37]); it.rotation.z = tilt;
    for (const [dx, dy, a, b] of [[0, h / 2, w + 0.12, 0.07], [0, -h / 2, w + 0.12, 0.07], [w / 2, 0, 0.07, h], [-w / 2, 0, 0.07, h]]) it.add(piece(fine(block(a, b, 0.07, 0.014, 2), 0.25), PINE, [dx, dy, 0.02]));
    it.add(piece(fine(block(w, h, 0.02, 0.002, 1), 0.2), plain('#FBF8EF', 0.92), [0, 0, 0.01]));
    world.add(it);
    return it;
  };
  const us = frame(5.05, 4.25, 1.2, 0.92, 0.012);
  for (const [x, tone] of [[-0.2, '#F0702B'], [0.12, '#2E9E4F']] as const) {
    crayon(us, round(x, 0.08, 0.07), '#4A3226'); crayon(us, [[x, 0.01], [x + 0.004, -0.2]], tone, 0.03); crayon(us, [[x, -0.2], [x - 0.055, -0.35]], '#3D5A80'); crayon(us, [[x, -0.2], [x + 0.055, -0.35]], '#3D5A80');
    crayon(us, [[x - 0.13, -0.02], [x, -0.05], [x + 0.13, -0.06]], tone); crayon(us, [[x - 0.03, 0.06], [x, 0.045], [x + 0.03, 0.062]], '#B4452F', 0.006);
    for (const e of [-0.025, 0.025]) crayon(us, [[x + e, 0.098], [x + e, 0.09]], '#4A3226', 0.007);
  }
  crayon(us, round(0.42, 0.27, 0.075), '#F2B632', 0.015); for (let i = 0; i < 7; i++) { const a = i * 0.9; crayon(us, [[0.42 + 0.11 * Math.cos(a), 0.27 + 0.11 * Math.sin(a)], [0.42 + 0.17 * Math.cos(a), 0.27 + 0.17 * Math.sin(a)]], '#F2B632', 0.008); }
  crayon(us, Array.from({ length: 22 }, (_, i): [number, number] => [-0.54 + i * 0.0514, -0.36 + (i % 2) * 0.05]), '#5FA864');
  const house = frame(6.55, 4.4, 0.86, 1.02, -0.015);
  crayon(house, [[-0.22, -0.32], [-0.22, 0.05], [0.22, 0.05], [0.22, -0.32], [-0.22, -0.32]], '#3D84C6'); crayon(house, [[-0.29, 0.05], [0, 0.3], [0.29, 0.05]], '#C8553D', 0.014); crayon(house, [[-0.05, -0.32], [-0.05, -0.13], [0.06, -0.13], [0.06, -0.32]], '#8A5A33'); crayon(house, [[0.1, 0.17], [0.1, 0.32], [0.16, 0.32], [0.16, 0.12]], '#8A5A33', 0.009);
  crayon(house, [[0.13, 0.36], [0.17, 0.4], [0.12, 0.43], [0.19, 0.46]], '#9AA5AD', 0.008); crayon(house, Array.from({ length: 16 }, (_, i): [number, number] => [-0.36 + i * 0.048, -0.37 + (i % 2) * 0.04]), '#5FA864');

  // The wall of the garden: paper on this side, painted boards on the other one.
  world.add(partition(W, -1, paper, WHITE), partition(W, 1, plain('#8FBFD4', 0.6), WHITE));
  // The socket where the yellow cable of the whole story starts.
  world.add(piece(fine(block(0.03, 0.34, 0.24, 0.02, 2), 0.2), WHITE, [0.215, 0.62, -1.95]), piece(rod(0.07, 0.12, 16), plain(PALETTE.cable, 0.4), [0.28, 0.62, -1.95], [0, 0, Q]));
}

function yard(world: Group): { swings: Group[]; plank: Group } {
  const [A, B] = [HOME.wall, HOME.end];
  const rnd = dice(17);
  // Earth and short grass. The blades that move with the wind grow on the page itself.
  world.add(mottled(fine(new PlaneGeometry(B - A, 9 + 7).rotateX(-Q), 0.34), ['#6FA558', '#86B867', '#5F9850'], 1.3, { soft: 0.2 }), mottled(fine(new PlaneGeometry(B - A + 60, 34).rotateX(-Q), 1.4), ['#7DB26C', '#8FC07C', '#6BA362'], 4));
  world.children.at(-2)!.position.set((A + B) / 2, 0, (9 - 7) / 2); world.children.at(-1)!.position.set((A + B) / 2, -0.02, -24);
  // The way, in round stones.
  for (let x = A + 0.7; x < B - 0.4; x += 0.92) world.add(piece(fine(pill(0.37 + rnd() * 0.05, 0.05, 0.5, 26), 0.2), plain(['#C9C4B8', '#B9B6AC', '#D6D0C2', '#C2BAAA'][Math.floor(rnd() * 4)], 0.92), [x, 0, 0.12 + Math.sin(x * 1.3) * 0.16], [0, rnd() * 3, 0], [1.12, 1, 0.85]));
  // White fence, a hedge behind it, and hills until the sky.
  for (let x = A + 0.35; x < B - 0.1; x += 0.42) world.add(piece(fine(slab(new Shape([new Vector2(-0.12, 0), new Vector2(0.12, 0), new Vector2(0.12, 0.92), new Vector2(0, 1.08), new Vector2(-0.12, 0.92)]), 0.04, 0.01, 2), 0.4), board('#F1F1EC', rnd(), { axis: 'y', scale: 4 }), [x, -0.02 - rnd() * 0.02, -5.4], [0, 0, (rnd() - 0.5) * 0.02]));
  for (let x = A + 0.56; x < B; x += 2.1) world.add(piece(fine(block(0.13, 1.24, 0.13, 0.025, 2), 0.4), WHITE, [x, 0.58, -5.52]), piece(fine(block(0.18, 0.05, 0.18, 0.015, 2), 0.3), WHITE, [x, 1.22, -5.52]));
  for (const y of [0.3, 0.74]) world.add(piece(fine(block(B - A - 0.2, 0.1, 0.05, 0.015, 2), 0.5), WHITE, [(A + B) / 2, y, -5.45]));
  // Hills with woods on them, a hedge, and trees with every leaf.
  for (const [x, z, w, h, a, b] of [[10, -36, 19, 7.4, '#7FAE9A', '#93BFA6'], [28, -38, 21, 9.6, '#7BA6A8', '#8DB7B2'], [44, -34, 15, 5.6, '#84B596', '#98C4A2'], [19, -29, 12, 3.2, '#7FB283', '#93C290'], [33, -28, 11, 2.9, '#7FB283', '#93C290']] as const) {
    const hill = mottled(fine(ball(1, 40).scale(w, h, 4), 1.1), [a, b, a], 2.2); hill.position.set(x, -0.3, z); world.add(hill);
  }
  const hedge: Sdf = (x, y, z) => { const top = 1.42 + 0.1 * waves(x * 1.1, 3); return Math.max(Math.abs(z + 6.35) - 0.42 - 0.07 * waves(x * 2, y * 3), y - top, -0.4 - y) * 0.75; };
  for (let x = A; x < B; x += 4.725) { const area = { from: [x, 0.35, -6.95] as P3, to: [x + 4.725, 1.62, -5.8] as P3 }; world.add(leaves(hedge, area, 1500, 60 + Math.round(x), { size: 0.12, wide: 0.036, tones: ['#2B6A45', '#4D9A5C', '#8CC470'] })); }
  world.add(piece(mesh((x, y, z) => hedge(x, y, z) + 0.05, { from: [A, 0.1, -6.95], to: [B, 1.62, -5.8] }, 0.16), plain('#2F6B45', 0.95)));
  world.add(tree([14.3, 0, -8.3], 1.3, 3), tree([23.9, 0, -8.7], 1.55, 8), tree([29.75, 0, -4.5], 1.05, 5, 2600), tree([18.9, 0, -13], 1.7, 12, 1300), tree([28.6, 0, -14], 1.8, 15, 1300), tree([10.5, 0, -14], 1.8, 18, 900));
  for (const [x, y, z, k, seed] of [[15, 11.6, -32, 2.1, 3], [28, 13.6, -34, 2.6, 8], [41, 10.6, -35, 1.7, 4]]) {
    const own = dice(seed);
    const puffs = Array.from({ length: 13 }, (_, i) => { const a = i / 12 - 0.5; const r = 0.62 * (1 - Math.abs(a) * 1.25) + own() * 0.16; return ellipsoid([a * 4 + own() * 0.3, r * 0.45 + own() * 0.22 * (1 - Math.abs(a) * 2), (own() - 0.5) * 0.7], [r * 1.15, r * 0.8, r]); });
    const cloud = melt(0.1, ...puffs);
    world.add(piece(mesh((px, py, pz) => Math.max(cloud(px, py, pz) + 0.05 * waves(px * 4 + pz, py * 5), -0.12 - py), { from: [-3, -0.4, -1.3], to: [3.2, 1.5, 1.3] }, 0.1), { kind: 'plain', color: '#FFFFFF', rough: 0.95, soft: 0.5 }, [x, y, z], [0, 0, 0], k));
  }

  // The swings: a frame with room for two.
  const top = 2.95;
  const [sx, sz, half] = [14.95, -2.35, 1.35];
  for (const s of [-1, 1]) for (const f of [-1, 1]) world.add(bar([sx + s * (half + 0.2), top, sz], [sx + s * (half + 0.42), 0, sz + f * 0.95], 0.06, BLUE));
  for (const s of [-1, 1]) world.add(bar([sx + s * (half + 0.33), 1.25, sz - 0.55], [sx + s * (half + 0.33), 1.25, sz + 0.55], 0.035, BLUE), piece(ball(0.1, 18), BLUE, [sx + s * (half + 0.2), top, sz]));
  for (const f of [-1, 1]) for (const s of [-1, 1]) world.add(piece(fine(pill(0.13, 0.05, 0.3, 18), 0.1), plain('#9A968C', 0.95), [sx + s * (half + 0.42), -0.01, sz + f * 0.95]));
  world.add(bar([sx - half - 0.3, top, sz], [sx + half + 0.3, top, sz], 0.07, BLUE));
  const swings = [0, 1].map((i) => {
    const it = live(`balanco-${i}`, [sx - 0.66 + i * 1.32, top, sz]);
    for (const s of [-1, 1]) it.add(chain([s * 0.33, -0.05, 0], [s * 0.33, -2.24, 0], metal('#C4C8CC', 0.35)), piece(hoop(0.04, 0.012, 14), metal('#9EA3A8', 0.4), [s * 0.33, -0.03, 0]), piece(rod(0.012, 0.09, 8), metal('#9EA3A8', 0.4), [s * 0.33, -2.27, 0]));
    it.add(piece(fine(block(0.74, 0.075, 0.32, 0.03, 3), 0.2), board(i ? '#3FA45E' : '#F0752E', 0.5, { rough: 0.6 }), [0, -2.28, 0]));
    return it;
  });

  // The slide: a small tower with a roof, a ladder, and the ramp.
  const [px, pz] = [SLIDE.x - 0.58, SLIDE.z];
  const deck = 1.16;
  for (const s of [-1, 1]) for (const f of [-1, 1]) world.add(piece(fine(block(0.13, 3.35, 0.13, 0.03, 2), 0.3), PINE, [px + s * deck / 2, 1.68, pz + f * 0.62]));
  world.add(piece(fine(block(deck + 0.2, 0.12, 1.4, 0.03, 2), 0.3), PINE, [px, SLIDE.top - 0.06, pz]));
  for (const f of [-1, 1]) { for (let i = 0; i < 7; i++) world.add(piece(fine(block(0.128, 1.02, 0.03, 0.008, 1), 0.3), board('#5CC0B4', rnd(), { axis: 'y', scale: 4 }), [px - deck / 2 + 0.146 + i * 0.1447, SLIDE.top + 0.16, pz + f * 0.62])); for (const y of [-0.3, 0.62]) world.add(piece(fine(block(deck, 0.08, 0.06, 0.014, 2), 0.3), PINE, [px, SLIDE.top + 0.1 + y * 0.9, pz + f * 0.62 + f * 0.03])); }
  const slope = Math.atan2(0.72, 0.85);
  // The roof, in boards that lie one over the other.
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const k = -0.5 + i * 0.165; world.add(piece(fine(block(0.215, 0.026, 1.62, 0.006, 1), 0.3), board('#4683BB', rnd(), { axis: 'z', scale: 3 }), [px + s * (0.4 + k * Math.cos(slope)), 3.62 - k * Math.sin(slope) + 0.02, pz], [0, 0, -s * (slope - 0.1)])); }
  world.add(piece(fine(block(0.12, 0.05, 1.66, 0.02, 2), 0.3), BLUE, [px, 3.98, pz]));
  for (const f of [-1, 1]) world.add(bar([px - deck / 2 - 0.75, 0, pz + f * 0.34], [px - deck / 2 - 0.02, SLIDE.top + 0.5, pz + f * 0.34], 0.045, WHITE));
  for (let i = 1; i < 5; i++) { const t = (i * 0.38) / (SLIDE.top + 0.5); world.add(bar([px - deck / 2 - 0.75 + 0.73 * t, i * 0.38, pz - 0.34], [px - deck / 2 - 0.75 + 0.73 * t, i * 0.38, pz + 0.34], 0.04, PINE)); }
  const steps = Array.from({ length: 15 }, (_, i) => slideAt(i / 14));
  // A chute of polished steel, that curves up to its rails.
  world.add(...sheet(metal('#DCE2E6', 0.24), 40, 12, (u, v) => { const p = slideAt(u); const a = 1 - v * 2; return [p.x, p.y + 0.11 * a ** 4, pz + a * 0.44]; }, true));
  for (const f of [-1, 1]) world.add(piece(hose(steps.map((p): P3 => [p.x, p.y + 0.12, pz + f * 0.45]), 0.075, 40, 12), AQUA));
  world.add(bar([SLIDE.x + SLIDE.long - 0.25, 0, pz], [SLIDE.x + SLIDE.long - 0.25, SLIDE.foot - 0.04, pz], 0.05, WHITE));

  // The seesaw needs one on each end.
  const { middle, half: long, z } = TWIN;
  world.add(piece(fine(slab(new Shape([new Vector2(-0.42, 0), new Vector2(0.42, 0), new Vector2(0.1, PLANK.y - 0.04), new Vector2(-0.1, PLANK.y - 0.04)]), 0.42, 0.03, 3), 0.2), WHITE, [middle, 0, z - 0.21]), piece(rod(0.075, 0.56, 18), BLUE, [middle, PLANK.y - 0.03, z], [Q, 0, 0]));
  const plank = live('gangorra', [middle, PLANK.y, z], piece(fine(block(long * 2 + 0.55, 0.09, PLANK.wide, 0.035, 3), 0.25), AQUA));
  for (const [s, tone] of [[-1, '#2E9E4F'], [1, '#FF7A2A']] as const) {
    plank.add(piece(fine(block(0.44, 0.05, PLANK.wide + 0.05, 0.02, 2), 0.25), plain(tone, 0.5), [s * long, PLANK.seat - 0.03, 0]));
    const x = s * (long - 0.5);
    plank.add(bar([x, 0.03, 0], [x, 0.42, 0], 0.025, WHITE, 10), bar([x, 0.42, -0.2], [x, 0.42, 0.2], 0.03, WHITE, 10));
  }
  // A box of sand after it, with a bucket and a castle.
  const [bx, bz] = [28.2, -2.75];
  for (const [dx, dz, w, d] of [[0, 0.95, 2.6, 0.16], [0, -0.95, 2.6, 0.16], [-1.22, 0, 0.16, 1.9], [1.22, 0, 0.16, 1.9]]) world.add(piece(fine(block(w, 0.3, d, 0.04, 2), 0.3), PINE, [bx + dx, 0.15, bz + dz]));
  const sand = plain('#F0DDB4', 0.95);
  world.add(...sheet(sand, 60, 44, (u, v): P3 => { const [x, z] = [(u - 0.5) * 2.4, (0.5 - v) * 1.8]; return [bx + x, 0.19 + 0.035 * waves(x * 2.6, z * 2.6) + 0.012 * waves(x * 9, z * 9), bz + z]; }));
  for (const [dx, dz, r, h] of [[-0.45, -0.2, 0.3, 0.42], [0.05, -0.35, 0.22, 0.3], [-0.85, -0.45, 0.2, 0.28]]) {
    // Turned out of a bucket: with its teeth on top, and a skirt of loose sand.
    const area = { from: [-0.5, -0.05, -0.5] as P3, to: [0.5, h + 0.12, 0.5] as P3 };
    const teeth = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2; return sphere([Math.cos(a) * r * 0.66, h + 0.01, Math.sin(a) * r * 0.66], r * 0.17); });
    const cone: Sdf = (x, y, z) => Math.max(Math.hypot(x, z) - (r - (y / h) * r * 0.2), Math.abs(y - h / 2) - h / 2) * 0.95;
    const pile = melt(0.05, cone, ellipsoid([0, 0, 0], [r * 1.3, 0.05, r * 1.3]), ...teeth);
    world.add(piece(mesh((x, y, z) => pile(x, y, z) + 0.006 * waves(x * 22 + z * 9, y * 24 + z * 14), area, 0.028), sand, [bx + dx, 0.19, bz + dz]));
  }
  world.add(bar([bx - 0.45, 0.6, bz - 0.2], [bx - 0.45, 1.02, bz - 0.2], 0.012, WHITE, 8), piece(slab(new Shape([new Vector2(0, 0), new Vector2(0.24, -0.08), new Vector2(0, -0.16)]), 0.012, 0.002, 1), BLUE, [bx - 0.45, 1.02, bz - 0.2]));
  world.add(piece(rod(0.16, 0.3, 24, 0.21), BLUE, [bx + 0.7, 0.35, bz + 0.25], [0, 0, 0.12]), piece(hoop(0.19, 0.014, 28), WHITE, [bx + 0.68, 0.53, bz + 0.25], [0.5, 0, 0]));
  // The wall of the house where Christmas is going to be.
  world.add(partition(B, -1, plain('#8FBFD4', 0.6), WHITE));
  return { swings, plank };
}

/** Where everything starts: his room, the garden, and the seesaw that only works with two. */
export default (): Set3D => {
  const world = new Group();
  room(world);
  const { swings, plank } = yard(world);
  world.add(...swings, plank, train(), live('bloco', [HOME.seat - 0.5, 0.19, 0.62], piece(fine(block(0.25, 0.25, 0.25, 0.03, 3), 0.12), plain('#FF7A2A', 0.5))));
  // From the socket behind him, out to the garden, and on.
  const points: P3[] = [[0.34, 0.62, -1.95], [0.5, 0.3, -1.95], [0.78, 0.06, -1.95], [2.4, 0.05, -1.95], [5, 0.05, -2.1], [7.6, 0.05, -1.7], [9.6, 0.05, -0.75], [11.4, 0.05, 0.35]];
  for (let x = 12.6; x < HOME.end - 0.3; x += 0.8) points.push([x, 0.05, 0.62 + Math.sin((HOME.end - x) * 0.9) * 0.1]);
  points.push([HOME.end, 0.05, 0.62]);
  world.add(cable(points));
  world.add(dressed('gui-natal', DUO.natal.gui).root, dressed('rafa-natal', DUO.natal.rafa).root);
  return {
    world,
    lamps: [
      { at: [6.9, 5.2, -4.9], color: '#FFE3B4', power: 6, radius: 0.7 }, { at: [2.4, 1.5, -3.2], color: '#FFD29A', power: 3, radius: 0.4 }, { at: [3.6, 6.4, 1.2], color: '#FFF1DC', power: 9, radius: 1 }, { at: [9, 6.4, 1.2], color: '#EAF6FF', power: 8, radius: 1 },
    ],
    probes: { from: [0.5, 0.2, -2.4], to: [HOME.end, 3.4, 1.2], step: 1.2 },
    info: {
      name: 'infancia',
      key: { from: [1.6, 9, 8.6], to: [0, 0.7, -1.4], color: '#FFF1DA', power: 1.15, reach: 9.5, soft: 3.2 },
      rim: { from: [0.6, 0.6, -0.9], color: '#D6F4FF', power: 1 },
      sky: { top: '#6FB4DE', horizon: '#DDF1F4', ground: '#A9C8B4', power: 0.62, seen: 1.15 },
      fog: { color: '#D3ECF2', from: 22, to: 62 },
      exposure: 0.96, bloom: 0.08, mirror: [22, 1.8, 1], shots: {},
    },
  };
};
