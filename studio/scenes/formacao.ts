import { Group } from 'three';
import { GATES, GRAD, JOURNEY } from '../../src/app/domain/journey.ts';
import type { Look } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { graduate, photographer } from '../cast/graduate.ts';
import { plain } from '../cast/people.ts';
import { GUI, dressed } from '../cast/wardrobe.ts';
import { NAVY, SHADE, STONE, plinth, tree } from '../civic.ts';
import { cable, cableOn, floor, lamp, partition, wall } from '../kit.ts';
import { logo } from '../logos.ts';
import { ball, block, fine, group, hoop, piece, pill, rod } from '../sculpt/shapes.ts';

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
  mark('uscs', 2.3, uscs, lamp('#FFFFFF', 0.95));
  mark('mit', 2.1, mit, lamp('#FFFFFF', 0.95));
  mark('insper', 1.46, insper, lamp('#FFFFFF', 0.95));

  // The small stage of the ceremony: two steps, a border of gold, flowers, and the lights of a theatre.
  const { x: sx, z: sz, high } = GRAD;
  const front = -0.62;
  const blue = gloss('#24357F');
  world.add(piece(fine(block(4.3, high, 1.8, 0.03, 2), 0.35), blue, [sx, high / 2, front - 0.9]), piece(fine(block(4.38, 0.05, 1.88, 0.02, 2), 0.3), plain('#C9A268', 0.4, { coat: 0.4 }), [sx, high - 0.024, front - 0.9]));
  world.add(piece(fine(block(3.4, high / 2, 0.36, 0.025, 2), 0.35), blue, [sx, high / 4, front + 0.18]), piece(fine(block(3.44, 0.03, 0.38, 0.012, 1), 0.3), plain('#C9A268', 0.4, { coat: 0.4 }), [sx, high / 2 - 0.014, front + 0.18]));
  for (let i = 0; i < 15; i++) world.add(piece(ball(0.032, 12), lamp('#FFE0A0', 3, { react: 'chase', phase: (i % 2) / 2 }), [sx - 2.03 + i * 0.29, high * 0.72, front + 0.02]));
  // A runner of red goes from the way to where the picture is taken.
  world.add(piece(fine(block(1.0, 0.016, 1.72, 0.006, 1), 0.3), plain('#B3141F', 0.9), [sx, high + 0.009, front - 0.88]));
  for (const s of [-1, 1]) {
    const pot = group([sx + s * 1.78, high, front - 0.42]);
    pot.add(piece(rod(0.17, 0.3, 24, 0.12), STONE, [0, 0.15, 0]));
    for (let i = 0; i < 13; i++) { const [a, r] = [i * 2.4, 0.045 * Math.sqrt(i)]; pot.add(piece(ball(0.075, 12), plain(['#FFD21A', '#FFFFFF', '#FF7A2A'][i % 3], 0.8), [Math.cos(a) * r, 0.46 - r * 0.7 + (i % 2) * 0.03, Math.sin(a) * r]), piece(ball(0.07, 8), plain('#3F8F4A', 0.9), [Math.cos(a + 1) * (r + 0.05), 0.34 - r * 0.3, Math.sin(a + 1) * (r + 0.05)])); }
    world.add(pot);
  }
  // Books at the back, that were read to get here.
  [['#24357F', 0.7], ['#FFD21A', 0.64], ['#F3F5F2', 0.6], ['#E32517', 0.54]].forEach(([color, w], i) => world.add(piece(block(w as number, 0.11, 0.46, 0.025, 2), gloss(color as string), [sx + 1.15, high + 0.06 + i * 0.115, front - 1.3], [0, [0.2, -0.15, 0.1, -0.2][i], 0])));
  const { set: photo, glow } = photographer();
  glow.name = 'clarao'; glow.userData.live = true;
  for (const it of [photo, glow]) { it.position.set(sx + 1.4, 0, 1.0); it.rotation.y = Math.atan2(-1.4, sz - 1.0); world.add(it); }
  world.add(graduate('gui-formando').root);
  // The caps of who finished go up after the picture.
  for (let i = 0; i < 7; i++) {
    const cap = group();
    cap.name = `capelo${i}`; cap.userData.live = true;
    cap.add(piece(pill(0.17, 0.13, 0.2, 20, 0.16), NAVY), piece(block(0.52, 0.035, 0.52, 0.01, 1), NAVY, [0, 0.145, 0]), piece(pill(0.03, 0.025, 0.4, 10), TASSEL, [0, 0.16, 0]));
    cap.add(piece(block(0.2, 0.012, 0.02, 0.004, 1), TASSEL, [0.13, 0.17, 0]), piece(rod(0.02, 0.18, 8, 0.012), TASSEL, [0.24, 0.08, 0]));
    world.add(cap);
  }
  // Leadership and innovation: three rings around the same centre.
  world.add(plinth(1.0, 0.26, [mit, 0, -1.4]), piece(rod(0.05, 0.6, 14), NAVY, [mit, 0.5, -1.4]));
  world.add(piece(pill(0.2, 0.4, 0.95, 24), lamp('#FFD21A', 1.6, { react: 'kick' }), [mit, 1.16, -1.4]));
  [['#F3F5F2', 0.72], ['#FF7A2A', 0.56], ['#FFB62E', 0.41]].forEach(([color, r], i) => {
    const ring = group([mit, 1.36, -1.4]);
    ring.name = `anel${i}`; ring.userData.live = true;
    ring.add(piece(hoop(r as number, 0.05, 56), gloss(color as string)));
    world.add(ring);
  });
  // Digital transformation: a stair of blocks. The last one is still arriving.
  world.add(plinth(1.45, 0.2, [insper, 0, -1.5]));
  for (let i = 0; i < 3; i++) for (let k = 0; k <= i; k++) world.add(piece(block(0.6, 0.6, 0.6, 0.06, 4), [gloss('#FFD21A'), STONE, gloss('#E32517')][(i + k) % 3], [insper - 0.98 + i * 0.67, 0.5 + k * 0.61, -1.5]));
  const last = group();
  last.name = 'bloco'; last.userData.live = true;
  last.add(piece(block(0.6, 0.6, 0.6, 0.06, 4), gloss('#FF7A2A')));
  world.add(last);

  for (const x of [2.4, 4.6, 14.2, 16.6, 25.4, 33.4]) world.add(tree([x, 0, -2.5], 1.35));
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
