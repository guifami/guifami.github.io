import { Group, type Mesh, PlaneGeometry, Shape } from 'three';
import { GATES, GRAD, JOURNEY } from '../../src/app/domain/journey.ts';
import { BYTE, CAPS, COURSE, CRADLE, FRAME, SHEETS, bitAt } from '../../src/world/acts/formacao.ts';
import type { Look } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { graduate } from '../cast/graduate.ts';
import { plain } from '../cast/people.ts';
import { GUI, dressed } from '../cast/wardrobe.ts';
import { NAVY, SHADE, STONE, tree } from '../civic.ts';
import { cable, cableOn, floor, lamp, metal, partition, wall } from '../kit.ts';
import { logo } from '../logos.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { ball, block, fine, group, hose, letters, piece, pill, rod, slab } from '../sculpt/shapes.ts';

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

  // Computer Science: a low stage of white stone. Its front is one byte, that counts while he comes: four bits, a step, and four more.
  const { x: sx, high } = GRAD;
  const front = -0.62;
  world.add(piece(fine(block(BYTE.wide, high, 1.8, 0.03, 2), 0.3), STONE, [sx, high / 2, front - 0.94]), piece(fine(block(BYTE.step, high / 2, 0.4, 0.025, 2), 0.3), STONE, [sx, high / 4, front + 0.16]));
  for (const s of [-1, 1]) world.add(piece(fine(block((BYTE.wide - BYTE.step) / 2 - 0.04, high - 0.03, 0.02, 0.006, 1), 0.3), plain('#0F2740', 0.4), [sx + s * (BYTE.wide + BYTE.step) / 4, high / 2, front - 0.045]));
  const byte = group([sx, high / 2, front - 0.01]); byte.name = 'byte'; byte.userData.live = true;
  const digit = (text: string, look: Look): Mesh => { const [{ shapes, x, width }] = letters(text, 0.2, 700, 100); return piece(slab(shapes, 0.008, 0.002, 1, 8), look, [-x - width / 2, -0.1, 0.03]); };
  for (let i = 0; i < 8; i++) {
    const it = group([bitAt(i), 0, 0]); it.name = `bit${i}`; it.userData.joint = true;
    const back = group([0, 0, 0], digit('1', lamp('#7FF3E6', 1.5))); back.rotation.x = Math.PI;
    it.add(piece(block(BYTE.tile, high - 0.075, 0.05, 0.02, 2), plain('#17395A', 0.35)), digit('0', plain('#8FB2C9', 0.5)), back);
    byte.add(it);
  }
  world.add(byte);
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

  // Digital transformation: sheets of paper that turn, one after the other, into a screen with a chart that goes up.
  const { cols, rows, cell, x: px, y: py, z: pz } = SHEETS;
  world.add(piece(fine(block(cols * cell + 0.7, 0.16, 0.9, 0.05, 3), 0.25), STONE, [insper + px, 0.08, pz]));
  for (const s of [-1, 1]) world.add(bar([insper + px + s * (cols * cell / 2 + 0.05), 0.14, pz], [insper + px + s * (cols * cell / 2 + 0.05), py + rows * cell / 2 + 0.05, pz], 0.03));
  const panel = group([insper + px, py, pz]); panel.name = 'folhas'; panel.userData.live = true;
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const it = group([(c - (cols - 1) / 2) * cell, (r - (rows - 1) / 2) * cell, 0]); it.name = `folha${c}-${r}`; it.userData.joint = true;
    const on = r < SHEETS.chart[c];
    it.add(piece(block(cell - 0.025, cell - 0.025, 0.03, 0.012, 1), plain('#F7F9FA', 0.8), [0, 0, 0.012]), piece(block(cell - 0.025, cell - 0.025, 0.02, 0.008, 1), on ? lamp(c === cols - 1 ? '#7FF3E6' : '#DDF7F5', 1.15) : plain('#12304A', 0.3), [0, 0, -0.018]));
    for (const [y, w] of [[0.05, 0.6], [0, 0.6], [-0.05, 0.36]]) it.add(piece(block(cell * w, 0.012, 0.004, 0.001, 1), plain('#9DB2BF', 0.7), [-(0.6 - w) * cell / 2, y, 0.029]));
    panel.add(it);
  }
  world.add(panel);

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
