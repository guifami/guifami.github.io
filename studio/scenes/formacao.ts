import { Group, type Mesh, PlaneGeometry, Shape } from 'three';
import { GATES, GRAD, JOURNEY } from '../../src/app/domain/journey.ts';
import { CAMERA, CAPS, COURSE, CRADLE, FRAME, STAGE, TRADE, topOf } from '../../src/world/acts/formacao.ts';
import type { Look } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { graduate, photographer } from '../cast/graduate.ts';
import { plain } from '../cast/people.ts';
import { GUI, dressed } from '../cast/wardrobe.ts';
import { NAVY, SHADE, STONE, tree } from '../civic.ts';
import { Q, cable, cableOn, floor, lamp, metal, partition, wall } from '../kit.ts';
import { logo } from '../logos.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { ball, block, fine, group, hoop, hose, piece, pill, rod, slab } from '../sculpt/shapes.ts';

const gloss = (color: string): Look => ({ ...plain(color, 0.3), coat: 0.5 });
const TASSEL = gloss('#FFD21A');

/** A gate as tall as a building: two pillars, a lintel, and between them a wall for one name only. */
function gate(at: number, w: number, back: Look): Group {
  const it = group([at, 0, -3.1]);
  it.add(piece(fine(block(w, 4.7, 0.3, 0.02, 1), 0.5), back, [0, 2.35, -0.2]));
  for (const s of [-1, 1]) it.add(piece(fine(block(0.62, 5.1, 1.3, 0.05, 3), 0.5), STONE, [s * (w / 2 + 0.2), 2.55, 0]), piece(fine(block(0.82, 0.22, 1.5, 0.04, 2), 0.5), SHADE, [s * (w / 2 + 0.2), 0.11, 0]));
  it.add(piece(fine(block(w + 1.5, 0.5, 1.5, 0.05, 3), 0.5), STONE, [0, 5.1, 0]), piece(fine(block(w - 0.2, 0.05, 0.06, 0.01, 1), 0.6), lamp('#FFF1D6', 3), [0, 4.66, 0.28]));
  it.add(piece(fine(block(w - 0.1, 0.2, 1.0, 0.03, 2), 0.5), SHADE, [0, 0.1, 0.25]));
  return it;
}

/** The campus: a hall of white stone, with one gate for each place where he studied. */
export default (): Set3D => {
  const world = new Group();
  const { track } = JOURNEY.find((s) => s.id === 'formacao')!;
  const L = track.length;
  world.add(floor(0, L, { ...plain('#B7C1CB', 0.28), coat: 0.7 }, { cell: 0.42 }), wall(0, L, plain('#6F8FB2', 0.85), { cell: 0.8 }));
  world.add(partition(0, 1, STONE, plain('#FFD21A', 0.5)), partition(L, -1, STONE, plain('#F3EFE4', 0.5)));
  // Slim columns on the wall at the back, in the rhythm of a hall.
  for (let x = 1.6; x < L - 0.6; x += 1.6) world.add(piece(fine(rod(0.13, 9, 18), 1), STONE, [x, 4.5, -5.7]));
  world.add(piece(fine(block(L, 0.3, 0.7, 0.04, 2), 0.9), STONE, [L / 2, 6.6, -5.7]));

  const [uscs, mit, insper] = GATES;
  const mark = (id: 'uscs' | 'mit' | 'insper', h: number, at: number, look: Look) => { const it = logo(id, h, look, { depth: 0.16 }); it.position.set(at, 4.42 - h - (id === 'insper' ? 0.34 : 0.12), -3.05); world.add(it); };
  world.add(gate(uscs, 5.4, gloss('#24357F')), gate(mit, 5.4, gloss('#6E0A18')), gate(insper, 5.4, gloss('#FF7F14')));
  mark('uscs', 1.85, uscs, lamp('#FFFFFF', 0.95));
  mark('mit', 1.72, mit, lamp('#FFFFFF', 0.95));
  mark('insper', 1.36, insper, lamp('#FFFFFF', 0.95));

  // Computer Science: a low stage of white stone, with a step, and who takes the picture beside it.
  const { x: sx, z: sz, high } = GRAD;
  const front = -0.62;
  world.add(piece(fine(block(STAGE.wide, high, 1.8, 0.03, 2), 0.3), STONE, [sx, high / 2, front - 0.94]), piece(fine(block(STAGE.step, high / 2, 0.4, 0.025, 2), 0.3), STONE, [sx, high / 4, front + 0.16]));
  world.add(piece(fine(block(STAGE.wide + 0.04, 0.05, 1.84, 0.015, 2), 0.3), gloss('#24357F'), [sx, high - 0.07, front - 0.94]));
  const { set: photo, glow } = photographer();
  glow.name = 'clarao'; glow.userData.live = true;
  for (const it of [photo, glow]) { it.position.set(sx + CAMERA.x, 0, CAMERA.z); it.rotation.y = Math.atan2(-CAMERA.x, sz - CAMERA.z); world.add(it); }
  world.add(graduate('gui-formando').root);
  // The caps of who finished go up after the picture.
  for (let i = 0; i < CAPS; i++) {
    const cap = group();
    cap.name = `capelo${i}`; cap.userData.live = true;
    cap.add(piece(pill(0.17, 0.13, 0.2, 20, 0.16), NAVY), piece(block(0.52, 0.035, 0.52, 0.01, 1), NAVY, [0, 0.145, 0]), piece(pill(0.03, 0.025, 0.4, 10), TASSEL, [0, 0.16, 0]));
    cap.add(piece(block(0.2, 0.012, 0.02, 0.004, 1), TASSEL, [0.13, 0.17, 0]), piece(rod(0.02, 0.18, 8, 0.012), TASSEL, [0.24, 0.08, 0]));
    world.add(cap);
  }
  // Leadership, innovation and impact: what one does goes through the others. The first ball has his colour.
  const steel = metal('#C9D6DC', 0.22);
  const bar = (a: P3, b: P3, r = 0.028): Mesh => piece(hose([a, b], r, 2, 12), steel);
  const { x: cx, z: cz, high: ch, wide: cw, deep: cd, long: cl } = CRADLE;
  world.add(piece(fine(block(cw + 0.5, 0.16, cd + 0.5, 0.05, 3), 0.25), STONE, [mit + cx, 0.08, cz]));
  for (const f of [-1, 1]) world.add(bar([mit + cx - cw / 2, ch, cz + (f * cd) / 2], [mit + cx + cw / 2, ch, cz + (f * cd) / 2]), ...[-1, 1].map((s) => bar([mit + cx + (s * cw) / 2, 0.14, cz + (f * cd) / 2], [mit + cx + (s * cw) / 2, ch, cz + (f * cd) / 2])));
  for (const s of [-1, 1]) for (const f of [-1, 1]) world.add(piece(ball(0.045, 14), steel, [mit + cx + (s * cw) / 2, ch, cz + (f * cd) / 2]));
  const cradle = group([mit + cx, ch, cz]); cradle.name = 'pendulo'; cradle.userData.live = true;
  for (let i = 0; i < 5; i++) {
    const it = group([(i - 2) * 0.402, 0, 0]); it.name = `bola${i}`; it.userData.joint = true;
    it.add(piece(ball(0.2, 32), i ? { ...plain('#DCE8EE', 0.16), coat: 1 } : { ...plain('#FF7A2A', 0.16), coat: 1 }, [0, -cl, 0]), ...[-1, 1].map((f) => piece(hose([[0, 0, (f * cd) / 2], [0, -cl + 0.18, 0]], 0.007, 2, 6), plain('#EAF1F3', 0.5))));
    cradle.add(it);
  }
  world.add(cradle);

  // Business: each column of coins is higher than the one before, the line over them goes up, and a case waits beside.
  const { x: px, z: pz, base, gap, r, coin, columns } = TRADE;
  const n = columns.length;
  const colX = (c: number) => (c - (n - 1) / 2) * gap;
  world.add(piece(fine(block(n * gap + 1.15, base, 1.15, 0.05, 3), 0.25), STONE, [insper + px - 0.12, base / 2, pz]));
  const gold = plain('#FFC93C', 0.28, { coat: 0.8 });
  const edge = plain('#E8A21F', 0.32, { coat: 0.6 });
  const coins = group([insper + px, 0, pz]); coins.name = 'moedas'; coins.userData.live = true;
  for (const [c, high_] of columns.entries()) for (let i = 0; i < high_; i++) {
    const it = group([colX(c) + Math.sin(i * 5.1 + c) * 0.008, base + (i + 0.5) * coin, Math.cos(i * 3.7 + c) * 0.008]); it.name = `moeda${c}-${i}`; it.userData.joint = true;
    it.add(piece(pill(r, coin * 0.9, 0.2, 28), i % 2 ? gold : edge, [0, -coin * 0.45, 0]));
    if (i === high_ - 1) it.add(piece(hoop(r * 0.72, 0.009, 28), edge, [0, coin * 0.46, 0], [Q, 0, 0]));
    coins.add(it);
  }
  world.add(coins);
  const over = (c: number): P3 => [colX(c), topOf(c) + 0.3, 0.02];
  const line = group([insper + px, 0, pz]); line.name = 'alta'; line.userData.live = true;
  const chalk = lamp('#FFFFFF', 0.95);
  for (let c = 0; c < n; c++) {
    const a = over(c);
    const it = group(a); it.name = `trecho${c}`; it.userData.joint = true;
    it.add(piece(ball(0.062, 16), chalk));
    if (c < n - 1) { const b = over(c + 1); it.add(piece(hose([[0, 0, 0], [b[0] - a[0], b[1] - a[1], 0]], 0.034, 2, 10), chalk)); }
    else {
      const tip = group([0, 0, 0], piece(hose([[0, 0, 0], [0, 0.34, 0]], 0.034, 2, 10), chalk), piece(rod(0.1, 0.2, 20, 0.004), chalk, [0, 0.42, 0]));
      const d = over(c - 1); tip.rotation.z = -Math.atan2(a[0] - d[0], a[1] - d[1]); it.add(tip);
    }
    line.add(it);
  }
  world.add(line);
  // The case, of brown leather, with two clasps.
  const leather: Look = plain('#7A4524', 0.5, { coat: 0.3 });
  const bag = group([insper + px - (n * gap) / 2 - 0.12, base, pz + 0.3]); bag.rotation.y = 0.28;
  bag.add(piece(fine(block(0.72, 0.5, 0.2, 0.05, 4), 0.1), leather, [0, 0.25, 0]), piece(fine(block(0.735, 0.03, 0.212, 0.01, 1), 0.2), plain('#4A2612', 0.6), [0, 0.34, 0]), piece(hose([[-0.13, 0.49, 0], [-0.12, 0.59, 0], [0.12, 0.59, 0], [0.13, 0.49, 0]], 0.02, 24, 8), plain('#4A2612', 0.5)));
  for (const s of [-1, 1]) bag.add(piece(block(0.07, 0.09, 0.02, 0.008, 1), gold, [s * 0.2, 0.33, 0.108]));
  world.add(bag);

  // On the right of each gate, what came out of it: two certificates, and a course that is still going on, with one piece of the ring for each month.
  const holder = (at: number, w: number, h: number): Group => {
    const it = group([at + FRAME.x, FRAME.y, FRAME.z]);
    it.add(piece(fine(block(w + 0.16, h + 0.16, 0.06, 0.015, 2), 0.3), plain('#0F2740', 0.35, { coat: 0.4 }), [0, 0, -0.035]), piece(fine(block(w + 0.02, h + 0.02, 0.012, 0.004, 1), 0.3), plain('#FFFFFF', 0.7), [0, 0, 0]));
    for (const s of [-1, 1]) it.add(piece(rod(0.028, FRAME.y, 12), steel, [s * w * 0.36, -FRAME.y / 2, -0.1]));
    world.add(it);
    return it;
  };
  for (const [at, photo, ratio] of [[uscs, 'images/parede-uscs.webp', 1159 / 1500], [mit, 'images/parede-mit.webp', 1060 / 1500]] as const) {
    const it = holder(at, FRAME.w, FRAME.w * ratio);
    it.add(piece(fine(new PlaneGeometry(FRAME.w, FRAME.w * ratio), 0.4), { kind: 'photo', color: '#E9EEF0', rough: 0.75, scale: FRAME.w, photo, ratio } as Look, [0, 0, 0.012]));
  }
  const going = holder(insper, FRAME.w, FRAME.w * 0.74);
  const month = (i: number, r0: number, r1: number): Shape => {
    const gap = 0.035;
    const [a, b] = [Math.PI / 2 - (i / COURSE) * Math.PI * 2 - gap, Math.PI / 2 - ((i + 1) / COURSE) * Math.PI * 2 + gap];
    const it = new Shape(); it.absarc(0, 0, r1, a, b, true); it.absarc(0, 0, r0, b, a, false); it.closePath();
    return it;
  };
  const ring = group([insper + FRAME.x, FRAME.y, FRAME.z + 0.02]); ring.name = 'meses'; ring.userData.live = true;
  for (let i = 0; i < COURSE; i++) {
    going.add(piece(slab(month(i, 0.5, 0.69), 0.012, 0.003, 1, 6), plain('#A9BFCB', 0.7), [0, 0, 0.006]));
    const it = group([0, 0, 0], piece(slab(month(i, 0.49, 0.7), 0.02, 0.004, 1, 6), gloss('#FF7A2A'))); it.name = `mes${i}`; it.userData.joint = true;
    ring.add(it);
  }
  world.add(ring);

  for (const x of [2.6, 15.3, 25.4, 33.6]) world.add(tree([x, 0, -2.5], 1.35));
  world.add(cable(cableOn(track, 0, L, 0.5)));
  world.add(dressed('gui-hoje', GUI.today, 'backpack').root);

  const lamps: Set3D['lamps'] = [];
  for (const x of GATES) lamps.push({ at: [x, 4.4, -1.2], color: '#FFF1DC', power: 4.2, radius: 0.8 });
  lamps.push({ at: [sx, 3.6, 0.6], color: '#FFF0D0', power: 7, radius: 0.4 });
  for (let x = 2; x < L; x += 6) lamps.push({ at: [x, 6.4, 1.8], color: '#FFF6EA', power: 4.5, radius: 1 });
  return {
    world, lamps,
    probes: { from: [0, 0.3, -2], to: [L, 3.6, 1.2], step: 1.5 },
    info: {
      name: 'formacao',
      key: { from: [5, 9, 8.5], to: [0, 0.9, -1.5], color: '#FFF0D8', power: 1.3, reach: 8.5, soft: 3 },
      rim: { from: [-0.6, 0.6, -0.8], color: '#BFE0FF', power: 1.2 },
      sky: { top: '#A9C9E8', horizon: '#DCE8F0', ground: '#8C9AA8', power: 0.5 },
      fog: { color: '#D3DFE8', from: 15, to: 46 },
      exposure: 0.84, bloom: 0.12, mirror: [15, 2.4, 3], shots: {},
    },
  };
};
