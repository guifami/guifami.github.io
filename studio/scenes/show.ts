import { Group, PlaneGeometry, Shape, Vector2 } from 'three';
import { JOURNEY, LAST_AMP, STAGE, pluggedIn } from '../../src/app/domain/journey.ts';
import { HEADS, RIG, field } from '../../src/world/acts/arena.ts';
import { type Look, PALETTE } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { markbass, stack } from '../cast/amps.ts';
import { cort } from '../cast/cort.ts';
import { father, grandfather, mother } from '../cast/family.ts';
import { acoustic, plug } from '../cast/instruments.ts';
import { nord } from '../cast/nord.ts';
import { SEAT, pearl } from '../cast/pearl.ts';
import { makePerson, plain } from '../cast/people.ts';
import { inFront, onDrums, onKeys } from '../cast/squad.ts';
import { stingray } from '../cast/stingray.ts';
import { strat, whiteStrat } from '../cast/strat.ts';
import { GREEN, GUI } from '../cast/wardrobe.ts';
import { Q, cable, cableOn, curtain, floor, lamp, metal, partition, truss, word } from '../kit.ts';
import { microphone, peg } from '../props.ts';
import { NAME_BOX, nameShapes } from '../lettering.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { ball, block, fine, group, piece, pill, rod, slab } from '../sculpt/shapes.ts';

const BLACK = plain('#14161B', 0.7);
const DRAPE: Look = { kind: 'cloth', color: '#2A2F40', color2: '#1B1F2B', rough: 0.95 };
const ALU = metal('#A9AEB8', 0.35);
const GRILLE: Look = { kind: 'grille', color: '#2A2D34', color2: '#0D0E11', color3: '#0D0E11', rough: 0.6, scale: 26 };

/** A case of the road: black boards with aluminium on every edge, and balls on the corners. */
function crate(w: number, h: number, d: number, at: P3, turn = 0): Group {
  const it = group(at);
  it.rotation.y = turn;
  it.add(piece(fine(block(w, h, d, 0.02, 1), 0.5), plain('#1B1D23', 0.6), [0, h / 2, 0]));
  const r = 0.028;
  for (const x of [-1, 1]) for (const z of [-1, 1]) it.add(piece(block(r * 2, h, r * 2, 0.008, 1), ALU, [(x * w) / 2, h / 2, (z * d) / 2]));
  for (const y of [0.02, h]) {
    for (const z of [-1, 1]) it.add(piece(block(w, r * 2, r * 2, 0.008, 1), ALU, [0, y, (z * d) / 2]));
    for (const x of [-1, 1]) { it.add(piece(block(r * 2, r * 2, d, 0.008, 1), ALU, [(x * w) / 2, y, 0])); for (const z of [-1, 1]) it.add(piece(ball(0.052, 10), ALU, [(x * w) / 2, y, (z * d) / 2])); }
  }
  it.add(piece(block(w, 0.02, 0.012, 0.004, 1), ALU, [0, h * 0.68, d / 2 + 0.006]));
  for (const x of [-0.26, 0.26]) it.add(piece(block(0.13, 0.11, 0.03, 0.02, 2), ALU, [x * w, h * 0.68, d / 2 + 0.012]));
  return it;
}
/** An instrument of the way, on its stand. */
function rested(it: Group, x: number, low: number): Group {
  const stand = group([x, 0, -2.95]);
  it.position.set(0, low, 0); it.rotation.x = -0.14;
  for (const s of [-1, 1]) stand.add(piece(rod(0.016, 0.62, 7), BLACK, [s * 0.13, 0.28, 0.1], [0.3, 0, s * -0.22]), piece(rod(0.02, 0.2, 7), BLACK, [s * 0.09, 0.33, 0.12], [Q, 0, 0]));
  stand.add(it, piece(rod(0.016, 0.7, 7), BLACK, [0, 0.3, -0.16], [-0.35, 0, 0]));
  return stand;
}
/** A tower of truss that stands up. */
function tower(x: number, z: number, h: number, y = 0): Group {
  const it = group([x + 0.16, y, z], truss(0, h, 0, 0));
  it.children[0].rotation.z = Q;
  it.add(piece(fine(block(0.9, 0.12, 0.9, 0.03, 2), 0.4), ALU, [-0.14, 0.06, 0.16]));
  return it;
}
/** Eight boxes that hang in a curve, so that who is near and who is far hear the same. */
function lineArray(x: number, turn: number): Group {
  const it = group([x, RIG.high - 0.5, RIG.front + 0.75]);
  it.rotation.y = turn;
  let [y, z] = [0, 0];
  for (let i = 0; i < 9; i++) {
    const tilt = 0.02 + i * i * 0.0062;
    const box = group([0, y - 0.2, z]);
    box.rotation.x = tilt;
    box.add(piece(block(1.3, 0.39, 0.62, 0.05, 2), BLACK), piece(block(1.2, 0.33, 0.03, 0.01, 1), GRILLE, [0, 0, 0.31]));
    for (const s of [-1, 1]) box.add(piece(block(0.05, 0.3, 0.12, 0.01, 1), ALU, [s * 0.66, 0, 0.12]));
    it.add(box);
    y -= Math.cos(tilt) * 0.41; z -= Math.sin(tilt) * 0.41;
  }
  it.add(piece(block(1.1, 0.08, 0.5, 0.02, 1), ALU, [0, 0.12, 0]), piece(rod(0.02, 0.5, 6), ALU, [-0.4, 0.35, 0]), piece(rod(0.02, 0.5, 6), ALU, [0.4, 0.35, 0]));
  return it;
}
/** A riser of the band, with a line of light on its edge. */
const riser = (x: number, z: number, w: number, d: number, h: number): Group => group([x, STAGE.high, z],
  piece(fine(block(w, h, d, 0.04, 2), 0.35), plain('#1E2128', 0.42), [0, h / 2, 0]), piece(fine(block(w - 0.1, 0.05, 0.02, 0.01, 1), 0.5), lamp('#FFB04A', 3.2, { react: 'kick' }), [0, h - 0.09, d / 2 + 0.01]), piece(fine(block(w - 0.1, 0.05, 0.02, 0.01, 1), 0.5), lamp('#FFB04A', 2.2), [0, 0.07, d / 2 + 0.01]));

/** The cable gets to the last amplifier. The family waits behind the curtain, and three of them go up. */
export default (): Set3D => {
  const world = new Group();
  const { track } = JOURNEY.find((s) => s.id === 'show')!;
  const { from: DOOR, high: H, middle: C } = STAGE;
  const [LEFT, RIGHT, EDGE, BACK] = [DOOR, 33.8, 2.6, -8.9];

  // Behind the stage: a dark corridor with everything that travels.
  const concrete = plain('#343842', 0.55);
  world.add(floor(0, DOOR, concrete, { cell: 0.34 }), partition(0, 1, plain('#F1E8D8', 0.9), plain('#20242B', 0.5)));
  const cloth = curtain(DOOR + 0.4, 9, DRAPE); cloth.position.set(DOOR / 2, 0, -4.2); world.add(cloth);
  world.add(truss(0.4, DOOR - 0.3, 5.1, -3.5));
  for (const [x, c] of [[2.2, '#FFD9A0'], [5.2, '#7FB0FF'], [8.2, '#FFD9A0']] as const) world.add(piece(rod(0.15, 0.3, 16, 0.11), BLACK, [x, 4.88, -3.3], [0.35, 0, 0]), piece(rod(0.13, 0.03, 16), lamp(c, 5), [x, 4.74, -3.25], [0.35, 0, 0]));
  world.add(crate(1.5, 0.95, 0.8, [5.55, 0, -3.35]), crate(1.1, 0.62, 0.7, [5.4, 0.98, -3.4], 0.1), crate(1.25, 1.25, 0.8, [6.95, 0, -3.4], -0.06), crate(0.95, 0.7, 0.7, [7.0, 1.28, -3.4], 0.12), crate(1.0, 0.8, 0.75, [8.2, 0, -3.45], 0.08), crate(1.2, 0.6, 0.6, [9.2, 0, 2.6], 0.05));
  // The instruments of the way, one beside the other.
  world.add(rested(acoustic(0.98), 2.5, 0.6), rested(cort(0.98), 3.3, 0.6), rested(whiteStrat(0.96), 4.1, 0.62));
  // The mirror of who is about to go on.
  const mirror = group([1.15, 0, -3.5]);
  mirror.add(piece(fine(block(1.3, 0.08, 0.5, 0.02, 1), 0.4), plain('#2A2D36', 0.4), [0, 0.86, 0.1]), piece(fine(block(1.24, 0.8, 0.06, 0.02, 1), 0.4), plain('#1B1D23', 0.6), [0, 0.42, -0.08]), piece(block(1.2, 1.3, 0.06, 0.03, 2), plain('#23262E', 0.4), [0, 1.62, -0.1]), piece(block(0.94, 1.04, 0.02, 0.01, 1), { kind: 'metal', color: '#C5CCD6', rough: 0.06, metal: 1 }, [0, 1.62, -0.06]));
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) mirror.add(piece(ball(0.052, 14), lamp('#FFE3B0', 3), [s * 0.53, 1.18 + i * 0.295, -0.03]));
  for (const x of [-0.24, 0, 0.24]) mirror.add(piece(ball(0.052, 14), lamp('#FFE3B0', 3), [x, 2.2, -0.03]));
  world.add(mirror);
  // This way.
  const arrow = new Shape([[-0.5, 0.1], [0.1, 0.1], [0.1, 0.3], [0.52, 0], [0.1, -0.3], [0.1, -0.1], [-0.5, -0.1]].map(([x, y]) => new Vector2(x, y)));
  world.add(piece(block(1.5, 0.86, 0.12, 0.05, 2), BLACK, [9.0, 3.5, -4.0]), piece(slab(arrow, 0.03, 0.005, 1), lamp('#FFD21A', 2.4), [9.0, 3.5, -3.92]));

  // The stage: black boards that shine, a skirt, and the stairs.
  const boards: Look = { kind: 'wood', color: '#2B2422', color2: '#191513', rough: 0.33, scale: 1.7, axis: 'x', coat: 0.4 };
  world.add(floor(LEFT - 0.02, RIGHT, boards, { y: H, near: EDGE, far: BACK, cell: 0.36 }));
  world.add(piece(fine(new PlaneGeometry(RIGHT - LEFT, H), 0.5), DRAPE, [(LEFT + RIGHT) / 2, H / 2, EDGE - 0.02]), piece(fine(block(RIGHT - LEFT, 0.05, 0.03, 0.01, 1), 0.6), lamp('#FFC04D', 4, { react: 'chase' }), [(LEFT + RIGHT) / 2, H - 0.12, EDGE + 0.06]));
  world.add(piece(fine(new PlaneGeometry(EDGE - BACK, H), 0.5).rotateY(-Q), DRAPE, [LEFT - 0.02, H / 2, (EDGE + BACK) / 2]));
  const steps = 5;
  for (let i = 0; i < steps; i++) {
    const [w, h] = [(DOOR - 8.4) / steps, (H * (i + 1)) / steps];
    const x = 8.4 + (i + 0.5) * w;
    world.add(piece(fine(block(w, h, 2.5, 0.02, 1), 0.35), plain('#2A2D35', 0.5), [x, h / 2, 0.1]), piece(block(0.03, 0.02, 2.4, 0.005, 1), lamp('#FFC04D', 2.4), [x - w / 2 + 0.03, h + 0.006, 0.1]));
  }
  for (const z of [-1.1, 1.3]) world.add(piece(rod(0.028, Math.hypot(DOOR - 8.4, H), 8), ALU, [(8.4 + DOOR) / 2, H / 2 + 0.95, z], [0, 0, -Math.atan2(DOOR - 8.4, H)]), piece(rod(0.028, 1.2, 8), ALU, [8.5, 0.65, z]), piece(rod(0.028, 1.2, 8), ALU, [DOOR - 0.05, H + 0.45, z]));

  // Black curtains on every side: this is where one comes in.
  const hang = (w: number, h: number, at: P3, turn = 0) => { const it = curtain(w, h, DRAPE); it.position.set(...at); it.rotation.y = turn; world.add(it); };
  hang(7.3, 8, [LEFT + 0.12, 0.2, -5.1], Q); hang(1.6, 7, [11.3, H, 2.1]); hang(3.6, 3.6, [LEFT + 0.12, 5.1, 0.35], Q);
  hang(9.6, 8, [RIGHT - 0.1, 0.2, -4], Q); hang(RIGHT - LEFT, 9.6, [C, 0.2, BACK + 0.1]);

  // The structure, the speakers, and the machines that make the light.
  for (const z of [RIG.back, RIG.front]) { world.add(truss(RIG.from, RIG.to, RIG.high, z), truss(RIG.from, RIG.to, RIG.high - 0.5, z)); for (const x of [RIG.from, RIG.to]) world.add(tower(x, z, RIG.high + 0.4)); }
  world.add(truss(RIG.from, RIG.to, RIG.high, -2.5));
  for (const x of [RIG.from, RIG.to]) { const it = group([x, 0, RIG.front], truss(0, RIG.front - RIG.back, RIG.high, 0)); it.rotation.y = Q; world.add(it); }
  world.add(lineArray(13.0, 0.06), lineArray(31.0, -0.06));
  for (const { at, pitch, roll } of HEADS) {
    const down = at[1] > 5 ? 1 : -1;
    const it = group(at);
    it.rotation.set(-pitch, 0, roll, 'ZYX');
    it.add(piece(pill(0.17, 0.36, 0.35, 16, 0.15), BLACK, [0, -0.1, 0]), piece(rod(0.13, 0.03, 16), lamp('#FFF1D6', 4), [0, -0.12, 0]));
    world.add(it, piece(block(0.34, 0.14, 0.3, 0.03, 2), BLACK, [at[0], at[1] + down * 0.36, at[2]]), piece(block(0.05, 0.34, 0.1, 0.01, 1), BLACK, [at[0] - 0.2, at[1] + down * 0.16, at[2]]), piece(block(0.05, 0.34, 0.1, 0.01, 1), BLACK, [at[0] + 0.2, at[1] + down * 0.16, at[2]]));
  }
  for (let i = 0; i < 10; i++) { const x = C + (i - 4.5) * 2.05; world.add(piece(fine(block(1.7, 0.95, 0.9, 0.04, 2), 0.5), BLACK, [x, 0.48, 3.15]), piece(block(1.56, 0.8, 0.03, 0.01, 1), GRILLE, [x, 0.48, 3.61])); }
  for (const x of [18.7, 21, 23, 25.3]) {
    const it = group([x, H, 2.12]);
    it.add(piece(block(0.78, 0.34, 0.5, 0.05, 2), BLACK, [0, 0.16, 0], [-0.45, 0, 0]), piece(block(0.66, 0.02, 0.36, 0.01, 1), GRILLE, [0, 0.33, -0.07], [-0.45, 0, 0]));
    world.add(it);
  }
  // The fence between the stage and the people.
  for (let x = 11.2; x < RIGHT; x += 1.13) {
    world.add(piece(rod(0.026, 1.1, 7), ALU, [x + 0.56, 1.1, 4.1], [0, 0, Q]), piece(fine(block(1.06, 0.72, 0.03, 0.01, 1), 0.7), metal('#4A4F59', 0.5), [x + 0.56, 0.62, 4.1]));
    for (const s of [0, 1.06]) world.add(piece(rod(0.024, 1.1, 7), ALU, [x + 0.03 + s, 0.55, 4.1]));
  }

  // The screens. The page draws on them; here they only give light to the boards.
  const { wall, wing } = RIG;
  const screen = (x: number, y: number, z: number, w: number, h: number, look: Look) => world.add(piece(fine(block(w + 0.24, h + 0.24, 0.16, 0.03, 1), 0.8), BLACK, [x, y, z - 0.08]), piece(fine(new PlaneGeometry(w, h), 0.8), look, [x, y, z + 0.02]));
  screen(wall.x, wall.y, wall.z, wall.w, wall.h, lamp('#FF9A4A', 0.32));
  screen(C - wing.x, wing.y, wing.z, wing.w, wing.h, lamp('#3FB866', 0.24)); screen(C + wing.x, wing.y, wing.z, wing.w, wing.h, lamp('#FF6A2A', 0.24));
  // The letters of the first page, now with every light on.
  const [left, bottom, right, top] = NAME_BOX;
  const k = 9.6 / (right - left);
  for (const [out, depth, z, look] of [[0.07, 0.34, -7.74, plain('#8E1024', 0.4, { coat: 0.4 })], [0, 0.06, -7.52, lamp('#FFD68A', 1.25)]] as const) for (const letter of nameShapes(out, 0.004)) {
    const it = slab(letter, depth / k, 0.012, 1, 1);
    it.translate(-(left + right) / 2, -(bottom + top) / 2, 0);
    it.scale(k, k, k);
    world.add(piece(it, look, [C, 6.35, z]));
  }
  // Small lights that run under them.
  for (let i = 0; i <= 34; i++) { const t = (i / 34) * 2 - 1; world.add(piece(pill(0.045, 0.05, 0.8, 8), lamp('#FFF1C4', 4.5, { react: 'chase', phase: (i * 0.34) % 1 }), [C + t * 4.9, 4.02 + t * t * 0.34, -7.5], [Q, 0, 0])); }

  // Only two musicians: one at the drums, and the other one at the keys, turned to each other.
  const [DRUMS, KEYS] = [C - 3.7, C + 3.8];
  world.add(riser(DRUMS, -4.3, 3.1, 2.5, 0.7), riser(KEYS, -4.2, 2.9, 2.3, 0.7));
  const kit = pearl(); kit.position.set(DRUMS, H + 0.7, -4.05); kit.rotation.y = 0.22; world.add(kit);
  const drummer = onDrums(); drummer.root.position.set(DRUMS - Math.sin(0.22) * SEAT, H + 0.7, -4.05 - Math.cos(0.22) * SEAT); drummer.root.rotation.y = 0.22; world.add(drummer.root);
  const turn = -0.62;
  const stage4 = nord(); stage4.position.set(KEYS, H + 0.7, -4.0); stage4.rotation.y = turn; world.add(stage4);
  const pianist = onKeys(); pianist.root.position.set(KEYS - Math.sin(turn) * 0.46, H + 0.7, -4.0 - Math.cos(turn) * 0.46); pianist.root.rotation.y = turn; world.add(pianist.root);
  // Who was always there: the parents by the way, and the grandfather, who goes up with the two brothers.
  world.add(father().root, mother().root, grandfather().root);

  const amp = markbass(...LAST_AMP.size); amp.position.set(...LAST_AMP.at); amp.rotation.y = LAST_AMP.turn; world.add(amp);
  for (const [x, turn] of [[13.4, 0.26], [30.9, -0.26]] as const) { const it = stack(1.5); it.position.set(x, H, -4.6); it.rotation.y = turn; world.add(it); }

  // The two brothers.
  const rafa = makePerson({ ...GUI.today, hair: { cut: 'right', color: '#3A2116' }, glasses: undefined, beard: undefined, face: 'grin', hands: ['fist', 'relaxed'], outfit: { ...GUI.today.outfit, top: GREEN } });
  rafa.root.name = 'rafa-hoje'; inFront(rafa, strat(1.1)); world.add(rafa.root);
  const low = makePerson(GUI.today); low.root.name = 'gui-show'; inFront(low, stingray(1.08)); world.add(low.root);

  // The end of the cable: inside the input of the last amplifier.
  const end = pluggedIn(LAST_AMP, 0.5);
  const [ex, ey, ez] = end.tail;
  const run: P3[] = Array.from({ length: 16 }, (_, i) => { const x = 13.6 + i * 0.86; return [x, H + 0.05, 0.75 + Math.min(1, i / 2.4) * 0.98 + Math.sin(x * 1.1) * 0.1]; });
  world.add(cable([...cableOn(track, 0, 12.8, 0.55), ...run, [27.2, H + 0.05, 1.2], [ex - 0.6, H + 0.06, 0.2], [ex - 0.5, H + 0.72, ez + 0.2], [ex - 0.16, ey - 0.1, ez + 0.24], [ex, ey, ez]]));
  const jack = plug(0.5, plain(PALETTE.cable, 0.4)); jack.position.set(...end.at); jack.rotation.set(0, end.turn, 0); world.add(jack);

  // In the middle of the audience, the tower of those who nobody sees: sound and light.
  const { tower: t } = RIG;
  const base = field(t.z);
  const mix = group([t.x, base, t.z]);
  mix.add(piece(fine(block(t.w, 1.5, t.d, 0.04, 2), 1.2), BLACK, [0, 0.75, 0]), piece(fine(block(t.w + 0.5, 0.2, t.d + 0.5, 0.06, 2), 1.2), plain('#23262E', 0.7), [0, 5.3, 0]));
  for (const x of [-1, 1]) for (const z of [-1, 1]) mix.add(piece(rod(0.07, 5.4, 8), ALU, [(x * t.w) / 2, 2.7, (z * t.d) / 2]));
  mix.add(piece(fine(block(t.w - 0.6, 0.5, 0.7, 0.05, 2), 1), plain('#2A2F38', 0.45), [0, 1.8, -1.2], [-0.25, 0, 0]));
  for (let i = 0; i < 22; i++) mix.add(piece(ball(0.045, 8), lamp(i % 5 ? '#7CFFB0' : '#FFC04D', 6, { react: 'led', phase: (i * 0.37) % 1 }), [-2.3 + i * 0.22, 2.12, -1.42]));
  for (const [x, c, s] of [[-1.3, '#3A3F4A', '#E9AE86'], [0.3, '#4D6FD9', '#8D5A3C'], [1.6, '#8FBF9A', '#F1C3A0']] as const) mix.add(peg([x, 1.5, -0.2], c, 1.9, 0, s, '#1B1614'));
  for (const x of [-2.2, 2.2]) mix.add(piece(rod(0.24, 0.7, 16, 0.2), BLACK, [x, 6.0, -1.7], [Q + 0.16, 0, 0]), piece(rod(0.2, 0.04, 18), lamp('#FFF6E0', 9), [x, 5.95, -2.06], [Q + 0.16, 0, 0]));
  world.add(mix);

  return {
    world,
    lamps: [
      { at: [1.4, 2.0, -2.5], color: '#FFD9A0', power: 0.9, radius: 0.5 }, { at: [3.0, 3.1, 0.7], color: '#FFE3C2', power: 9, radius: 0.6 }, { at: [6.2, 3.1, 0.9], color: '#FFE3C2', power: 8, radius: 0.6 }, { at: [2.6, 4.3, -2.2], color: '#FFC98A', power: 9, radius: 0.5 }, { at: [5.4, 4.3, -2.2], color: '#5F92FF', power: 20, radius: 0.5 }, { at: [8.2, 4.3, -2.2], color: '#FFC98A', power: 8, radius: 0.5 },
      { at: [11.2, 4.6, 0.2], color: '#FFB45A', power: 5, radius: 0.6 }, { at: [15.5, 8.6, -5.8], color: '#FF9A4A', power: 12, radius: 0.8 }, { at: [C, 9.2, -5.2], color: '#FFB868', power: 14, radius: 0.8 }, { at: [28.5, 8.6, -5.8], color: '#FF9A4A', power: 12, radius: 0.8 },
      { at: [13.2, 6.4, 0.6], color: '#4F8CFF', power: 9, radius: 0.8 }, { at: [30.8, 6.4, 0.6], color: '#4F8CFF', power: 9, radius: 0.8 }, { at: [C, 9.2, 3.4], color: '#FFDDB0', power: 9, radius: 0.8 }, { at: [C, 6.2, -6.0], color: '#FFC98A', power: 3.4, radius: 1 },
      { at: [t.x, base + 4.6, t.z - 0.6], color: '#FFB868', power: 5, radius: 0.5 },
    ],
    probes: { from: [0, 0.3, -5.6], to: [RIGHT, 5.2, 3.4], step: 1.5 },
    info: {
      name: 'show',
      key: { from: [2.5, 9, 10], to: [0, 1.6, 0], color: '#C9DAFF', power: 0.95, reach: 11, soft: 3 },
      rim: { from: [0.4, 0.75, -0.8], color: '#7CC0FF', power: 2.2 },
      sky: { top: '#03050D', horizon: '#14204A', ground: '#05070D', power: 0.12, seen: 0.75 },
      fog: { color: '#0A1024', from: 24, to: 120 },
      exposure: 1.05, bloom: 0.34, mood: { stars: 1 }, mirror: [C, 3.6, 2.2], shots: {},
    },
  };
};
