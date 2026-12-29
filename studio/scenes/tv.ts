import { Color, Group, type Object3D, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { INPUT, LIFT, PARTS, PILES, PLATE, SCREENS, SCREEN_FLOOR, YEARS as track } from '../../src/app/domain/journey.ts';
import { GIGS, REACH } from '../../src/world/acts/gigs.ts';
import { RAUL } from '../../src/world/acts/raul.ts';
import type { Look } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { dalmatian, golden } from '../cast/dog.ts';
import { band, jo, ratinho, raulDuo, stand } from '../cast/guests.ts';
import { filmDuo, murilo, producer, ronnie, studioDuo, todoDuo, twins } from '../cast/hosts.ts';
import { amplifier } from '../cast/instruments.ts';
import { plain } from '../cast/people.ts';
import { joDuo, joStands, ratinhoDuo, teletonDuo } from '../cast/shows.ts';
import { DUO, coverDuo, dressed } from '../cast/wardrobe.ts';
import { Q, type TvTones, cable, cableOn, floor, giantTv, lamp, metal, movingHead, partition, plate, smallTv, spotlight, studioCamera, truss, wall, wood, word } from '../kit.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { ball, block, dice, fine, group, hoop, hose, painted, piece, pill, rod, slab, star } from '../sculpt/shapes.ts';
import { bar, lateNight, marathon } from './live.ts';
import { type Place, clip, divineComedy, recording, soap, todoSeu } from './programs.ts';

const F = SCREEN_FLOOR;
/** Where the studio starts: well before the door in its floor. */
const DOOR = -9.4;

/** The front of a converter as big as the studio, that looks to who comes: meters, knobs, and one socket in the middle. */
function machine(L: number): Group {
  const it = group([L, 0, 0]);
  it.rotation.y = -Q;
  const { y, r } = INPUT;
  const gold = metal('#E8BE62', 0.32);
  const face = new Shape([[-6.4, -0.6], [5.8, -0.6], [5.8, 9.4], [-6.4, 9.4]].map(([a, b]) => new Vector2(a, b)));
  const ringOf = (k: number, sides = 72) => Array.from({ length: sides }, (_, i) => new Vector2(Math.cos((i / sides) * Math.PI * 2) * k, y + Math.sin((i / sides) * Math.PI * 2) * k));
  face.holes.push(new Shape(ringOf(r + 0.05)) as any);
  it.add(piece(fine(slab(face, 0.3, 0.02, 1, 24), 0.4), plain('#27324F', 0.5), [0, 0, -0.16]));
  // The nut and the washer of a real socket, only much bigger.
  const nut = new Shape(ringOf((r + 0.42) / Math.cos(Math.PI / 6), 6)); nut.holes.push(new Shape(ringOf(r + 0.12)) as any);
  const washer = new Shape(ringOf(r + 1.0)); washer.holes.push(new Shape(ringOf(r + 0.1)) as any);
  it.add(piece(fine(slab(washer, 0.1, 0.03, 2, 24), 0.3), metal('#C9CCD2', 0.38), [0, 0, 0.06]), piece(fine(slab(nut, 0.42, 0.07, 3, 24), 0.25), plain('#D9A648', 0.38, { coat: 0.6 }), [0, 0, 0.32]), piece(hoop(r + 0.08, 0.1, 80), gold, [0, y, 0.56]));
  it.add(piece(hoop(r + 1.12, 0.045, 80), lamp('#FF8A2A', 4, { react: 'kick' }), [0, y, 0.06]));
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; const [bx, by] = [Math.cos(a) * (r + 1.42), y + Math.sin(a) * (r + 1.42)]; if (by > 0.1) it.add(piece(ball(0.07, 12), lamp(i % 2 ? '#FFD98A' : '#FF9A3C', 5, { react: 'chase', phase: i / 10 }), [bx, by, 0.05])); }
  const text = word('INPUT', 0.62, lamp('#FFF1DE', 2.2), { wdth: 118, depth: 0.06 });
  text.position.set(0, 5.62, 0.06);
  it.add(text, piece(fine(block(12.1, 0.07, 0.05, 0.01, 1), 0.6), gold, [-0.3, 6.6, 0.02]));
  // Two meters, with their needles already up, a ladder of lights, and rows of knobs.
  for (const s of [-1, 1]) {
    const m = group([s * 4.85, 3.5, 0.02]);
    m.add(piece(fine(block(1.75, 1.35, 0.2, 0.09, 4), 0.3), plain('#14171E', 0.35)), piece(fine(block(1.52, 1.1, 0.06, 0.05, 3), 0.3), lamp('#FFD890', 1.1), [0, 0, 0.09]), piece(block(1.52, 0.3, 0.05, 0.03, 2), plain('#14171E', 0.4), [0, -0.41, 0.115]));
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.5; m.add(piece(block(0.025, i % 2 ? 0.08 : 0.14, 0.01, 0.003, 1), plain(i > 5 ? '#D11408' : '#20242B', 0.5), [Math.sin(a) * 0.72, -0.4 + Math.cos(a) * 0.76, 0.125], [0, 0, -a])); }
    m.add(piece(block(0.022, 0.72, 0.012, 0.004, 1), plain('#D11408', 0.4), [Math.sin(0.42) * 0.36, -0.36 + Math.cos(0.42) * 0.36, 0.135], [0, 0, -0.42]), piece(ball(0.06, 14), plain('#14171E', 0.4), [0, -0.33, 0.14]));
    it.add(m);
    for (let i = 0; i < 12; i++) it.add(piece(block(0.62, 0.09, 0.05, 0.02, 2), lamp(i > 9 ? '#FF4A2A' : i > 7 ? '#FFC04D' : '#6BE08A', 3.2, { react: 'led', phase: i / 12 }), [s * 4.85, 0.5 + i * 0.165, 0.05]));
    for (let i = 0; i < 3; i++) { const knob = group([s * (3.0 + i * 1.05), 5.35 + i * 0.0, 0.05]); knob.add(piece(pill(0.3, 0.3, 0.3, 28, 0.25), plain('#14171E', 0.35), [0, 0, 0], [Q, 0, 0]), piece(rod(0.21, 0.02, 28), gold, [0, 0, 0.3], [Q, 0, 0]), piece(block(0.035, 0.2, 0.02, 0.005, 1), plain('#F3F5F2', 0.4), [Math.sin(i + s) * 0.12, Math.cos(i + s) * 0.12, 0.315], [0, 0, -(i + s)])); it.add(knob); }
  }
  for (const [bx, by] of [[-6.1, 0.4], [5.5, 0.4], [-6.1, 6.2], [5.5, 6.2]]) it.add(piece(pill(0.11, 0.07, 0.4, 18), gold, [bx, by, 0], [Q, 0, 0]));
  return it;
}

/** 2013: a studio in the dark, full of televisions that one can go into. */
export function years(id: (typeof PARTS)[number]['id']): Set3D {
  const { from, to } = PARTS.find((p) => p.id === id)!;
  /** What is in this part, and what is so close to it that its light gets here. */
  const has = (x: number) => x >= from && x < to;
  const close = (x: number) => x > from - 8 && x < to + 8;
  const world = new Group();
  world.position.x = -from;
  const rnd = dice(71);
  const L = track.length;
  const night = plain('#2B3550', 0.75);
  const ground = plain('#39435C', 0.32);
  world.add(floor(has(0) ? PLATE.x[1] - LIFT.x : from, to, ground, { cell: 0.34, near: 9.5 }), wall(has(0) ? DOOR : from, to, night, { cell: 0.9 }));
  if (has(0)) {
    // The two of them come from below, through a door in the floor: it is the lift of the theatre, that ends here.
    const [x0, x1] = PLATE.x.map((x) => x - LIFT.x);
    world.add(partition(DOOR, 1, night), floor(DOOR, x0, ground, { cell: 0.34, near: 9.5 }), floor(x0, x1, ground, { cell: 0.34, near: PLATE.z[0] }), floor(x0, x1, ground, { cell: 0.34, near: 9.5, far: PLATE.z[1] }));
    const edge = lamp('#FFD21A', 2.2);
    for (const x of [x0, x1]) world.add(piece(block(0.07, 0.02, PLATE.z[1] - PLATE.z[0] + 0.12, 0.008, 1), edge, [x, 0.006, (PLATE.z[0] + PLATE.z[1]) / 2]));
    for (const z of PLATE.z) world.add(piece(fine(block(x1 - x0 + 0.12, 0.02, 0.07, 0.008, 1), 0.5), edge, [(x0 + x1) / 2, 0.006, z]));
    const top = plate(); top.name = 'plataforma'; top.userData.live = true; world.add(top);
    const own = dice(5);
    for (let x = DOOR + 1.3; x < 0.4; x += 2.3) for (let y = 0; y < 3; y++) if (own() > 0.25) world.add(piece(fine(block(1.9, 1.9, 0.12, 0.04, 2), 0.9), plain(['#34405F', '#2F3A56', '#3A4769'][Math.floor(own() * 3)], 0.9), [x, 3.4 + y * 2.3, -6.3]));
    world.add(studioCamera().translateX(-4.6).translateZ(-2.6).rotateY(-0.7), truss(DOOR + 0.4, 0.2, 7.1, -2.2));
  }
  // Acoustic panels on the wall, and the machines of the ceiling.
  for (let x = 1.2; x < L; x += 2.3) for (let y = 0; y < 3; y++) if (rnd() > 0.25 && has(x)) world.add(piece(fine(block(1.9, 1.9, 0.12, 0.04, 2), 0.9), plain(['#34405F', '#2F3A56', '#3A4769'][Math.floor(rnd() * 3)], 0.9), [x, 3.4 + y * 2.3, -6.3]));
  world.add(truss(Math.max(0.3, from), Math.min(L - 0.3, to), 7.1, -2.2));

  // The sign that gives the beat.
  for (const x of [2.2, 55.6, 111.2].filter(has)) {
    const sign = group([x, x === 2.2 ? 4.3 : 5.4, -2.0]);
    sign.add(piece(block(2.3, 0.86, 0.26, 0.09, 4), plain('#1B1D23', 0.4)), piece(block(2.08, 0.64, 0.06, 0.05, 3), lamp('#C4150C', 1.5, { react: 'kick' }), [0, 0, 0.12]));
    const text = word('NO AR', 0.36, lamp('#FFF1DE', 3, { react: 'kick' }), { wdth: 110, depth: 0.05 });
    text.position.set(0, -0.18, 0.17);
    sign.add(text);
    for (const s of [-0.8, 0.8]) sign.add(piece(rod(0.03, 3.4, 6), metal('#5A606B'), [s, 2.1, 0]));
    world.add(sign);
  }

  const lamps: Set3D['lamps'] = [];
  const shine = (x: number, y: number, z: number, color: string, power: number, radius = 0.4) => lamps.push({ at: [x, y, z], color, power, radius });

  /** Builds a screen. If it is of another part, only its light is kept. */
  const build = (name: keyof typeof SCREENS, make: (place: Place) => void): void => {
    const [a, b] = SCREENS[name];
    if (!close(a) && !close(b)) return;
    const own = has((a + b) / 2) ? world : new Group();
    make({ world: own, rnd, shine, screen: (it, tones) => { const [c, d] = SCREENS[it]; own.add(giantTv(c, d, F, tones)); return (c + d) / 2; } });
  };
  build('estudio', recording);
  build('clipe', clip);
  build('todo', todoSeu);
  build('novela', soap);
  build('filme', divineComedy);

  // The stage of the first program, after the picture that Gui sent: pale walls, violet light, and a house that goes from blue to purple.
  build('raul', ({ world, screen }) => {
    const x = screen('raul', { skin: plain('#4A4458', 0.35), bezel: '#1E1B28', back: plain('#B4B4C6', 0.8), floor: { ...plain('#70708A', 0.2), coat: 0.6 }, trim: '#B9A6FF' });
    const { deep, house, lines } = RAUL;
    const violet = lamp('#7A1CFF', 1.15);
    const flat = (points: readonly (readonly [number, number])[], grow = 1) => { const [cx, cy] = [0.06, 1.7]; return new Shape(points.map(([u, v]) => new Vector2(x + cx + (u - cx) * grow, F + cy + (v - cy) * grow))); };
    // The bevel, and the house with its colours. A seam goes down its middle.
    world.add(piece(fine(slab(flat(house, 1.07), 0.05, 0.02, 1), 0.3), plain('#8E8EA2', 0.6), [0, 0, deep - 0.03]));
    const stops = [[0.4, '#93308F'], [1.1, '#70399A'], [1.8, '#4B48A6'], [2.5, '#3564AC'], [3.3, '#2F7ABA']] as const;
    const [low, high] = [new Color(), new Color()];
    world.add(piece(painted(fine(new ShapeGeometry(flat(house)), 0.2), (_x, y, _z, _i, out) => {
      const h = y - F;
      const i = Math.min(stops.length - 2, Math.max(0, stops.findIndex(([v]) => v > h) - 1));
      const t = Math.min(1, Math.max(0, (h - stops[i][0]) / (stops[i + 1][0] - stops[i][0])));
      return out.copy(low.setStyle(stops[i][1], '')).lerp(high.setStyle(stops[i + 1][1], ''), t);
    }), lamp('#4A2BA8', 0.5, { rough: 0.4 }), [0, 0, deep + 0.012]), piece(block(0.014, 2.42, 0.01, 0.002, 1), plain('#1A1440', 0.6), [x + 0.3, F + 1.72, deep + 0.02]));
    for (const [[ax, ay], [bx, by]] of lines) {
      const [dx, dy] = [bx - ax, by - ay];
      const [long, turn] = [Math.hypot(dx, dy), Math.atan2(dy, dx)];
      const at: P3 = [x + (ax + bx) / 2, F + (ay + by) / 2, deep + 0.04];
      world.add(piece(fine(block(long + 0.2, 0.26, 0.06, 0.02, 1), 0.4), plain('#9C9CB0', 0.5), at, [0, 0, turn]), piece(fine(block(long + 0.12, 0.15, 0.07, 0.03, 2), 0.3), violet, [at[0], at[1], at[2] + 0.03], [0, 0, turn]));
    }
    // The ledge under the house, in panels.
    for (let i = 0; i < 8; i++) world.add(piece(fine(block(0.93, 0.44, 0.3, 0.02, 2), 0.3), plain('#CDCDDA', 0.45), [x - 3.3 + i * 0.945, F + 0.22, deep + 0.2]));
    // On the floor: a fan of light in front of the house, two pale paths that open towards the public, and bars between them.
    const fan = new Shape();
    fan.absellipse(0, 0, 2.5, 1.35, 0, Math.PI, false);
    world.add(piece(fine(new ShapeGeometry(fan, 24), 0.24).rotateX(-Q), plain('#2A1150', 0.25, { coat: 0.8 }), [x + 0.05, F + 0.003, -1.6]));
    const ray = (a: readonly [number, number], b: readonly [number, number], w: number, look: Look, lift = 0.005) => {
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      world.add(piece(fine(new PlaneGeometry(Math.hypot(dx, dz), w).rotateX(-Q), 0.3), look, [x + (a[0] + b[0]) / 2, F + lift, (a[1] + b[1]) / 2], [0, -Math.atan2(dz, dx), 0]));
    };
    for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI; ray([0.05 + Math.cos(a) * 0.12, -1.6 - Math.sin(a) * 0.08], [0.05 + Math.cos(a) * 2.42, -1.6 - Math.sin(a) * 1.3], 0.05, lamp('#9A45FF', 1.3), 0.006); }
    const pale = lamp('#CFC6F4', 0.42, { rough: 0.2, coat: 0.8 });
    ray([0.05, -1.62], [-3.1, 1.36], 0.34, pale); ray([0.05, -1.62], [3.2, 1.36], 0.34, pale);
    ray([-0.3, -1.6], [-3.85, -0.35], 0.05, violet); ray([0.4, -1.6], [3.85, -0.35], 0.05, violet);
    for (const [z, w] of [[-0.75, 0.75], [-0.05, 1.7], [0.66, 2.75], [1.3, 3.9]] as const) for (const s of [-1, 1]) ray([0.05 + s * 0.1 * w, z], [0.05 + s * 0.42 * w, z], 0.07, violet);
    for (const [px, pz, w, d] of [[1.35, -0.38, 0.62, 0.3], [-2.95, 0.55, 0.9, 0.36], [2.95, 0.1, 0.7, 0.3], [-2.2, -0.55, 0.5, 0.22]] as const) world.add(piece(new PlaneGeometry(w, d).rotateX(-Q), lamp('#3FD0D8', 0.55, { rough: 0.2 }), [x + px, F + 0.007, pz], [0, px > 0 ? -0.75 : 0.75, 0]));
    // Moving lights on the floor, with their green beams.
    for (const [dx, z, lean] of [[-3.35, -2.1, -0.16], [3.0, -2.55, 0.1], [3.5, -1.85, 0.2]] as const) world.add(movingHead([x + dx, F, z], lean, '#3BE3B4'));
    // The microphones of the two.
    for (const { x: at, z, mic } of [GIGS.raul.gui, GIGS.raul.rafa]) { const it = stand(0.94, 0.1); it.position.set(at + mic, F, z + REACH); world.add(it); }
    shine(x - 1.4, 3.7, 1.0, '#FFF6F0', 10, 0.6); shine(x + 1.5, 3.7, 1.0, '#F4F1FF', 10, 0.6); shine(x - 1, 2.35, 1.42, '#FFF0E4', 1.15, 0.5); shine(x + 1, 2.35, 1.42, '#FFF0E4', 1.15, 0.5); shine(x, 2.0, -2.5, '#7A3BFF', 3.2); shine(x + 3.2, 0.9, -1.9, '#3BE3B4', 1.1); shine(x - 3.2, 0.9, -1.7, '#3BE3B4', 1.1);
  });
  build('jo', lateNight);
  build('ratinho', bar);
  build('teleton', marathon);

  // Click! An orange floor, giant letters and a sunset painted on cloth.
  const [c0, c1] = SCREENS.clique;
  const cx = (c0 + c1) / 2;
  build('clique', ({ world }) => {
    world.add(piece(fine(new PlaneGeometry(c1 - c0, 7.6).rotateX(-Q), 0.26), plain('#E98A24', 0.7), [cx, 0.012, -0.2]));
    world.add(piece(fine(new PlaneGeometry(c1 - c0, 8.4), 0.45), lamp('#F09A35', 0.42), [cx, 4.2, -5.2]));
    for (let i = 0; i < 5; i++) world.add(piece(block(c1 - c0, 0.5 + i * 0.18, 0.02, 0.005, 1), lamp(['#FFD88C', '#FFC261', '#F6A945', '#E98033', '#D9602A'][i], 0.45), [cx, 1.0 + i * 1.45, -5.17 + i * 0.004]));
    world.add(piece(rod(1.05, 0.03, 48), lamp('#FFF3C8', 2.4), [cx + 0.5, 3.0, -5.1], [Q, 0, 0]));
    const text = group([cx, 0.02, -3.5]);
    for (const [t, y, w] of [['GUI&', 1.62, 66], ['RAFA', 0, 66]] as const) { const row = word(t, 1.5, plain('#DB1E12', 0.42), { wdth: w, depth: 0.5, gap: 0.05 }); row.position.y = y; text.add(row); }
    text.scale.set(1.18, 1.12, 1);
    world.add(text);
    for (const s of [-1, 1]) { const it = amplifier(1.1, 0.9, 0.5, { skin: s > 0 ? '#2E3F4A' : '#6B4226', cloth: '#D2AF70', panel: '#D9B061' }); it.position.set(cx + s * 4.2, 0, -2.2); it.rotation.y = -s * 0.35; world.add(it); }
    for (const [dx, y, r, c] of [[-3.6, 5.2, 0.3, '#E32517'], [3.4, 5.0, 0.22, '#FFE81A'], [-1.8, 5.7, 0.16, '#FFE81A']] as const) world.add(piece(slab(star(r, r * 0.5), r * 0.3, r * 0.08), plain(c, 0.35, { coat: 0.5 }), [cx + dx, y, -1.6]), piece(rod(0.01, 4, 5), plain('#20242B', 0.8), [cx + dx, y + 2, -1.6]));
    for (const s of [-1, 1]) { const u = group([cx + s * 4.4, 0, 1.1]); u.add(piece(rod(0.025, 2.6, 8), metal(), [0, 1.3, 0]), piece(rod(0.55, 0.4, 24, 0.12), plain('#F3F5F2', 0.6), [-s * 0.16, 2.7, -0.1], [-0.6, 0, -s * 1.2])); world.add(u); }
    shine(cx, 4.8, 1.2, '#FFE2B8', 26, 0.8); shine(cx + 0.5, 3, -4.4, '#FFB45A', 5, 0.6);
  });

  // Small sets, one over another: the appearances that went by in a rush.
  const skins: Look[] = [plain('#4D6FD9', 0.4), wood('#9A5A2E', '#6B3A1B', 'x', 3), plain('#F2B63C', 0.4), plain('#2E9FA8', 0.4), plain('#F3F5F2', 0.4), plain('#C8412F', 0.4)];
  const glows = ['#6AC3FF', '#FFD98A', '#FF9CC0', '#9CE2A8', '#FFC08A', '#C9B8FF'];
  let n = 0;
  const pile = (x: number, y: number) => {
    let h = 0;
    while (h < y - 0.1) { const k = y - h > 1 ? 0.58 : y - h; const it = smallTv(1.15, k, 0.95, skins[n % 6], glows[(n * 5 + 1) % 6], rnd); it.position.set(x + (h ? 0.03 : 0), h, 0); it.rotation.y = (rnd() - 0.5) * 0.12; world.add(it); h += k; n++; }
  };
  for (const [x, y] of PILES) if (has(x)) pile(x, y);
  // More of them behind, up to the ceiling.
  for (const [from, to] of [[53.9, 57.9], [92.4, 97.4], [107.7, 116.2]].filter(([x]) => has(x))) for (let x = from; x < to; x += 1.35) { let h = 0; const top = 1.6 + rnd() * 2.6; while (h < top) { const k = 0.8 + rnd() * 0.4; const it = smallTv(1.25, k, 0.9, skins[Math.floor(rnd() * 6)], glows[Math.floor(rnd() * 6)], rnd); it.position.set(x, h, -3.6 + (rnd() - 0.5) * 0.3); it.rotation.y = (rnd() - 0.5) * 0.25; world.add(it); h += k; n++; } }
  // The magazine of August.
  const mag = group([81.35, 1.35, -1.9]);
  if (has(81.35)) {
  mag.rotation.set(-0.1, 0.15, 0.05);
  mag.add(piece(block(1.7, 2.5, 0.09, 0.02, 2), plain('#FFE14D', 0.35)), piece(block(1.5, 0.5, 0.02, 0.01, 1), plain('#E9466F', 0.4), [0, 0.92, 0.05]), piece(rod(0.46, 0.02, 30), plain('#6AC3FF', 0.4), [0, -0.05, 0.05], [Q, 0, 0]), piece(slab(star(0.34, 0.16), 0.04, 0.01), plain('#FF6A1F', 0.4), [0, -0.05, 0.08]));
  for (let i = 0; i < 3; i++) mag.add(piece(block(1.2 - i * 0.25, 0.09, 0.02, 0.01, 1), plain('#20242B', 0.5), [-0.1 - i * 0.12, -0.75 - i * 0.18, 0.05]));
  world.add(mag, piece(rod(0.04, 1.4, 8), metal(), [81.35, 0.5, -2.2], [0.3, 0, 0]));
  }

  // The people of the studio left their machines in front. They pass by out of focus.
  for (const [x, turn] of [[15, 0.9], [82.2, 2.3], [128, 0.8]] as const) if (has(x)) { const it = studioCamera(); it.position.set(x, 0, x === 128 ? -2.4 : 2.7); it.rotation.y = turn; world.add(it); }
  for (const [x, foot, c] of [[1.2, 3, '#FFD9A0'], [14.6, 15.6, '#9CC4FF'], [28.8, 29.4, '#FFD9A0'], [42.5, 43, '#FF9CC0'], [54.4, 55.2, '#9CE2A8'], [57.2, 56.4, '#9CC4FF'], [69.6, 69.8, '#FFD9A0'], [81.4, 80.9, '#FFD9A0'], [94.9, 95, '#9CC4FF'], [109.4, 110.2, '#FFD9A0'], [114.6, 113.6, '#FF9CC0'], [128, 127.6, '#9CC4FF']] as const) {
    if (has(x)) world.add(spotlight([x, 6.9, -1.9], [foot, 0, 0.1], c, { react: 'kick' }));
    shine(x, 6.3, -1.6, c, 11, 0.3);
  }

  if (to === L) {
  // Way out: a wall that is the front of one giant machine, with the socket where everything they played goes in.
  world.add(machine(L));
  const plugs = ['#E32517', '#4D6FD9', '#F3F5F2', '#2E9FA8', '#E9466F', '#7CCB5C'];
  let c = 0;
  for (const s of [-1, 1]) for (const [x, z, high] of [[L - 2.8, 3.9, 2.4], [L - 1.5, 3.5, 1.5]] as const) {
    let h = 0;
    while (h < high) { const k = 0.72 + rnd() * 0.3; const it = smallTv(1.2, k, 0.9, skins[n % 6], glows[(n * 5 + 1) % 6], rnd); it.position.set(s < 0 ? x : x + 0.8, h, s * z); it.rotation.y = s < 0 ? -0.75 : -2.4; world.add(it); h += k; n++; }
    // From each pile two cables go to the socket.
    for (const d of [0, 0.5]) { const w = s * (1.05 - c * 0.07); world.add(piece(hose([[x - 0.3 + d, 0.25, s * (z - 0.5)], [x - 0.45 + d, 0.05, s * (z - 0.9 - d)], [x + 0.3 + d * 0.4, 0.045, s * (2.1 - d)], [L - 0.9, 0.05, w * 1.15], [L - 0.25, 0.1, w], [L + 0.4, 0.07, w]], 0.04, 60, 8), plain(plugs[c++ % 6], 0.45))); }
  }
  }
  lamps.push({ at: [L - 3.4, 5.4, 2.4], color: '#FFC27A', power: 13, radius: 0.6 }, { at: [L - 3.4, 5.0, -2.6], color: '#7FB6FF', power: 9, radius: 0.6 }, { at: [L - 0.8, 1.8, 0], color: '#FF8A3C', power: 4, radius: 0.8 });

  // Where they sing, the cable goes along the edge of the stage, in front of the microphones.
  const edge = (x: number): number => Math.max(0, ...Object.keys(GIGS).map((id) => { const [a, b] = SCREENS[id as keyof typeof GIGS]; return Math.min(1, (x - a - 0.7) / 1.4, (b - 0.6 - x) / 1.4); }));
  world.add(cable(cableOn(track, from, to, 0.62).map(([x, y, z]): P3 => [x, y, z + 0.5 * edge(x)])));

  // The cast of each part. The two brothers in the clothes of the studio, and the dogs, are in more than one.
  const [gui, rafa] = [() => dressed('gui-tv', DUO.tv.gui, 'cort'), () => dressed('rafa-tv', DUO.tv.rafa, 'strat')];
  world.add(gui().root, rafa().root);
  const cast = (...all: { root: Object3D }[]) => void world.add(...all.map((it) => it.root));
  if (id === 'tv') {
    const cover = coverDuo();
    cast(cover.gui, cover.rafa, ...raulDuo(), ...band(), ...studioDuo(), producer());
    const cd = group();
    cd.name = 'cd';
    cd.userData.live = true;
    cd.add(piece(block(1.04, 0.94, 0.07, 0.016), plain('#1B1C20', 0.2, { coat: 1 })), piece(new PlaneGeometry(0.92, 0.92 * (213 / 236)), { kind: 'photo', color: '#C06A30', rough: 0.9, scale: 0.92, photo: 'images/capa-rock-touche.png' }, [0.036, 0, 0.037]));
    world.add(cd);
  } else if (id === 'programas') {
    cast(dressed('gui-clipe', DUO.clipe.gui, 'cort'), dressed('rafa-clipe', DUO.clipe.rafa, 'strat'), ...todoDuo(), ronnie(), ...joDuo(), jo(), ...ratinhoDuo(), ratinho());
    world.add(...joStands());
    world.add(golden(), dalmatian());
  } else {
    cast(...teletonDuo(), ...filmDuo(), murilo(), ...twins());
    world.add(golden(), dalmatian());
  }

  return {
    world, lamps: lamps.filter(({ at }) => close(at[0])).map((it) => ({ ...it, at: [it.at[0] - from, it.at[1], it.at[2]] })),
    probes: { from: [0, 0.3, -1.2], to: [to - from, 3, 1.2], step: 1.1 },
    info: {
      name: id,
      key: { from: [-4, 9, 9], to: [0, 0.6, -1.4], color: '#DCE6FF', power: 0.5, reach: 7.5, soft: 3 },
      rim: { from: [-0.5, 0.6, -1], color: '#8FB4FF', power: 1.6 },
      sky: { top: '#10141F', horizon: '#1B2233', ground: '#0B0D14', power: 0.35 },
      fog: { color: '#141A2B', from: 16, to: 46 },
      exposure: 1, bloom: 0.2, mirror: [(to - from) / 2, 2, 2.5], shots: {},
    },
  };
}
export default (): Set3D => years('tv');
