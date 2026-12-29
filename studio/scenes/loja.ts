import { Group, PlaneGeometry, Shape } from 'three';
import { FIRST, JOURNEY, PLAYERS } from '../../src/app/domain/journey.ts';
import type { Set3D } from '../build.ts';
import { acoustic } from '../cast/instruments.ts';
import { plain } from '../cast/people.ts';
import { GUI, dressed } from '../cast/wardrobe.ts';
import { Q, cable, cableOn, floor, lamp, metal, partition, wall, wood, word } from '../kit.ts';
import { POPUPS } from '../popups.ts';
import { ball, block, dice, fine, group, hoop, piece, pill, rod, slab, star } from '../sculpt/shapes.ts';

const RECORDS = [['portfolio', '#F2A81D'], ['quebre-minha-producao', '#E32517'], ['desmonte-uma-ia', '#4D6FD9'], ['banco-plenilunio', '#3A3F86'], ['biblia-aberta', '#7A4A26'], ['natal-exagerado', '#2E9E4F']] as const;

/** A record shop at night. Each project is a record, and its world stands up from the player. */
export default (): Set3D => {
  const world = new Group();
  const rnd = dice(55);
  const { track } = JOURNEY.find((s) => s.id === 'loja')!;
  const L = track.length;
  const oak = wood('#8A5530', '#5F361C', 'x', 2);
  world.add(floor(0, L, { kind: 'wood', color: '#6E4023', color2: '#43240F', rough: 0.3, scale: 1.7, axis: 'x', coat: 0.5 }, { cell: 0.42 }), wall(0, L, plain('#5A2C2E', 0.85), { cell: 0.8 }));
  world.add(partition(0, 1, plain('#2B2F6B', 0.7)), partition(L, -1, plain('#5A2C2E', 0.8), plain('#F3EFE4', 0.5)));

  const tones = ['#E32517', '#FFD15C', '#4D6FD9', '#F3F5F2', '#2E9E4F', '#6AC3FF', '#D9AFA4', '#FF7A2A', '#20242B', '#7A4A26', '#C9A25C', '#3E6E52'];
  const tone = () => tones[Math.floor(rnd() * tones.length)];
  /** A sleeve with a drawing that is only colours: no real record is on these shelves. */
  const sleeve = (k: number, front = true): Group => {
    const it = group();
    const [a, b, c] = [tone(), tone(), tone()];
    it.add(piece(block(k, k, 0.03, 0.006, 1), plain(a, 0.45, { coat: 0.4 })));
    if (!front) return it;
    const n = Math.floor(rnd() * 5);
    if (n === 0) it.add(piece(rod(k * 0.3, 0.012, 24), plain(b, 0.5), [0, 0, 0.02], [Q, 0, 0]), piece(rod(k * 0.15, 0.016, 20), plain(c, 0.5), [0, 0, 0.022], [Q, 0, 0]));
    else if (n === 1) for (let i = 0; i < 4; i++) it.add(piece(block(k * 0.8, k * 0.09, 0.012, 0.003, 1), plain(i % 2 ? b : c, 0.5), [0, k * (0.27 - i * 0.18), 0.02]));
    else if (n === 2) it.add(piece(slab(star(k * 0.34, k * 0.16), 0.012, 0.002), plain(b, 0.5), [0, 0, 0.02]));
    else if (n === 3) it.add(piece(block(k * 0.46, k * 0.46, 0.012, 0.003, 1), plain(b, 0.5), [-k * 0.12, k * 0.1, 0.02], [0, 0, 0.5]), piece(rod(k * 0.17, 0.014, 20), plain(c, 0.5), [k * 0.2, -k * 0.18, 0.022], [Q, 0, 0]));
    else it.add(piece(block(k * 0.94, k * 0.4, 0.012, 0.003, 1), plain(b, 0.5), [0, -k * 0.25, 0.02]), piece(rod(k * 0.16, 0.014, 20), plain(c, 0.5), [k * 0.1, k * 0.16, 0.02], [Q, 0, 0]));
    return it;
  };
  // Shelves on the wall, with covers to the front above and backs in a row below.
  for (let s = 0; s * 4.5 + 1.4 < L - 3.6; s++) {
    const x0 = 1.4 + s * 4.5;
    for (let r = 0; r < 3; r++) {
      const y = 2.5 + r * 1.45;
      world.add(piece(fine(block(4.3, 0.1, 0.5, 0.02, 1), 0.6), oak, [x0 + 2.15, y, -6.05]), piece(fine(block(4.2, 0.035, 0.05, 0.01, 1), 0.6), lamp('#FFC98A', 1.8), [x0 + 2.15, y - 0.07, -5.82]));
      for (let i = 0; i < 4; i++) { const it = sleeve(1.0); it.position.set(x0 + 0.62 + i * 1.03, y + 0.57, -6.0); it.rotation.set(-0.12, 0, 0); world.add(it); }
    }
    for (let i = 0; i < 40; i++) world.add(piece(block(0.045 + rnd() * 0.03, 0.95 + rnd() * 0.05, 0.4, 0.004, 1), plain(tone(), 0.5), [x0 + 0.2 + i * 0.099, 1.05, -6.0], [0, 0, (rnd() - 0.5) * 0.05]));
    world.add(piece(fine(block(4.3, 0.1, 0.55, 0.02, 1), 0.6), oak, [x0 + 2.15, 0.52, -6.05]));
  }
  // The record players: this site on a bigger stand, and then the other five.
  RECORDS.forEach(([id, color], i) => {
    const k = i ? 1 : FIRST;
    const own = group([PLAYERS[i], 0, -2.05]);
    own.scale.setScalar(k);
    world.add(own);
    own.add(piece(fine(block(3.7, 0.62, 2.0, 0.05, 3), 0.35), oak, [0, 0.33, 0]), piece(fine(block(3.5, 0.1, 0.03, 0.01, 1), 0.5), lamp(color === '#3A3F86' ? '#8C9BFF' : color === '#7A4A26' ? '#FFC98A' : color, 1.6, { react: 'kick' }), [0, 0.55, 1.02]));
    own.add(piece(fine(block(2.9, 0.26, 1.75, 0.06, 3), 0.4), plain('#F1EBDC', 0.35, { coat: 0.4 }), [0, 0.77, 0]), piece(rod(0.88, 0.05, 56), metal(), [-0.22, 0.92, 0]));
    own.add(piece(rod(0.09, 0.2, 16), metal(), [1.12, 1.0, -0.5]), piece(rod(0.022, 1.0, 8), metal(), [0.86, 1.08, -0.1], [Q, 0, 0.52]), piece(block(0.1, 0.06, 0.16, 0.015, 1), plain('#20242B', 0.4), [0.62, 1.04, 0.31], [0, 0.5, 0]), piece(pill(0.09, 0.06, 0.3, 16), plain(color, 0.4), [1.12, 0.9, 0.6]));
    const disc = group([PLAYERS[i] - 0.22 * k, 0.97 * k, -2.05]); disc.scale.setScalar(k);
    disc.name = `disco${i}`; disc.userData.live = true;
    disc.add(piece(rod(0.84, 0.03, 56), plain('#141519', 0.22, { coat: 1 })), piece(rod(0.28, 0.036, 32), plain(color, 0.5)), piece(rod(0.03, 0.08, 10), metal()));
    for (const r of [0.42, 0.55, 0.7]) disc.add(piece(hoop(r, 0.004, 40), plain('#3A3D46', 0.3), [0, 0.016, 0], [Q, 0, 0]));
    disc.add(piece(block(0.2, 0.006, 0.05, 0.002, 1), plain('#F3F5F2', 0.5), [0.14, 0.02, 0]));
    world.add(disc);
    const book = POPUPS[id]();
    book.name = `mundo${i}`; book.userData.live = true;
    book.position.set(PLAYERS[i] - 0.22 * k, 1.0 * k, -2.05);
    world.add(book);
    // Its sleeve leans on the counter: the same world, small.
    const cover = group([i ? 1.92 : 2.16, 0.68, 0.75]);
    cover.rotation.set(-0.2, -0.24, 0);
    cover.add(piece(block(1.22, 1.22, 0.05, 0.01, 1), plain(color, 0.4, { coat: 0.5 })));
    const small = POPUPS[id](); small.scale.set(0.46, 0.46, 0.09); small.position.set(0, -0.46, 0.06); cover.add(small);
    own.add(cover);
  });
  // The CD of Gui e Rafa, among all the others.
  const stand = group([44.7, 0, -1.5]);
  stand.add(piece(fine(pill(0.62, 0.95, 0.12, 36, 0.52), 0.35), oak), piece(rod(0.02, 0.4, 8), metal(), [0, 1.1, -0.12], [0.2, 0, 0]));
  world.add(stand);
  const cd = group([44.7, 1.46, -1.42]); cd.name = 'cd'; cd.userData.live = true;
  cd.add(piece(block(1.04, 0.94, 0.07, 0.016), plain('#1B1C20', 0.2, { coat: 1 })), piece(new PlaneGeometry(0.92, 0.92 * (213 / 236)), { kind: 'photo', color: '#C06A30', rough: 0.9, scale: 0.92, photo: 'images/capa-rock-touche.png' }, [0.036, 0, 0.037]));
  world.add(cd);
  // The crates.
  for (const [x, z, turn] of [[47.9, -1.7, 0.08], [49.8, -1.75, -0.06], [48.85, -3.5, 0.02], [50.9, -3.4, -0.1]] as const) {
    const it = group([x, 0, z]); it.rotation.y = turn;
    const lift = z < -3 ? 0.7 : 0.1;
    for (const s of [-1, 1]) { it.add(piece(fine(block(1.7, 0.75, 0.07, 0.015, 1), 0.4), oak, [0, 0.4 + lift, s * 0.62]), piece(fine(block(0.07, 0.75, 1.2, 0.015, 1), 0.4), oak, [s * 0.82, 0.4 + lift, 0])); }
    it.add(piece(block(1.66, 0.06, 1.22, 0.01, 1), oak, [0, 0.06 + lift, 0]));
    for (let i = 0; i < 11; i++) { const c = sleeve(1.05, i > 8); c.position.set((rnd() - 0.5) * 0.08, 0.72 + lift + rnd() * 0.07, -0.48 + i * 0.095); c.rotation.x = -0.16; it.add(c); }
    world.add(it);
  }
  // The highlight of the crates.
  const pay = group([48.85, 1.62, -1.55]); pay.rotation.x = -0.12;
  pay.add(piece(block(1.05, 1.05, 0.05, 0.01, 1), plain('#1D7F96', 0.4, { coat: 0.5 })));
  for (let i = 0; i < 5; i++) pay.add(piece(pill(0.035, 0.3 + (i % 3) * 0.17, 0.9, 10), lamp(i % 2 ? '#FFE081' : '#BFF4FF', 3, { react: 'faulty', phase: i / 5 }), [-0.36 + (i % 2) * 0.16, 0.3 - i * 0.15, 0.04], [0, 0, -Q]));
  pay.add(piece(rod(0.02, 0.6, 6), metal(), [0, -0.7, -0.05])); world.add(pay);

  // A sign, a guitar on the wall, lamps that hang.
  const sign = word('DISCOS', 0.95, lamp('#FF7A4A', 2.6, { react: 'kick' }), { wdth: 115, depth: 0.12, gap: 0.08 }); sign.position.set(2.7, 5.5, -3.4); world.add(sign);
  for (const s of [-1.4, 1.4]) world.add(piece(rod(0.012, 5, 5), plain('#20242B'), [2.7 + s, 8.8, -3.4]));
  const old = acoustic(1.9); old.position.set(52.5, 3.4, -5.9); old.rotation.z = 0.15; world.add(old);
  for (let x = 3; x < L; x += 5.4) world.add(piece(rod(0.014, 4.4, 6), plain('#20242B', 0.6), [x + 0.4, 7.2, -1.8]), piece(rod(0.46, 0.34, 28, 0.1), plain('#2E6E4E', 0.35, { coat: 0.6 }), [x + 0.4, 5.0, -1.8]), piece(rod(0.38, 0.02, 24), lamp('#FFE2B0', 3.2), [x + 0.4, 4.86, -1.8]));
  // Around the first stand there is a ring of small lights, and an arch over it, as on the front of a theatre.
  const [cx, cz] = [PLAYERS[0], -2.05];
  world.add(piece(fine(pill(3.0, 0.1, 0.4, 64), 0.4), plain('#7A1236', 0.4, { coat: 0.6 }), [cx, 0.02, cz + 0.1], [0, 0, 0], [1, 1, 0.62]));
  for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; world.add(piece(ball(0.045, 10), lamp('#FFE9B0', 4, { react: 'chase', phase: (i / 8) % 1 }), [cx + Math.sin(a) * 2.88, 0.09, cz + 0.1 + Math.cos(a) * 2.88 * 0.62])); }
  const arch = (r: number, w: number) => { const it = new Shape(); it.absarc(0, 0, r + w, 0, Math.PI, false); it.absarc(0, 0, r, Math.PI, 0, true); it.closePath(); return it; };
  world.add(piece(slab(arch(2.62, 0.34), 0.16, 0.03, 2, 40), plain('#7A1236', 0.4, { coat: 0.6 }), [cx, 1.95, cz - 1.45]), piece(slab(arch(2.58, 0.04), 0.2, 0.01, 1, 40), metal('#E2B65A', 0.3), [cx, 1.95, cz - 1.44]), piece(slab(arch(2.94, 0.04), 0.2, 0.01, 1, 40), metal('#E2B65A', 0.3), [cx, 1.95, cz - 1.44]));
  for (const s of [-1, 1]) world.add(piece(fine(block(0.42, 1.95, 0.24, 0.03, 2), 0.5), plain('#7A1236', 0.4, { coat: 0.6 }), [cx + s * 2.79, 0.97, cz - 1.45]));
  for (let i = 0; i <= 26; i++) { const a = (i / 26) * Math.PI; world.add(piece(ball(0.058, 12), lamp('#FFE9B0', 4.5, { react: 'chase', phase: (i / 7) % 1 }), [cx + Math.cos(a) * 2.79, 1.95 + Math.sin(a) * 2.79, cz - 1.33])); }

  // The last door lets the morning in.
  world.add(cable(cableOn(track, 0, L, 0.55)));
  world.add(dressed('gui-hoje', GUI.today, 'backpack').root);

  const lamps: Set3D['lamps'] = [];
  for (let x = 3.4; x < L; x += 5.4) lamps.push({ at: [x, 4.5, -1.4], color: '#FFC98A', power: 13, radius: 0.45 });
  lamps.push({ at: [PLAYERS[0], 3.9, 0.4], color: '#FFE2B0', power: 16, radius: 0.5 }, { at: [L - 0.6, 3.5, 0.6], color: '#FFF0CF', power: 14, radius: 0.8 });
  return {
    world, lamps,
    probes: { from: [0, 0.3, -1.2], to: [L, 3, 1.2], step: 1.4 },
    info: {
      name: 'loja',
      key: { from: [-4, 9, 7.5], to: [0, 0.8, -1.6], color: '#FFD9A8', power: 0.78, reach: 8.5, soft: 4 },
      rim: { from: [0.5, 0.6, -1], color: '#FFB070', power: 1.3 },
      sky: { top: '#2A1E30', horizon: '#4A2E34', ground: '#2A160E', power: 0.32 },
      fog: { color: '#2E1A20', from: 16, to: 50 },
      exposure: 1.04, bloom: 0.2, mirror: [20, 2.2, 2.4], shots: {},
    },
  };
};
