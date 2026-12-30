import { BoxGeometry, Color, CylinderGeometry, type Group, PlaneGeometry, RingGeometry, Shape } from 'three';
import { SCREEN_FLOOR as F } from '../../src/app/domain/journey.ts';
import { COUCH, GIGS, REACH } from '../../src/world/acts/gigs.ts';
import { JO, RATINHO } from '../../src/world/acts/hosts.ts';
import type { Look } from '../../src/world/look.ts';
import { stand } from '../cast/guests.ts';
import { plain } from '../cast/people.ts';
import { waiters } from '../cast/shows.ts';
import { Q, lamp, metal, movingHead, truss, wood, word } from '../kit.ts';
import { peg } from '../props.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { ball, block, fine, group, hoop, hose, outline, painted, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import type { Place } from './programs.ts';

/** Three programs with a public: the couch of the Jô, the bar of the Ratinho, and the marathon of the Teleton. No mark of a channel is here. */
const DARK = plain('#17181C', 0.45);
const STEEL = metal('#C2C7D0', 0.3);
const chip = (w: number, h: number, d: number): BoxGeometry => new BoxGeometry(w, h, d);
/** Goes from one colour to the next one, up the wall. */
const rise = (stops: readonly (readonly [number, string])[]) => {
  const [a, b] = [new Color(), new Color()];
  return (v: number, out: Color): Color => {
    const i = Math.max(0, Math.min(stops.length - 2, stops.findIndex(([at]) => at > v) - 1));
    const t = Math.min(1, Math.max(0, (v - stops[i][0]) / (stops[i + 1][0] - stops[i][0])));
    return out.copy(a.setStyle(stops[i][1], '')).lerp(b.setStyle(stops[i + 1][1], ''), t);
  };
};
/** A piece of a ring that lies flat, or stands up when `up` says how high it is. */
const arc = (r0: number, r1: number, from: number, to: number, steps = 40): RingGeometry => new RingGeometry(r0, r1, steps, 1, from, to - from);

export function lateNight({ world, rnd, screen, shine }: Place): void {
  const x = screen('jo', { skin: plain('#20242B', 0.35), bezel: '#C9CCD2', back: plain('#0B1330', 0.9), floor: { ...plain('#15171E', 0.14), coat: 1 } });
  const back = -3.32;
  // The city at night, from far above: a low glow, and three rows of buildings with their windows on.
  const night = rise([[0.2, '#3B3A6B'], [0.9, '#23305F'], [2.0, '#111C45'], [4, '#0A1130']]);
  world.add(piece(painted(fine(new PlaneGeometry(8.3, 4.6), 0.3), (_x, y, _z, _i, out) => night(y + 2.3, out)), lamp('#18224C', 0.62, { rough: 0.9 }), [x, F + 2.2, back]));
  for (const [row, [low, high, tone, z]] of ([[1.5, 2.7, '#141E45', 0.05], [1.05, 2.0, '#101938', 0.13], [0.7, 1.35, '#0C132B', 0.21]] as const).entries()) for (let u = x - 4.1 + row * 0.13; u < x + 4.05;) {
    const [w, h] = [0.24 + rnd() * 0.3, low + rnd() * (high - low)];
    world.add(piece(chip(w - 0.02, h, 0.06), plain(tone, 0.85), [u + w / 2, F + h / 2, back + z]));
    const [nx, ny] = [Math.max(2, Math.round(w / 0.085)), Math.floor((h - 0.55) / 0.12)];
    for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) if (rnd() > 0.7) world.add(piece(new PlaneGeometry(0.024, 0.038), lamp(['#FFD98A', '#FFE9C0', '#FFC36A', '#BFD6FF'][Math.floor(rnd() * 4)], 0.5 + rnd() * 0.75, rnd() > 0.93 ? { react: 'led', phase: rnd() } : {}), [u + ((i + 0.5) / nx) * w, F + 0.6 + k * 0.12, back + z + 0.034]));
    u += w;
  }
  // In front of it, the beams of steel of the studio, in triangles from wall to wall.
  const beam = plain('#5F6A80', 0.4, { coat: 0.4 });
  const bar = (a: readonly [number, number], b: readonly [number, number], t: number, z: number, look: Look = beam) => {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    world.add(piece(fine(block(Math.hypot(dx, dy), t, t, 0.015, 1), 0.5), look, [x + (a[0] + b[0]) / 2, F + (a[1] + b[1]) / 2, z], [0, 0, Math.atan2(dy, dx)]));
  };
  for (let i = 0; i < 4; i++) { const u = -4.6 + i * 2.35; bar([u, 0], [u + 1.175, 4.2], 0.1, -2.98); bar([u + 1.175, 4.2], [u + 2.35, 0], 0.1, -2.98); }
  bar([-4.2, 2.62], [4.2, 2.62], 0.085, -2.94); bar([-4.2, 0.5], [4.2, 0.5], 0.07, -2.94);
  // The low stage, with an edge of steel.
  const [cx, cz] = [x + 0.3, -2.6];
  world.add(piece(fine(new CylinderGeometry(3.3, 3.3, 0.05, 64), 0.4), plain('#20222B', 0.16, { coat: 1 }), [cx, F + 0.005, cz], [0, 0, 0], [1, 1, 0.5]), piece(hoop(3.3, 0.018, 96), STEEL, [cx, F + 0.022, cz], [Q, 0, 0], [1, 0.5, 1]));

  // The couch: caramel leather, low, on legs of steel. It ends beside the desk.
  const { x: sx, z: sz, seat } = { x: x - 0.9, z: -1.8, seat: COUCH.seat };
  const hide = plain('#B07A45', 0.42, { coat: 0.25 });
  // Not deep: who sits on it is small, and the knees have to go over its edge.
  const [w, deep] = [2.55, 0.66];
  for (const s of [-1, 0, 1]) {
    world.add(piece(fine(block(w / 3 - 0.02, 0.2, deep, 0.07, 4), 0.35), hide, [sx + (s * w) / 3, F + seat - 0.1, sz]));
    world.add(piece(fine(block(w / 3 - 0.02, 0.5, 0.2, 0.08, 4), 0.35), hide, [sx + (s * w) / 3, F + seat + 0.22, sz - 0.27], [-0.16, 0, 0]));
  }
  world.add(piece(fine(block(w + 0.02, 0.09, deep - 0.06, 0.02, 1), 0.5), DARK, [sx, F + seat - 0.235, sz]));
  world.add(piece(fine(block(0.15, 0.36, deep, 0.07, 4), 0.35), hide, [sx - w / 2 - 0.06, F + seat + 0.06, sz]));
  for (const s of [-1, 1]) for (const d of [-0.24, 0.24]) world.add(piece(rod(0.02, seat - 0.24, 12), STEEL, [sx + s * (w / 2 - 0.12), F + (seat - 0.24) / 2, sz + d]));

  // The desk goes around the host: dark wood with varnish, bands of steel, and a top that shines.
  const [dx, dz, R, half] = [JO.x + 0.04, JO.z - 0.55, 1.62, 0.92];
  const mahogany = wood('#5E2A16', '#33140A', 'x', 3, { rough: 0.24, coat: 1 });
  const curve = (r: number, h: number, look: Look, y: number, spread = half) => world.add(piece(new CylinderGeometry(r, r, h, 44, 2, true, -spread, spread * 2), look, [dx, F + y, dz]));
  curve(R - 0.1, 0.7, mahogany, 0.4);
  for (const y of [0.13, 0.4, 0.67]) curve(R - 0.088, 0.035, STEEL, y);
  curve(R - 0.13, 0.08, DARK, 0.04);
  const top = new Shape();
  top.absarc(0, 0, R, Q - half - 0.05, Q + half + 0.05, false);
  top.absarc(0, 0, 0.9, Q + half + 0.05, Q - half - 0.05, true);
  world.add(piece(fine(slab(top, 0.055, 0.012, 2, 40), 0.3).rotateX(-Q).rotateY(Math.PI), wood('#6E3219', '#42190C', 'x', 3, { rough: 0.18, coat: 1 }), [dx, F + 0.79, dz], [0, Math.PI, 0]));
  curve(R + 0.004, 0.05, STEEL, 0.79, half + 0.05);
  for (const s of [-1, 1]) world.add(piece(fine(block(0.6, 0.74, 0.05, 0.015, 1), 0.4), mahogany, [dx + Math.sin(s * half) * 1.2, F + 0.39, dz + Math.cos(half) * 1.2], [0, s * half + Q, 0]));
  // Two mugs of steel, some paper, a pen and the microphone of the desk.
  const mug = (u: number, z: number, side: number) => world.add(piece(rod(0.056, 0.13, 24, 0.052), metal('#D2D5DB', 0.22), [u, F + 0.885, z]), piece(rod(0.047, 0.012, 20), plain('#2A170E', 0.3), [u, F + 0.947, z]), piece(hoop(0.036, 0.009, 18), metal('#D2D5DB', 0.22), [u + side * 0.066, F + 0.885, z]), piece(ball(0.022, 12), plain('#E8B53A', 0.35), [u, F + 0.885, z + 0.051], [0, 0, 0], [1, 1, 0.25]));
  mug(JO.x - 0.72, -1.93, -1); mug(JO.x + 0.62, -1.88, 1);
  world.add(piece(block(0.24, 0.008, 0.32, 0.002, 1), plain('#F6F4EC', 0.7), [JO.x + 0.3, F + 0.824, -1.86], [0, -0.2, 0]), piece(rod(0.009, 0.2, 8), DARK, [JO.x + 0.33, F + 0.835, -1.8], [Q, 0, 0.7]));
  world.add(piece(pill(0.06, 0.02, 0.4, 20), DARK, [JO.x - 0.36, F + 0.82, -1.7]), piece(hose([[JO.x - 0.36, F + 0.83, -1.7], [JO.x - 0.35, F + 0.95, -1.73], [JO.x - 0.31, F + 1.04, -1.83]], 0.009, 16, 8), DARK), piece(pill(0.024, 0.07, 0.5, 14), DARK, [JO.x - 0.3, F + 1.05, -1.86], [-1.0, 0, -0.3]));
  // The tall chair of who asks the questions.
  world.add(piece(fine(block(0.76, 0.98, 0.16, 0.08, 4), 0.3), plain('#1A1B20', 0.4, { coat: 0.3 }), [JO.x, F + 0.98, JO.z - 0.34], [-0.08, 0, 0]), piece(fine(block(0.7, 0.14, 0.62, 0.06, 3), 0.3), plain('#1A1B20', 0.4, { coat: 0.3 }), [JO.x, F + 0.5, JO.z]));
  shine(x - 1.6, 3.9, 0.6, '#FFD3A0', 7.5, 0.5); shine(JO.x + 0.4, 3.7, 0.4, '#FFE0BC', 6, 0.5); shine(JO.x - 0.2, 2.4, -0.7, '#FFE4C8', 1.7, 0.4); shine(x - 0.8, 2.2, 0.9, '#FFEBDA', 2.0, 0.5); shine(x - 0.6, 2.9, -2.7, '#4D6FD9', 3.0, 0.5); shine(x + 3, 2.9, -2.7, '#4D6FD9', 2.0, 0.5);
}

/** Bottles of a bar, each one with its own shape and colour. */
function bottles(world: Group, from: number, to: number, y: number, z: number, rnd: () => number): void {
  const tones = ['#2F8F4E', '#C98A2B', '#B3202B', '#E9E3D2', '#3E6FC9', '#7A3B1E', '#D9B23A', '#4BA3A0'];
  for (let u = from; u < to; u += 0.105 + rnd() * 0.05) {
    const [h, r] = [0.17 + rnd() * 0.12, 0.03 + rnd() * 0.012];
    const look = plain(tones[Math.floor(rnd() * tones.length)], 0.16, { coat: 0.8 });
    if (rnd() > 0.82) { world.add(piece(rod(0.034, 0.1, 8, 0.042), plain('#EAF2F6', 0.1, { coat: 1 }), [u, y + 0.05, z])); continue; }
    world.add(piece(rod(r, h, 9), look, [u, y + h / 2, z]), piece(rod(r, 0.05, 9, r * 0.35), look, [u, y + h + 0.025, z]), piece(rod(r * 0.35, 0.08, 7), look, [u, y + h + 0.09, z]));
    if (rnd() > 0.4) world.add(piece(chip(r * 1.5, h * 0.36, 0.006), plain('#F3EBD6', 0.7), [u, y + h * 0.45, z + r]));
  }
}
/** A chair of a café: a frame of bent brass, with a round back of straw. */
function bistro(turn: number): Group {
  const it = group();
  const [brass, straw] = [metal('#C9973E', 0.35), wood('#D9A24A', '#A86E24', 'y', 9, { rough: 0.6 })];
  it.add(piece(pill(0.2, 0.05, 0.4, 24), straw, [0, 0.43, 0]), piece(hoop(0.2, 0.012, 26), brass, [0, 0.46, 0], [Q, 0, 0]));
  it.add(piece(hose([[-0.17, 0.44, -0.12], [-0.19, 0.72, -0.18], [-0.12, 0.9, -0.21], [0, 0.95, -0.22], [0.12, 0.9, -0.21], [0.19, 0.72, -0.18], [0.17, 0.44, -0.12]], 0.013, 40, 8), brass), piece(fine(slab(outline([[-0.16, 0.52], [-0.165, 0.74], [-0.1, 0.87], [0, 0.915], [0.1, 0.87], [0.165, 0.74], [0.16, 0.52], [0, 0.49]], 40), 0.02, 0.006, 1), 0.3), straw, [0, 0, -0.185], [-0.13, 0, 0]));
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]] as const) it.add(piece(hose([[sx * 0.13, 0.42, sz * 0.12], [sx * 0.19, 0, sz * 0.18]], 0.012, 6, 7), brass));
  it.rotation.y = turn;
  return it;
}

export function bar({ world, rnd, screen, shine }: Place): void {
  const x = screen('ratinho', { skin: plain('#C8342F', 0.38), bezel: '#F2C63C', back: plain('#22357C', 0.8), floor: { ...plain('#D5DAE8', 0.2), coat: 0.7 }, trim: '#F2C63C' });
  const back = -3.3;
  const inside = (u: number, z: number) => Math.abs(u) < 4.05 && z > back - 0.1 && z < 1.32;
  // The floor of tiles, laid in diagonal: pale ones, blue ones, and some of the colour of coffee with milk.
  const t = 0.62;
  const [blue, coffee] = [plain('#7C8FBE', 0.2, { coat: 0.7 }), plain('#B79A7E', 0.24, { coat: 0.7 })];
  for (let i = -16; i < 17; i++) for (let k = -16; k < 17; k++) {
    if ((i + k) % 2) continue;
    const [u, z] = [((i - k) * t) / Math.SQRT2, -1 + ((i + k) * t) / Math.SQRT2 / 1];
    if (inside(u, z)) world.add(piece(new PlaneGeometry(t, t).rotateX(-Q).rotateY(Q / 2), (i & 1) === 0 ? blue : coffee, [x + u, F + 0.004, z]));
  }
  // The bar: a wall of lit shelves full of bottles, with a counter in front of it.
  const [b0, b1] = [x - 2.3, x + 1.75];
  const mid = (b0 + b1) / 2;
  const long = b1 - b0;
  const oak = wood('#8A4A22', '#5A2C12', 'x', 2.4, { coat: 0.4 });
  world.add(piece(fine(block(long, 1.75, 0.06, 0.01, 1), 0.3), lamp('#FFC45A', 0.95), [mid, F + 1.78, back + 0.04]));
  for (const y of [1.02, 1.55, 2.08]) { world.add(piece(fine(block(long, 0.035, 0.24, 0.008, 1), 0.4), plain('#F4EFE0', 0.3), [mid, F + y, back + 0.18]), piece(fine(chip(long, 0.012, 0.012), 0.5), lamp('#FFF0C8', 2.2), [mid, F + y - 0.022, back + 0.3])); bottles(world, b0 + 0.12, b1 - 0.1, F + y + 0.018, back + 0.19, rnd); }
  for (let i = 0; i < 4; i++) world.add(piece(fine(block(0.09, 1.9, 0.3, 0.02, 2), 0.4), oak, [b0 + (i * long) / 3, F + 1.78, back + 0.17]));
  // The sign, in letters of this site, with a bulb after the other around it.
  const sign = group([mid + 0.3, F + 2.72, back + 0.36]);
  const name = word('BOTECO DO RATINHO', 0.36, plain('#FFF3D6', 0.4), { wdth: 92, depth: 0.08, gap: 0.03 });
  const wide = name.userData['width'] as number;
  name.position.set(0, 0.2, 0.06);
  sign.add(piece(fine(block(wide + 0.55, 0.76, 0.12, 0.08, 3), 0.35), plain('#B3202B', 0.4, { coat: 0.4 }), [0, 0.33, 0]), piece(fine(block(wide + 0.68, 0.89, 0.08, 0.1, 3), 0.35), plain('#F2C63C', 0.35), [0, 0.33, -0.03]), name);
  const [hw, hh] = [(wide + 0.62) / 2, 0.41];
  const n = 34;
  for (let i = 0; i < n; i++) {
    let s = (i / n) * 4 * (hw + hh);
    const p: P3 = s < 2 * hw ? [-hw + s, hh, 0] : (s -= 2 * hw) < 2 * hh ? [hw, hh - s, 0] : (s -= 2 * hh) < 2 * hw ? [hw - s, -hh, 0] : [-hw, -hh + s - 2 * hw, 0];
    sign.add(piece(ball(0.032, 8), lamp('#FFE9B8', 2.8, { react: 'chase', phase: i / n }), [p[0], 0.33 + p[1], 0.05]));
  }
  world.add(sign);
  // The counter: a pale top, yellow light in its panels, and one end of violet.
  const cz = -2.42;
  world.add(piece(fine(block(long + 0.2, 0.08, 0.6, 0.03, 3), 0.3), plain('#F7F3E8', 0.22, { coat: 0.8 }), [mid, F + 1.0, cz]), piece(fine(block(long, 0.96, 0.44, 0.02, 1), 0.4), plain('#5B3FC0', 0.4), [mid, F + 0.48, cz]));
  for (let i = 0; i < 6; i++) { const pw = long / 6; world.add(piece(fine(block(pw - 0.08, 0.72, 0.03, 0.03, 2), 0.3), i === 0 || i === 5 ? lamp('#7A5BFF', 0.8) : lamp('#FFD23A', 0.9), [b0 + pw * (i + 0.5), F + 0.5, cz + 0.225])); }
  world.add(piece(fine(rod(0.022, long, 12), 0.5), metal('#C9973E', 0.3), [mid, F + 0.18, cz + 0.36], [0, 0, Q]));
  for (const u of [b0 + 0.7, b0 + 0.86, b1 - 0.62]) world.add(piece(rod(0.04, 0.13, 10, 0.05), plain('#EAF2F6', 0.1, { coat: 1 }), [u, F + 1.105, cz + 0.12]), piece(rod(0.036, 0.09, 10, 0.045), plain('#E8A531', 0.2, { coat: 1 }), [u, F + 1.09, cz + 0.12]));
  for (const [i, it] of waiters().entries()) { it.root.userData['live'] = false; it.root.position.set(i ? x + 1.18 : x - 1.92, F + 0.09, cz - 0.42); world.add(it.root); }
  // The street of houses at both sides, under a night with a moon.
  const house = (u: number, w: number, h: number, wall: string, trimmed: string, z: number) => {
    const it = group([x + u, F, back + z]);
    const trim = plain(trimmed, 0.5);
    it.add(piece(fine(block(w, h, 0.16, 0.02, 1), 0.35), plain(wall, 0.6), [0, h / 2, 0]), piece(fine(block(w + 0.1, 0.1, 0.24, 0.02, 2), 0.4), trim, [0, h, 0.02]), piece(fine(block(w + 0.04, 0.05, 0.2, 0.01, 1), 0.4), trim, [0, h * 0.52, 0.02]));
    for (const s of [-1, 1]) for (const v of [0.74]) it.add(piece(block(0.27, 0.46, 0.04, 0.02, 1), trim, [s * w * 0.24, h * v, 0.08]), piece(block(0.2, 0.38, 0.03, 0.01, 1), lamp('#FFD98A', 1.3), [s * w * 0.24, h * v, 0.095]), piece(chip(0.012, 0.38, 0.01), trim, [s * w * 0.24, h * v, 0.115]), piece(chip(0.2, 0.012, 0.01), trim, [s * w * 0.24, h * v, 0.115]));
    it.add(piece(block(0.44, 0.98, 0.04, 0.02, 1), trim, [0, 0.5, 0.08]), piece(block(0.35, 0.88, 0.03, 0.01, 1), plain('#5A2C12', 0.5), [0, 0.46, 0.095]));
    world.add(it);
  };
  house(-3.5, 1.15, 2.55, '#3FA7B5', '#F3EFE2', 0.1); house(-2.72, 0.66, 1.95, '#E2703A', '#F3EFE2', 0.24);
  house(3.62, 1.2, 2.65, '#E3B23C', '#F3EFE2', 0.1); house(2.42, 1.1, 2.2, '#C24D6B', '#F3EFE2', 0.06);
  world.add(piece(ball(0.3, 26), lamp('#FFF4D6', 1.1), [x + 3.1, F + 3.28, back + 0.05], [0, 0, 0], [1, 1, 0.3]));
  // A lamp of the street at the right, and tables with their chairs.
  const post = group([x + 3.15, F, -1.75]);
  post.add(piece(rod(0.03, 1.9, 10), DARK, [0, 0.95, 0]), piece(rod(0.1, 0.12, 14, 0.05), DARK, [0, 0.06, 0]), piece(rod(0.07, 0.24, 6, 0.11), lamp('#FFE3A6', 2.6), [0, 2.02, 0]), piece(rod(0.13, 0.08, 6, 0.02), DARK, [0, 2.18, 0]));
  world.add(post);
  for (const [u, z] of [[-3.05, -1.35], [2.55, -1.55]] as const) {
    const table = group([x + u, F, z]);
    table.add(piece(pill(0.33, 0.035, 0.4, 32), plain('#F7F3E8', 0.2, { coat: 0.8 }), [0, 0.68, 0]), piece(rod(0.022, 0.66, 10), DARK, [0, 0.34, 0]), piece(pill(0.2, 0.03, 0.4, 24), DARK, [0, 0, 0]), piece(rod(0.036, 0.11, 10, 0.044), plain('#E8A531', 0.2, { coat: 1 }), [0.1, 0.77, 0.06]), piece(rod(0.09, 0.02, 16), plain('#D8322A', 0.4), [-0.1, 0.725, -0.04]));
    world.add(table);
    for (const a of [-1.0, 1.0]) { const c = bistro(-a); c.position.set(x + u + Math.sin(a) * 0.62 * (a > 0 ? 1 : 1), F, z - 0.16); world.add(c); }
  }
  shine(x - 1.4, 4.1, 1.0, '#FFF0D8', 12, 0.6); shine(x + 1.6, 4.1, 1.0, '#FFF3E2', 12, 0.6); shine(RATINHO.x, 2.6, 0.9, '#FFF6EC', 1.7, 0.4); shine(x - 0.2, 2.3, 1.42, '#FFF0E4', 1.5, 0.5); shine(mid, 2.6, -2.5, '#FFC25A', 3.4, 0.4); shine(x - 3.4, 2.2, -2.2, '#6A8BFF', 1.8); shine(x + 3.4, 2.4, -2.2, '#FFD28A', 1.8);
}

/** A triangle with round corners and a point to the right, one inside the other, as the badge of the marathon. */
const pebble = (r: number, dx = 0, dy = 0): Shape => outline([[-0.62, 0.86], [0.2, 0.74], [0.92, 0.3], [0.96, -0.1], [0.34, -0.7], [-0.28, -0.96], [-0.66, -0.72], [-0.84, 0.0]].map(([u, v]): [number, number] => [u * r + dx, v * r + dy]), 90);

export function marathon({ world, rnd, screen, shine }: Place): void {
  const x = screen('teleton', { skin: plain('#5B1E9C', 0.3), bezel: '#FF9A1F', back: plain('#3A0F6E', 0.7), floor: { ...plain('#3B1572', 0.12), coat: 1 }, trim: '#FF9A1F' });
  const back = -3.3;
  // A wall of violet light that gets pink towards the floor.
  const tone = rise([[0, '#C42A9A'], [0.9, '#8E27B4'], [2.2, '#5F1FA6'], [4.4, '#3C1486']]);
  world.add(piece(painted(fine(new PlaneGeometry(8.3, 4.7), 0.25), (_x, y, _z, _i, out) => tone(y + 2.35, out)), lamp('#5A1FA0', 0.72, { rough: 0.35 }), [x, F + 2.3, back]));
  // Ribbons that cross it, and the big coloured loops of the two sides.
  const ribbon = (points: P3[], r: number, look: Look) => world.add(piece(hose(points.map(([u, v, z]): P3 => [x + u, F + v, z]), r, 90, 8), look));
  const white = lamp('#FFFFFF', 0.85);
  ribbon([[-4.1, 0.5, -3.2], [-2.6, 1.5, -3.14], [-1.6, 3.0, -3.16], [-0.2, 3.95, -3.2]], 0.028, lamp('#E36BFF', 1.1));
  ribbon([[4.1, 0.7, -3.2], [2.7, 1.45, -3.14], [1.9, 2.8, -3.16], [1.3, 4.0, -3.2]], 0.028, lamp('#E36BFF', 1.1));
  for (const [s, inner, outer] of [[-1, '#F6C21C', '#59B947'], [1, '#59B947', '#F7941E']] as const) {
    const it = group([x + s * 3.62 + 0.1, F + 1.62, -2.75]);
    it.rotation.set(0, -s * 0.5, s * 0.22);
    for (const [r, z, look] of [[1.18, 0, plain('#F7F5FA', 0.25, { coat: 0.6 })], [1.01, 0.05, plain(outer, 0.35, { coat: 0.4 })], [0.73, 0.1, plain('#F7F5FA', 0.25, { coat: 0.6 })], [0.6, 0.15, plain(inner, 0.35, { coat: 0.4 })]] as const) it.add(piece(fine(slab(pebble(r * (s < 0 ? 1 : 1)), 0.09, 0.02, 1, 10), 0.4), look, [0, 0, z], [0, s > 0 ? 0 : 0, s > 0 ? 2.6 : 0]));
    world.add(it);
  }
  // The name of the marathon, that has to be read from far away, and its badge over it.
  const text = word('teleton', 1.12, lamp('#FFFFFF', 0.55), { wdth: 108, wght: 800, depth: 0.16, gap: 0.05 });
  const wide = text.userData['width'] as number;
  text.scale.setScalar(3.95 / wide);
  text.position.set(x + 0.33, F + 1.78, back + 0.3);
  world.add(text);
  const badge = group([x + 0.36, F + 3.32, back + 0.24]);
  for (const [r, z, look] of [[0.74, 0, plain('#FF9A1F', 0.3, { coat: 0.5 })], [0.64, 0.05, plain('#E3246E', 0.3, { coat: 0.5 })], [0.53, 0.1, plain('#6A1FB4', 0.3, { coat: 0.5 })]] as const) badge.add(piece(fine(slab(pebble(r), 0.08, 0.02, 1, 10), 0.35), look, [0, 0, z]));
  const letters = word('AACD', 0.25, lamp('#FFFFFF', 0.55), { wdth: 100, depth: 0.05, gap: 0.015 });
  letters.position.set(-0.02, -0.1, 0.19);
  badge.add(letters);
  world.add(badge);
  // Three screens hang from the grid: the years in which the two of them were there.
  for (const [i, year] of ['2013', '2014', '2015'].entries()) {
    const it = group([x + [-1.42, 2.1, 3.34][i], F + [3.38, 3.36, 3.08][i], -2.55]);
    it.rotation.set(0.12, [0.12, -0.14, -0.24][i], 0);
    const digits = word(year, 0.29, lamp('#FFFFFF', 0.7), { wdth: 78, depth: 0.03, gap: 0.025 });
    digits.position.set(0, -0.105, 0.06);
    it.add(piece(fine(block(1.16, 0.62, 0.08, 0.05, 2), 0.35), DARK), piece(fine(block(1.06, 0.52, 0.03, 0.03, 2), 0.3), lamp(['#E3246E', '#FF9A1F', '#59B947'][i], 0.55), [0, 0, 0.04]), digits);
    for (const s of [-1, 1]) it.add(piece(rod(0.012, 1.4, 6), DARK, [s * 0.42, 0.98, 0]));
    world.add(it);
  }
  // Who answers the telephones, behind two round desks.
  for (const s of [-1, 1]) {
    const it = group([x + s * 3.0, F, -1.72]);
    it.rotation.y = -s * 0.42;
    const [front, line] = [plain('#F7F5FA', 0.22, { coat: 0.8 }), lamp('#FF9A1F', 1.6)];
    it.add(piece(new CylinderGeometry(1.5, 1.5, 0.66, 30, 2, true, -0.62, 1.24), front, [0, 0.33, -1.06]), piece(new CylinderGeometry(1.512, 1.512, 0.035, 30, 1, true, -0.6, 1.2), line, [0, 0.16, -1.06]), piece(new CylinderGeometry(1.512, 1.512, 0.035, 30, 1, true, -0.6, 1.2), lamp('#E3246E', 1.6), [0, 0.5, -1.06]));
    it.add(piece(arc(1.12, 1.56, Q - 0.64, Q + 0.64, 30).rotateX(-Q).rotateY(Math.PI), front, [0, 0.665, -1.06], [0, 0, 0]));
    for (let i = 0; i < 3; i++) {
      const a = (i - 1) * 0.38;
      const [px, pz] = [Math.sin(a) * 1.0, Math.cos(a) * 1.0 - 1.06];
      const who = peg([px, 0.42, pz - 0.08], ['#F6C21C', '#E3246E', '#59B947'][(i + (s > 0 ? 1 : 0)) % 3], 1.02, rnd(), ['#E9AE86', '#8D5A3C', '#C98A62'][(i + (s > 0 ? 2 : 0)) % 3], ['#2A1A14', '#1B1614', '#8A5A30'][i]);
      // The headset: an arch, a pad, and the little arm to the mouth.
      who.add(piece(hoop(0.128, 0.011, 24), DARK, [0, 0.45, 0]), piece(pill(0.035, 0.025, 0.4, 12), DARK, [0.125, 0.43, 0], [0, 0, Q]), piece(hose([[0.128, 0.42, 0.02], [0.1, 0.37, 0.09], [0.04, 0.36, 0.125]], 0.007, 10, 6), DARK));
      it.add(who);
      const phone = group([Math.sin(a) * 1.36, 0.67, Math.cos(a) * 1.36 - 1.06]);
      phone.rotation.y = a;
      const red = plain('#E3246E', 0.3, { coat: 0.6 });
      phone.add(piece(block(0.17, 0.05, 0.15, 0.02, 2), red, [0, 0.025, 0]), piece(rod(0.04, 0.014, 16), front, [0, 0.056, 0.02], [0.2, 0, 0]), piece(hose([[-0.1, 0.075, -0.03], [-0.07, 0.1, -0.03], [0.07, 0.1, -0.03], [0.1, 0.075, -0.03]], 0.017, 16, 8), red));
      it.add(phone);
    }
    world.add(it);
  }
  // The floor: a disc of glass with a net of light, and white curves that cross each other.
  const net = lamp('#C9A6FF', 0.7);
  const lines: [number, number, number, number][] = [];
  for (let i = -4; i <= 4; i++) for (const a of [0, Math.PI / 3, -Math.PI / 3]) { const d = i * 0.62; const h = Math.sqrt(Math.max(0, 1.98 ** 2 - d * d)); if (h > 0.2) lines.push([a, d, h, 0]); }
  const disc = group([x + 0.33, F + 0.006, -0.42]);
  disc.add(piece(fine(new RingGeometry(0, 2.02, 60, 6).rotateX(-Q), 0.3), plain('#22104A', 0.1, { coat: 1 })), piece(arc(2.02, 2.12, 0, Math.PI * 2, 80).rotateX(-Q), lamp('#FF6BD0', 1.5), [0, 0.002, 0]));
  for (const [a, d, h] of lines) disc.add(piece(new PlaneGeometry(h * 2, 0.022).rotateX(-Q), net, [-Math.sin(a) * d, 0.003, -Math.cos(a) * d], [0, a, 0]));
  disc.scale.z = 0.78;
  world.add(disc);
  for (const [u, z, r, from, to] of [[-3.4, 0.5, 1.5, -1.3, 1.5], [3.9, 0.7, 1.6, 1.7, 4.4], [-2.4, -2.6, 1.4, 3.6, 5.9]] as const) world.add(piece(arc(r, r + 0.07, from, to).rotateX(-Q), lamp('#FFFFFF', 0.7), [x + u, F + 0.009, z]));
  // Lights on a truss, and the two microphones.
  world.add(truss(x - 4, x + 4, F + 4.05, -2.2));
  for (const u of [-3.4, 3.35]) world.add(movingHead([x + u, F, -0.55], u > 0 ? 0.22 : -0.22, '#FF7AD9'));
  for (const { x: u, z, mic } of [GIGS.teleton.gui, GIGS.teleton.rafa]) { const it = stand(0.94, 0.1); it.position.set(u + mic, F, z + REACH); world.add(it); }
  shine(x - 1.4, 4.0, 1.1, '#FFF4FA', 11, 0.6); shine(x + 1.7, 4.0, 1.1, '#FFF6EE', 11, 0.6); shine(x + 0.3, 2.3, 1.42, '#FFF0EC', 1.7, 0.5); shine(x + 0.3, 2.4, -2.6, '#C24BFF', 3.2, 0.5); shine(x - 3.2, 1.6, -0.9, '#FF8AD8', 1.4); shine(x + 3.2, 1.6, -0.9, '#FFB067', 1.4);
}
