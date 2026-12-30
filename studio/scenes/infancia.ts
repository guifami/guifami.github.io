import { type Mesh, Group, PlaneGeometry, Shape, Vector2 } from 'three';
import { HOME, TWIN } from '../../src/app/domain/journey.ts';
import { PANE } from '../../src/world/acts/avenida.ts';
import { PLANK, RAILS, SLIDE, slideAt } from '../../src/world/acts/infancia.ts';
import type { Look } from '../../src/world/look.ts';
import { PALETTE } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { plain } from '../cast/people.ts';
import { DUO, dressed } from '../cast/wardrobe.ts';
import { Q, cable, floor, lamp, metal, partition, wood } from '../kit.ts';
import { type P3, ellipsoid, melt, mesh } from '../sculpt/sdf.ts';
import { ball, block, dice, fine, group, hoop, hose, pill, piece, rod, slab } from '../sculpt/shapes.ts';

/** Few colours: the blue and the water green of the cover, now in the light of a morning, with white and pale wood. */
const [AQUA, BLUE, SKY, WHITE, PINE] = [plain('#56C9BC', 0.45), plain('#3D84C6', 0.45), plain('#A9D3E6', 0.6), plain('#F4F8F9', 0.5), wood('#D9B88C', '#C59E6E', 'y', 2.4)];
const cloth = (color: string): Look => ({ kind: 'cloth', color, color2: color, rough: 0.92, scale: 0.35 });
const live = (name: string, at: P3, ...parts: (Mesh | Group)[]): Group => { const it = group(at, ...parts); it.name = name; it.userData.live = true; return it; };
const joint = (name: string, ...parts: (Mesh | Group)[]): Group => { const it = group([0, 0, 0], ...parts); it.name = name; it.userData.joint = true; return it; };
const bar = (a: P3, b: P3, r: number, look: Look, sides = 16): Mesh => piece(hose([a, b], r, 2, sides), look);

/** Two beds, one over the other. Each blanket has the colour of who sleeps there. */
function bunk(x: number, z: number): Group {
  const it = group([x, 0, z]);
  const [w, d, h] = [3.7, 1.9, 3.5];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) it.add(piece(fine(block(0.17, h, 0.17, 0.05, 3), 0.3), WHITE, [(sx * w) / 2, h / 2, (sz * d) / 2]));
  for (const [y, tone] of [[0.62, '#2E9E4F'], [2.2, '#FF7A2A']] as const) {
    it.add(piece(fine(block(w, 0.2, d, 0.04, 2), 0.3), PINE, [0, y, 0]), piece(fine(block(w - 0.24, 0.26, d - 0.12, 0.1, 4), 0.2), plain('#FBFCFC', 0.9), [0, y + 0.2, 0]));
    it.add(piece(fine(block(w * 0.62, 0.17, d + 0.06, 0.08, 4), 0.16), cloth(tone), [0.58, y + 0.33, 0]), piece(fine(block(w * 0.62, 0.42, 0.06, 0.03, 3), 0.16), cloth(tone), [0.58, y + 0.16, d / 2 + 0.03]));
    it.add(piece(mesh(ellipsoid([0, 0, 0], [0.5, 0.17, 0.6]), { from: [-0.6, -0.25, -0.7], to: [0.6, 0.25, 0.7] }, 0.05), plain('#FFFFFF', 0.95, { soft: 0.3 }), [-w / 2 + 0.72, y + 0.43, 0]));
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
  const wall = () => fine(slab(new Shape([new Vector2(-w, 0.02), new Vector2(w, 0.02), new Vector2(0.03, h * 1.06), new Vector2(-0.03, h * 1.06)]), 0.03, 0.008, 1), 0.25);
  const lean = Math.atan2(w, h);
  for (const a of [Q, -Q, Math.PI]) { const g = group([0, 0, 0]); g.rotation.y = a; g.add(piece(wall(), cloth('#E9F3F4'), [0, 0, w], [-lean, 0, 0])); it.add(g); }
  const front = group([0, 0, w]); front.rotation.x = -lean;
  for (const s of [-1, 1]) front.add(piece(fine(slab(new Shape([new Vector2(s * w, 0.02), new Vector2(s * w * 0.62, 0.02), new Vector2(s * 0.34, h * 0.4), new Vector2(0, h * 0.86), new Vector2(0, h * 1.06), new Vector2(s * 0.03, h * 1.06)]), 0.03, 0.008, 1), 0.25), cloth('#BFE3E6')));
  it.add(front, piece(ball(0.15, 16), lamp('#FFD9A0', 2.4), [0, 1.35, 0]), piece(fine(pill(1.05, 0.16, 0.8, 32), 0.2), cloth('#56C9BC'), [0, 0, 0.1]));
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
  world.add(floor(0, W, wood('#D8BE98', '#C9A97E', 'x', 1.5, { rough: 0.4, coat: 0.2 }), { near: 7 }));
  // The wall: paper of a pale blue, white boards below, and two hills of a darker blue painted on it.
  const paper = plain('#B9D9E4', 0.85);
  // Everything in one plane, in strips that end where the next one starts.
  const hill = (x: number, at: number, w: number, h: number) => { const t = Math.min(1, Math.abs(x - at) / w); return 1.3 + h * (0.5 + 0.5 * Math.cos(t * Math.PI)); };
  const near = (x: number) => hill(x, 6.1, 4.6, 2.0);
  const far = (x: number) => Math.max(near(x), hill(x, 2.2, 3.9, 2.9), hill(x, 10.2, 4.9, 3.5));
  const strip = (low: (x: number) => number, high: (x: number) => number, rows: number, look: Look) => {
    const g = new PlaneGeometry(W, 1, Math.round(W / 0.12), rows);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + W / 2; const t = p.getY(i) + 0.5; p.setXYZ(i, x, low(x) + (high(x) - low(x)) * t, 0); }
    world.add(piece(g, look, [0, 0, -6.4]));
  };
  strip(() => 0, near, 7, plain('#8DBDD3', 0.85)); strip(near, far, 5, plain('#A3CCDC', 0.85)); strip(far, () => 11, 12, paper);
  world.add(piece(fine(block(W, 1.35, 0.1, 0.02, 1), 0.4), WHITE, [W / 2, 0.67, -6.36]), piece(fine(block(W, 0.12, 0.2, 0.04, 2), 0.4), WHITE, [W / 2, 1.38, -6.32]));
  // The sun of the wall is a lamp.
  world.add(piece(rod(0.62, 0.09, 48), lamp('#FFD890', 0.95), [6.9, 5.35, -6.3], [Q, 0, 0]));

  // The wall of the window through which the camera comes in.
  const [front, back] = [1.25, -6.4];
  const [y0, y1, z1] = [PANE.y - PANE.h / 2, PANE.y + PANE.h / 2, PANE.w / 2];
  for (const [za, zb, ya, yb] of [[back, -z1, 0, 11], [z1, front, 0, 11], [-z1, z1, 0, y0], [-z1, z1, y1, 11]]) world.add(piece(fine(block(0.2, yb - ya, zb - za, 0.008, 1), 0.4), paper, [0.1, (ya + yb) / 2, (za + zb) / 2]));
  world.add(piece(fine(block(0.202, 11, 0.1, 0.02, 2), 0.5), WHITE, [0.1, 5.5, front]));
  for (const [py, pz, a, b] of [[y1 + 0.06, 0, 0.13, PANE.w + 0.3], [y0 - 0.06, 0, 0.13, PANE.w + 0.4], [PANE.y, -z1 - 0.05, PANE.h, 0.11], [PANE.y, z1 + 0.05, PANE.h, 0.11]]) world.add(piece(fine(block(0.34, a, b, 0.02, 2), 0.4), WHITE, [0.14, py, pz]));

  // On the mat: the rails, the tower that he builds, and nothing else.
  world.add(piece(fine(pill(2.55, 0.05, 0.4, 96), 0.13), plain('#7CC9C6', 0.98, { soft: 0.2 }), [RAILS.x, 0, RAILS.z]), piece(fine(pill(2.25, 0.02, 0.4, 96), 0.13), plain('#E8F3F3', 0.98, { soft: 0.2 }), [RAILS.x, 0.045, RAILS.z]), piece(fine(pill(1.4, 0.02, 0.4, 96), 0.13), plain('#9FD6DC', 0.98, { soft: 0.2 }), [RAILS.x, 0.052, RAILS.z]));
  const loop = (k: number): P3[] => Array.from({ length: 49 }, (_, i): P3 => { const a = (i / 48) * Math.PI * 2; return [RAILS.x + (RAILS.rx + k) * Math.cos(a), 0.085, RAILS.z + (RAILS.rz + k) * Math.sin(a)]; });
  for (const k of [-0.1, 0.1]) world.add(piece(hose(loop(k), 0.018, 96, 6), plain('#8A6A48', 0.5)));
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; world.add(piece(block(0.32, 0.02, 0.07, 0.008, 1), PINE, [RAILS.x + RAILS.rx * Math.cos(a), 0.07, RAILS.z + RAILS.rz * Math.sin(a)], [0, -Math.atan2(Math.sin(a) * RAILS.rx, Math.cos(a) * RAILS.rz), 0])); }
  const cube = (x: number, y: number, z: number, look: Look, turn = 0, k = 0.27) => world.add(piece(fine(block(k, k, k, 0.03, 3), 0.12), look, [x, y + k / 2, z], [0, turn, 0]));
  // Everything to build with is on the side to which he does not go.
  cube(4.12, 0.06, 0.2, BLUE, 0.2); cube(4.11, 0.33, 0.2, WHITE, -0.15); cube(4.14, 0.6, 0.19, AQUA, 0.35); cube(3.86, 0.06, -0.08, PINE, 0.6);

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

  // The wall of the garden: paper on this side, painted boards on the other one.
  world.add(partition(W, -1, paper, WHITE), partition(W, 1, plain('#8FBFD4', 0.6), WHITE));
  // The socket where the yellow cable of the whole story starts.
  world.add(piece(fine(block(0.03, 0.34, 0.24, 0.02, 2), 0.2), WHITE, [0.215, 0.62, -1.7]), piece(rod(0.07, 0.12, 16), plain(PALETTE.cable, 0.4), [0.28, 0.62, -1.7], [0, 0, Q]));
}

function yard(world: Group): { swings: Group[]; plank: Group } {
  const [A, B] = [HOME.wall, HOME.end];
  const rnd = dice(17);
  const grass = plain('#8CCB9C', 0.95, { soft: 0.25 });
  world.add(piece(fine(new PlaneGeometry(B - A, 9 + 7).rotateX(-Q), 0.34), grass, [(A + B) / 2, 0, (9 - 7) / 2]), piece(fine(new PlaneGeometry(B - A + 60, 34).rotateX(-Q), 1.4), plain('#86C6A0', 0.95), [(A + B) / 2, -0.02, -24]));
  // The way, in round stones.
  for (let x = A + 0.7; x < B - 0.4; x += 0.92) world.add(piece(fine(pill(0.37 + rnd() * 0.05, 0.05, 0.5, 26), 0.2), plain('#E3ECEC', 0.8), [x, 0, 0.12 + Math.sin(x * 1.3) * 0.16], [0, rnd() * 3, 0], [1.12, 1, 0.85]));
  // White fence, a hedge behind it, and hills until the sky.
  for (let x = A + 0.35; x < B - 0.1; x += 0.42) world.add(piece(fine(slab(new Shape([new Vector2(-0.12, 0), new Vector2(0.12, 0), new Vector2(0.12, 0.92), new Vector2(0, 1.08), new Vector2(-0.12, 0.92)]), 0.05, 0.012, 2), 0.4), WHITE, [x, 0, -5.4]));
  for (const y of [0.3, 0.74]) world.add(piece(fine(block(B - A - 0.2, 0.1, 0.05, 0.015, 2), 0.5), WHITE, [(A + B) / 2, y, -5.45]));
  for (const [x, z, w, h, tone] of [[10, -36, 19, 7.4, '#8CC7BE'], [28, -38, 21, 9.6, '#7DBBC2'], [44, -34, 15, 5.6, '#93CDB9'], [19, -29, 12, 3.2, '#96D0B0'], [33, -28, 11, 2.9, '#96D0B0']] as const) world.add(piece(fine(ball(1, 40), 0.18), plain(tone, 0.95), [x, -0.3, z], [0, 0, 0], [w, h, 4]));
  const tree = (x: number, z: number, k: number) => world.add(group([x, 0, z], piece(rod(0.13 * k, 1.9 * k, 14, 0.09 * k), plain('#A98660', 0.8), [0, 0.95 * k, 0]), piece(mesh(melt(0.25, ellipsoid([0, 2.6, 0], [1.0, 0.95, 0.9]), ellipsoid([-0.62, 2.15, 0.1], [0.62, 0.55, 0.6]), ellipsoid([0.66, 2.2, -0.05], [0.66, 0.58, 0.6]), ellipsoid([0.15, 3.25, 0], [0.62, 0.55, 0.55])), { from: [-1.6, 1.3, -1.3], to: [1.7, 4.1, 1.3] }, 0.075), plain('#5DB394', 0.9, { soft: 0.35 }), [0, 0, 0], [0, 0, 0], k)));
  tree(14.3, -7.6, 1.25); tree(23.7, -8.2, 1.45); tree(29.7, -4.3, 1.1);
  for (const [x, y, z, k] of [[15, 11.6, -32, 2.1], [28, 13.4, -34, 2.6]]) world.add(piece(mesh(melt(0.2, ellipsoid([0, 0, 0], [1.1, 0.62, 0.5]), ellipsoid([-1.05, -0.2, 0], [0.7, 0.4, 0.4]), ellipsoid([1.1, -0.18, 0], [0.8, 0.44, 0.4])), { from: [-2, -0.8, -0.7], to: [2.1, 0.8, 0.7] }, 0.09), { kind: 'plain', color: '#FFFFFF', rough: 0.95, soft: 0.45 }, [x, y, z], [0, 0, 0], k));

  // The swings: a frame with room for two.
  const top = 2.95;
  const [sx, sz, half] = [14.95, -2.35, 1.35];
  for (const s of [-1, 1]) for (const f of [-1, 1]) world.add(bar([sx + s * (half + 0.2), top, sz], [sx + s * (half + 0.42), 0, sz + f * 0.95], 0.06, BLUE));
  world.add(bar([sx - half - 0.3, top, sz], [sx + half + 0.3, top, sz], 0.07, BLUE));
  const swings = [0, 1].map((i) => {
    const it = live(`balanco-${i}`, [sx - 0.66 + i * 1.32, top, sz]);
    for (const s of [-1, 1]) it.add(bar([s * 0.3, 0, 0], [s * 0.3, -2.25, 0], 0.016, plain('#E9EFF0', 0.5), 8));
    it.add(piece(fine(block(0.74, 0.075, 0.32, 0.03, 3), 0.2), i ? cloth('#2E9E4F') : cloth('#FF7A2A'), [0, -2.28, 0]));
    return it;
  });

  // The slide: a small tower with a roof, a ladder, and the ramp.
  const [px, pz] = [SLIDE.x - 0.58, SLIDE.z];
  const deck = 1.16;
  for (const s of [-1, 1]) for (const f of [-1, 1]) world.add(piece(fine(block(0.13, 3.35, 0.13, 0.03, 2), 0.3), PINE, [px + s * deck / 2, 1.68, pz + f * 0.62]));
  world.add(piece(fine(block(deck + 0.2, 0.12, 1.4, 0.03, 2), 0.3), PINE, [px, SLIDE.top - 0.06, pz]));
  for (const f of [-1, 1]) world.add(piece(fine(block(deck, 1.12, 0.06, 0.02, 2), 0.25), AQUA, [px, SLIDE.top + 0.16, pz + f * 0.62]));
  const slope = Math.atan2(0.72, 0.85);
  for (const s of [-1, 1]) world.add(piece(fine(block(1.17, 0.07, 1.62, 0.02, 2), 0.3), BLUE, [px + s * 0.4, 3.62, pz], [0, 0, -s * slope]));
  for (const f of [-1, 1]) world.add(bar([px - deck / 2 - 0.75, 0, pz + f * 0.34], [px - deck / 2 - 0.02, SLIDE.top + 0.5, pz + f * 0.34], 0.045, WHITE));
  for (let i = 1; i < 5; i++) { const t = (i * 0.38) / (SLIDE.top + 0.5); world.add(bar([px - deck / 2 - 0.75 + 0.73 * t, i * 0.38, pz - 0.34], [px - deck / 2 - 0.75 + 0.73 * t, i * 0.38, pz + 0.34], 0.04, PINE)); }
  const steps = Array.from({ length: 15 }, (_, i) => slideAt(i / 14));
  const under = new Shape([...steps.map((p) => new Vector2(p.x, p.y)), ...steps.slice().reverse().map((p) => new Vector2(p.x, p.y - 0.06))]);
  world.add(piece(fine(slab(under, 0.86, 0.01, 1), 0.2), WHITE, [0, 0, pz - 0.43]));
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
  world.add(piece(fine(new PlaneGeometry(2.4, 1.8, 8, 6).rotateX(-Q), 0.2), sand, [bx, 0.2, bz]));
  for (const [dx, dz, r, h] of [[-0.45, -0.2, 0.3, 0.42], [0.05, -0.35, 0.22, 0.3], [-0.85, -0.45, 0.2, 0.28]]) world.add(piece(rod(r, h, 24, r * 0.8), sand, [bx + dx, 0.2 + h / 2, bz + dz]));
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
  const points: P3[] = [[0.34, 0.62, -1.7], [0.5, 0.3, -1.72], [0.75, 0.06, -1.75], [2.4, 0.05, -1.95], [5, 0.05, -2.1], [7.6, 0.05, -1.7], [9.6, 0.05, -0.75], [11.4, 0.05, 0.35]];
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
