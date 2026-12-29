import { Color, Group, PlaneGeometry, Shape, Vector2 } from 'three';
import { JOURNEY, LIFT, PLATE } from '../../src/app/domain/journey.ts';
import { LEVELS } from '../../src/world/acts/teatro.ts';
import type { Set3D } from '../build.ts';
import { amplifier } from '../cast/instruments.ts';
import { lespaul, viola } from '../cast/vintage.ts';
import { plain } from '../cast/people.ts';
import { DUO, dressed } from '../cast/wardrobe.ts';
import { Q, cable, cableOn, curtain, floor, lamp, metal, partition, plate, spotlight, truss, wall, word } from '../kit.ts';
import { crowd, microphone } from '../props.ts';
import { ball, block, dice, fine, group, hoop, painted, piece, pill, rod, slab, star } from '../sculpt/shapes.ts';

const H = LIFT.high;
const [P0, P1] = PLATE.x;
const [Z0, Z1] = PLATE.z;
/** A floor with the hole of the lift in it: four boards around it. */
const pierced = (from: number, to: number, y: number, high: number, near: number, look: ReturnType<typeof plain>, right = P1): Group => {
  const it = group();
  const board = (x0: number, x1: number, z0: number, z1: number) => it.add(piece(fine(block(x1 - x0, high, z1 - z0, 0.02, 1), 0.7), look, [(x0 + x1) / 2, y + high / 2, (z0 + z1) / 2]));
  board(from, P0, -6.4, near); board(right, to, -6.4, near); board(P0, right, -6.4, Z0); board(P0, right, Z1, near);
  return it;
};
const cut = (points: [number, number][]) => new Shape(points.map(([x, y]) => new Vector2(x, y)));
/** Scenery painted on wood, that hangs from two ropes until its play comes. */
function flat(shape: Shape, color: string, at: [number, number, number], top: number, wide: number, turn = 0): Group {
  const it = group(at);
  it.add(piece(fine(slab(shape, 0.07, 0.012, 1, 24), 0.5), plain(color, 0.75), [0, 0, 0], [0, 0, turn]));
  for (const s of [-1, 1]) it.add(piece(rod(0.014, LEVELS.roof - at[1], 5), plain('#D9C29A', 0.9), [s * wide, (LEVELS.roof - at[1]) / 2 + top * 0.4, -0.05]));
  return it;
}
const puff = (k: number): Shape => { const s = new Shape(); s.moveTo(-1.1 * k, 0); s.bezierCurveTo(-1.5 * k, 0.1 * k, -1.4 * k, 0.62 * k, -0.86 * k, 0.56 * k); s.bezierCurveTo(-0.7 * k, 1.05 * k, 0.1 * k, 1.05 * k, 0.2 * k, 0.66 * k); s.bezierCurveTo(0.5 * k, 0.95 * k, 1.0 * k, 0.8 * k, 0.94 * k, 0.45 * k); s.bezierCurveTo(1.45 * k, 0.5 * k, 1.45 * k, 0.02 * k, 1.05 * k, 0); return s; };

/** All that is over the stage, and through which the two of them go up: the loft, the roof, the city at the end of the day, and the floor of the television. */
function above(L: number, rnd: () => number): Group {
  const it = group();
  const beam = plain('#5B3A24', 0.75);
  // The ruler where a child is measured. Here it does not stop at the ceiling: each number is 2.2 metres of the way.
  const [rx, rz, step] = [15.42, -1.05, 2.2];
  const ruler = group([rx, 0, rz]);
  const tall = LEVELS.studio - 0.5;
  ruler.add(piece(fine(block(0.92, tall, 0.07, 0.03, 2), 0.5), { kind: 'wood', color: '#F2CF8E', color2: '#D9A95E', rough: 0.55, scale: 1.3, axis: 'y' }, [0, tall / 2 + 0.1, 0]));
  for (const s of [-1, 1]) ruler.add(piece(fine(block(0.05, tall, 0.1, 0.012, 1), 0.7), plain('#A8662E', 0.5), [s * 0.47, tall / 2 + 0.1, 0]));
  const ink = plain('#3A2416', 0.7);
  for (let i = 0; i * (step / 10) < tall - 0.3; i++) { const w = i % 10 ? (i % 5 ? 0.16 : 0.26) : 0.42; ruler.add(piece(block(w, i % 10 ? 0.022 : 0.034, 0.012, 0.003, 1), ink, [-0.44 + w / 2, 0.2 + i * (step / 10), 0.042])); }
  for (let k = 0; 0.2 + k * step < tall - 0.4; k++) { const t = word(String(90 + k * 10), 0.22, ink, { wdth: 84, wght: 850, depth: 0.012, gap: 0.012 }); t.position.set(0.13, 0.29 + k * step, 0.038); ruler.add(t); }
  // Two pencils, one for each brother. They are twins: the marks go up together.
  for (let k = 0; k < 8; k++) for (const [color, lag, x] of [['#FF5A1F', 0.0, 0.1], ['#2E9E4F', 0.13 - (k % 3) * 0.09, 0.27]] as const) ruler.add(piece(block(0.3, 0.05, 0.02, 0.012, 2), lamp(color, 0.9), [x, 1.18 + k * step + lag, 0.05], [0, 0, (k % 2 ? 1 : -1) * 0.05]));
  it.add(ruler);

  // The loft: what a theatre keeps over the heads of everybody.
  it.add(piece(fine(new PlaneGeometry(L + 6, LEVELS.roof - 6), 0.8), plain('#54211A', 0.9), [L / 2, (LEVELS.roof + 6) / 2, -5.9]));
  for (const y of [9.4, 11.5]) for (const z of [-4.9, -3.1]) it.add(piece(fine(block(L + 2, 0.16, 0.16, 0.02, 1), 0.6), beam, [L / 2, y + (z > -4 ? 0.2 : 0), z]));
  for (let i = 0; i < 9; i++) it.add(piece(fine(block(0.02, LEVELS.roof - 7, 0.02, 0.004, 1), 0.7), plain('#D9C29A', 0.9), [5.2 + i * 2.05 + (i % 3) * 0.2, (LEVELS.roof + 7) / 2, -4.6]));
  for (const [x, y] of [[6.6, 8.5], [18.9, 9.2], [9.3, 10.6], [20.2, 8.2], [17.3, 11.2]]) it.add(piece(pill(0.19, 0.42, 0.6, 18, 0.13), { kind: 'cloth', color: '#C7A77A', color2: '#A98A5E', rough: 0.95 }, [x, y, -3.4]), piece(rod(0.014, LEVELS.roof - y - 0.4, 5), plain('#D9C29A', 0.9), [x, (LEVELS.roof + y + 0.4) / 2, -3.4]));
  const rays = Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2; const r = i % 2 ? 0.95 : 1.42; return [Math.cos(a) * r, Math.sin(a) * r] as [number, number]; });
  const sun = flat(cut(rays), '#FFB02E', [9.6, 9.0, -4.0], 1.2, 0.7);
  sun.add(piece(fine(slab(new Shape().absarc(0, 0, 0.86, 0, Math.PI * 2, false) as Shape, 0.06, 0.012, 1, 32), 0.4), plain('#FFD766', 0.7), [0, 0, 0.06]));
  const moon = new Shape(); moon.absarc(0, 0, 1.0, 0.75, Math.PI * 2 - 0.75, false); moon.absarc(0.62, 0, 0.72, Math.PI * 2 - 1.24, 1.24, true);
  it.add(sun, flat(moon, '#F6EFD8', [18.6, 10.1, -4.2], 0.9, 0.3, 0.2), flat(puff(0.95), '#CFE3F5', [7.2, 7.7, -3.4], 0.7, 0.7), flat(puff(0.7), '#F3F5F2', [11.5, 10.5, -3.2], 0.5, 0.5), flat(puff(0.8), '#CFE3F5', [20.4, 8.0, -3.6], 0.6, 0.6));
  const wave = new Shape(); wave.moveTo(-3, -0.5); for (let i = 0; i < 6; i++) { wave.bezierCurveTo(-3 + i + 0.2, 0.55, -3 + i + 0.62, 0.55, -3 + i + 0.72, 0.18); wave.bezierCurveTo(-3 + i + 0.78, 0.0, -3 + i + 0.9, -0.05, -2 + i, -0.05); } wave.lineTo(3, -0.5);
  it.add(flat(wave, '#4D8FC9', [17.6, 7.4, -3.9], 0.3, 2.2));

  // The roof, with its two hatches open.
  it.add(pierced(-2, L + 6, LEVELS.roof, 0.55, 2.2, plain('#6E4630', 0.8), 16.1));
  for (let x = -1.6; x < L + 6; x += 0.62) if (x < P0 - 0.5 || x > 16.7) for (let r = 0; r < 3; r++) it.add(piece(fine(pill(0.32, 1.5, 0.1, 12, 0.27), 0.7), plain(['#C4532C', '#B5482A', '#D0633A'][Math.floor(rnd() * 3)], 0.75), [x, LEVELS.roof + 0.52, 1.7 - r * 1.35], [-Q + 0.12, 0, 0], [1, 1, 0.42]));
  for (const [x, s] of [[P0 - 0.06, 1], [16.16, -1]] as const) it.add(piece(fine(block(1.5, 0.1, Z1 - Z0 + 0.2, 0.02, 1), 0.5), beam, [x - s * 0.42, LEVELS.roof + 1.15, (Z0 + Z1) / 2], [0, 0, s * -1.1]));

  // The sky at the end of the day, the city, and a tower that sends waves.
  const sky = new PlaneGeometry(64, 12, 1, 24);
  const [low, mid, high] = ['#FF9A5A', '#B0527A', '#1D2B6A'].map((c) => new Color(c));
  it.add(piece(painted(sky, (_x, y, _z, _i, out) => { const t = (y + 6) / 12; return t < 0.42 ? out.copy(low).lerp(mid, t / 0.42) : out.copy(mid).lerp(high, (t - 0.42) / 0.58); }), lamp('#FFFFFF', 0.85), [14, LEVELS.air + 4.6, -15]));
  for (let i = 0; i < 26; i++) {
    const [w, h, back] = [1.2 + rnd() * 1.5, 1.6 + rnd() * 2.6 + (i % 5 === 0 ? 1.4 : 0), i % 2];
    const x = -7 + i * 1.75;
    it.add(piece(fine(block(w, h, 1, 0.03, 1), 0.8), plain(back ? '#4A3A66' : '#2E2A52', 0.85), [x, LEVELS.air + h / 2 - 0.6, back ? -12 : -9.6]));
    for (let k = 0; k < 7; k++) if (rnd() > 0.45) it.add(piece(block(0.12, 0.16, 0.02, 0.004, 1), lamp('#FFD08A', 2.4), [x + (rnd() - 0.5) * w * 0.7, LEVELS.air + 0.2 + rnd() * (h - 1.1), (back ? -12 : -9.6) + 0.51]));
    if (i % 4 === 1) it.add(piece(rod(0.02, 1.1, 5), plain('#20203A', 0.6), [x, LEVELS.air + h - 0.1, back ? -12 : -9.6]), ...[0.25, 0.42].map((d) => piece(rod(0.014, 0.6, 5), plain('#20203A', 0.6), [x, LEVELS.air + h - 0.05 + d, back ? -12 : -9.6], [0, 0, Q])));
  }
  const mast = group([9.1, LEVELS.air - 1.2, -5.6]);
  const red = plain('#D6402A', 0.5);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mast.add(piece(rod(0.05, 5.4, 7), red, [sx * 0.32, 2.6, sz * 0.32], [sz * -0.075, 0, sx * 0.075]));
  for (let k = 0; k < 8; k++) { const w = 0.98 - k * 0.1; for (const s of [-1, 1]) mast.add(piece(rod(0.024, Math.hypot(w, 0.62), 6), k % 2 ? plain('#F3F5F2', 0.5) : red, [0, 0.35 + k * 0.62, (s * w) / 2 - s * 0.02], [0, 0, (k % 2 ? 1 : -1) * Math.atan2(w, 0.62)])); }
  mast.add(piece(ball(0.12, 14), lamp('#FF3B22', 9, { react: 'led' }), [0, 5.32, 0]));
  for (let i = 1; i < 5; i++) mast.add(piece(hoop(0.3 + i * 0.46, 0.026, 48), lamp('#FFE2A0', 2.6 - i * 0.4, { react: 'tune', phase: i / 6 }), [0, 5.2, -0.1]));
  it.add(mast);

  // Under the television: beams, tubes and cables, and the light that comes down through the door in the floor.
  it.add(pierced(LIFT.x - 9.4, L + 5, LEVELS.studio, H - LEVELS.studio - 0.02, 5, plain('#222A3E', 0.7)));
  for (let x = 5; x < L + 4; x += 1.9) if (x < P0 - 0.2 || x > P1 + 0.2) it.add(piece(fine(block(0.18, 0.3, 11, 0.02, 1), 0.8), metal('#5A6480', 0.45), [x, LEVELS.studio - 0.15, -0.8]));
  for (const [z, c] of [[-2.4, '#FFD21A'], [-2.7, '#6AC3FF'], [1.6, '#E32517']] as const) it.add(piece(fine(rod(0.05, L, 8).rotateZ(Q), 0.6), plain(c, 0.4), [16, LEVELS.studio - 0.36, z]));
  for (const [x0, x1, z0, z1] of [[P0, P1, Z0, Z0], [P0, P1, Z1, Z1], [P0, P0, Z0, Z1], [P1, P1, Z0, Z1]]) it.add(piece(fine(block(Math.max(0.05, x1 - x0), 0.05, Math.max(0.05, z1 - z0), 0.012, 1), 0.5), lamp('#FFE9C0', 5), [(x0 + x1) / 2, LEVELS.studio - 0.03, (z0 + z1) / 2]));
  it.add(piece(fine(block(L + 14, 0.09, 0.04, 0.01, 1), 0.8), lamp('#E32517', 2.6, { react: 'kick' }), [16, LEVELS.studio + 0.34, 5.02]));
  return it;
}

/** 2012: a theatre in São Caetano do Sul. Red cloth, old wood, the last applause, and a stage that goes up. */
export default (): Set3D => {
  const world = new Group();
  const rnd = dice(12);
  const { track } = JOURNEY.find((s) => s.id === 'teatro')!;
  const L = 23;
  const red = plain('#A81C16', 0.72);
  const boards = { kind: 'wood', color: '#A9683A', color2: '#6F3C1C', rough: 0.34, scale: 1.7, axis: 'x', coat: 0.5 } as const;
  world.add(floor(0, P0, boards, { near: 1.9, cell: 0.34 }), floor(P1, L, boards, { near: 1.9, cell: 0.34 }), floor(P0, P1, boards, { near: 1.9, far: Z1, cell: 0.34 }), floor(P0, P1, boards, { near: Z0, cell: 0.34 }));
  world.add(wall(0, L, plain('#4A120E', 0.8), { cell: 0.9, h: 7 }));
  world.add(partition(0, 1, plain('#5A1712', 0.75)), partition(L, -1, plain('#5A1712', 0.75), plain('#E2B65A', 0.4), { h: LEVELS.roof }));
  // The pit of the lift, dark, with its golden edge.
  world.add(piece(fine(block(P1 - P0 + 0.2, 0.06, Z1 - Z0 + 0.2, 0.01, 1), 0.5), plain('#1A0B08', 0.9), [(P0 + P1) / 2, -0.62, (Z0 + Z1) / 2]));
  for (const x of [P0, P1]) world.add(piece(fine(block(0.05, 0.6, Z1 - Z0, 0.01, 1), 0.5), plain('#2A130C', 0.9), [x, -0.32, (Z0 + Z1) / 2]), piece(block(0.07, 0.03, Z1 - Z0 + 0.1, 0.01, 1), metal('#C79A45', 0.35), [x, 0.004, (Z0 + Z1) / 2]));
  for (const z of [Z0, Z1]) world.add(piece(fine(block(P1 - P0, 0.6, 0.05, 0.01, 1), 0.5), plain('#2A130C', 0.9), [(P0 + P1) / 2, -0.32, z]), piece(block(P1 - P0 + 0.1, 0.03, 0.07, 0.01, 1), metal('#C79A45', 0.35), [(P0 + P1) / 2, 0.004, z]));
  const ride = plate();
  ride.name = 'plataforma'; ride.userData.live = true;
  world.add(ride, above(L, dice(77)));
  // The big curtain, gathered at both sides, and the golden edge above.
  const cloth = curtain(L - 0.4, 8.5, red, 1.5);
  cloth.position.set(L / 2, 0, -5.4);
  world.add(cloth);
  for (const x of [2.1, 19.6]) { const it = curtain(3.2, 8, plain('#C8261C', 0.68), 2.4); it.position.set(x, 0, -3.3); world.add(it); }
  for (let i = 0; i < 12; i++) world.add(piece(fine(pill(1.02, 0.34, 0.4, 22), 0.4), plain('#C8261C', 0.68), [1 + i * 2, 5.9, -3.1], [Q, 0, 0]), piece(ball(0.1, 12), metal('#E2B65A'), [i * 2, 5.35, -2.85]));
  world.add(piece(fine(block(L, 0.3, 0.5, 0.05, 2), 0.6), metal('#C79A45', 0.35), [L / 2, 6.55, -3.05]));
  // A sign with the year, held by two strings.
  const sign = group([7.4, 3.9, -3.6]);
  const year = word('2012', 1.15, plain('#F3F5F2', 0.4), { wdth: 100, depth: 0.24, gap: 0.05 });
  sign.add(piece(slab(star(0.62, 0.3), 0.2, 0.05), plain('#FFE81A', 0.4), [-2.7, 0.55, 0]), piece(slab(star(0.62, 0.3), 0.2, 0.05), plain('#FFE81A', 0.4), [2.7, 0.55, 0]), year);
  for (const s of [-1.6, 1.6]) sign.add(piece(rod(0.015, 3, 5), plain('#20242B'), [s, 2.4, 0]));
  world.add(sign);
  // The other pair of the two of them, on their stands: the viola bass and the blue guitar.
  const violin = viola(1.42);
  violin.position.set(5.5, 0.6, -1.75); violin.rotation.set(-0.16, 0.1, 0.1);
  const white = lespaul(1.42);
  white.position.set(9.2, 0.6, -1.75); white.rotation.set(-0.16, -0.1, -0.1);
  for (const x of [5.5, 9.2]) world.add(piece(rod(0.02, 0.95, 8), metal(), [x, 0.46, -1.98], [0.16, 0, 0]), piece(block(0.5, 0.05, 0.34, 0.02, 2), plain('#20242B', 0.5), [x, 0.1, -1.8]));
  world.add(violin, white);
  for (const [x, skin] of [[4.0, '#2E3F4A'], [10.7, '#6B4226']] as const) { const it = amplifier(1.15, 0.95, 0.5, { skin, cloth: '#D2AF70', panel: '#D9B061' }); it.position.set(x, 0, -2.2); it.rotation.y = x < 7 ? 0.2 : -0.2; world.add(it); }
  world.add(microphone(1.25, [6.3, 0, -1.25], false), microphone(1.25, [8.4, 0, -1.25], false));
  // Lights at the edge of the stage, and the heads of who came.
  for (let x = 0.8; x < L; x += 1.15) world.add(piece(pill(0.12, 0.1, 0.4, 14), metal('#C79A45', 0.4), [x, 0, 1.72]), piece(ball(0.07, 10), lamp('#FFE2A0', 4, { react: 'chase', phase: (x % 4.6) / 4.6 }), [x, 0.12, 1.66]));
  world.add(piece(fine(block(L, 1.1, 0.12, 0.02, 1), 0.6), plain('#6F3C1C', 0.5), [L / 2, -0.56, 1.92]));
  world.add(crowd(0.5, L - 0.4, 3.1, 3, 0.78, rnd, { y: -0.62, rise: 0.05, k: 1.35, back: true, colors: ['#3A3F55', '#5A2A2A', '#2F4A44', '#4A3A5A'] }).group);
  world.add(truss(0.2, L - 0.2, 7.3, -2.3));
  for (const [x, to, c] of [[2.5, 4.4, '#FFD9A0'], [5.2, 6.4, '#FFE9C8'], [9.6, 8.4, '#FFE9C8'], [11.2, 10.7, '#FFD9A0'], [15.9, 13.4, '#9CC4FF']] as const) world.add(spotlight([x, 7.0, -2.1], [to, 0, -0.6], c, { react: 'kick' }));
  // Confetti of the last song.
  for (let i = 0; i < 90; i++) world.add(piece(block(0.09, 0.05, 0.01, 0.003, 1), plain(['#FF6A1F', '#2E9E4F', '#FFE81A', '#F3F5F2', '#6AC3FF'][i % 5], 0.5), [7 + rnd() * 11, 0.4 + rnd() * 5, -2.9 + rnd() * 1.3], [rnd() * 3, rnd() * 3, rnd() * 3]));

  // The cable gets to the lift. From there on it is what pushes it.
  world.add(cable([...cableOn(track, 0, P0 - 0.7, 0.62), [P0 - 0.2, 0.05, 0.4], [P0 + 0.06, -0.1, 0.2], [P0 + 0.3, -0.5, 0]]));
  world.add(dressed('gui-festival', DUO.festival.gui, 'cort').root, dressed('rafa-festival', DUO.festival.rafa, 'strat').root);
  return {
    world,
    lamps: [{ at: [4.6, 5, 0.8], color: '#FFE0AE', power: 16, radius: 0.6 }, { at: [9.4, 5, 0.8], color: '#FFE0AE', power: 16, radius: 0.6 }, { at: [18.4, 5, 1.6], color: '#A9CCFF', power: 14, radius: 0.6 }, { at: [7.4, 1.4, -3], color: '#FFB060', power: 3, radius: 0.4 },
      { at: [16.6, 9.6, 3.6], color: '#FFCF9A', power: 14, radius: 0.6 }, { at: [8, 9.6, -1.4], color: '#FFCF9A', power: 9, radius: 0.6 }, { at: [19, 9.6, -1.4], color: '#FFCF9A', power: 9, radius: 0.6 },
      { at: [9.4, 16.2, 3.8], color: '#FF9E66', power: 14, radius: 1 }, { at: [18, 16.6, 1.5], color: '#7F92E8', power: 8, radius: 1 }, { at: [11, 18.6, 2.2], color: '#FFE6BC', power: 5, radius: 0.5 }],
    probes: { from: [0, 0.2, -1.2], to: [L, H + 1.6, 1.2], step: 1.2 },
    info: {
      name: 'teatro',
      key: { from: [-3, 9, 8], to: [0, 0.7, -1.4], color: '#FFE3B8', power: 0.9, reach: 8, soft: 3 },
      rim: { from: [0.4, 0.7, -1], color: '#FFC27A', power: 1.8 },
      sky: { top: '#2A0E10', horizon: '#5A1A14', ground: '#2A120A', power: 0.35 },
      fog: { color: '#3A1210', from: 18, to: 50 },
      exposure: 0.98, bloom: 0.2, mirror: [9, 2, 2.4], shots: {},
    },
  };
};
