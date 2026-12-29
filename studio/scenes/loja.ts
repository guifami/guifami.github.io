import { Group, PlaneGeometry } from 'three';
import { FIRST, JOURNEY, PLAYERS } from '../../src/app/domain/journey.ts';
import { BASE, REPOS, tileAt } from '../../src/world/acts/loja.ts';
import type { Look } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { plain } from '../cast/people.ts';
import { GUI, dressed } from '../cast/wardrobe.ts';
import { cable, cableOn, floor, lamp, metal, partition, wall } from '../kit.ts';
import { EXHIBITS } from '../exhibits.ts';
import { block, fine, group, piece, pill, rod } from '../sculpt/shapes.ts';

const WORKS = ['portfolio', 'quebre-minha-producao', 'desmonte-uma-ia', 'banco-plenilunio', 'biblia-aberta', 'natal-exagerado'] as const;
const WHITE: Look = plain('#EEF4F6', 0.5);
const AQUA = '#5FE0D2';

/** A gallery with almost nothing in it: one white base for each project, a light over it, and one line that goes along the wall. */
export default (): Set3D => {
  const world = new Group();
  const { track } = JOURNEY.find((s) => s.id === 'loja')!;
  const L = track.length;
  const blue = plain('#3A6076', 0.85);
  /** Dark, and without a shadow on the wall. */
  const quiet = lamp('#0F2740', 0.25);
  world.add(floor(0, L, { ...plain('#1B3C50', 0.24), coat: 0.85 }, { cell: 0.42, near: 7 }), wall(0, L, blue, { cell: 0.7, z: -6.3 }));
  world.add(partition(0, 1, blue, WHITE), partition(L, -1, blue, WHITE));
  world.add(piece(fine(block(L, 0.035, 0.05, 0.01, 1), 0.8), lamp(AQUA, 1.5), [L / 2, 0.1, -6.26]));

  WORKS.forEach((id, i) => {
    const k = i ? 1 : FIRST;
    const own = group([PLAYERS[i], 0, -2.05]);
    own.scale.setScalar(k);
    own.add(piece(fine(pill(1.46, BASE, 0.08, 72), 0.22), WHITE), piece(fine(rod(1.475, 0.03, 72), 0.4), lamp(AQUA, 1.6, { react: 'kick' }), [0, 0.12, 0]));
    world.add(own);
    const it = EXHIBITS[id]();
    it.name = `mundo${i}`; it.userData.live = true;
    it.position.set(PLAYERS[i], BASE * k, -2.05);
    world.add(it);
    // One round light over each base.
    world.add(piece(rod(0.008, 5, 6), quiet, [PLAYERS[i], 4.35 * (i ? 1 : 1.2) + 2.6, -1.7]), piece(pill(0.34, 0.12, 0.4, 32), quiet, [PLAYERS[i], 4.35 * (i ? 1 : 1.2), -1.7]), piece(rod(0.28, 0.02, 32), lamp('#FFF4E2', 2.4), [PLAYERS[i], 4.35 * (i ? 1 : 1.2) - 0.005, -1.7]));
  });

  // The CD of Gui e Rafa has a base of its own.
  world.add(piece(fine(pill(0.62, 1.3, 0.08, 40), 0.3), WHITE, [44.7, 0, -1.5]), piece(rod(0.02, 0.4, 8), metal(), [44.7, 1.42, -1.6], [0.2, 0, 0]));
  const cd = group([44.7, 1.8, -1.42]); cd.name = 'cd'; cd.userData.live = true;
  cd.add(piece(block(1.04, 0.94, 0.07, 0.016), plain('#1B1C20', 0.2, { coat: 1 })), piece(new PlaneGeometry(0.92, 0.92 * (213 / 236)), { kind: 'photo', color: '#C06A30', rough: 0.9, scale: 0.92, photo: 'images/capa-rock-touche.png' }, [0.036, 0, 0.037]));
  world.add(cd);

  // The other repositories: one plate for each of them on the wall. They come on one by one, and the first is the one to start with.
  const plates = group([0, 0, 0]); plates.name = 'placas'; plates.userData.live = true;
  for (let i = 0; i < REPOS; i++) {
    const [x, y] = tileAt(i);
    world.add(piece(fine(block(0.8, 0.5, 0.05, 0.04, 2), 0.4), plain('#1B3C50', 0.5), [x, y, -3.42]));
    const it = group([x, y, -3.38], piece(fine(block(0.74, 0.44, 0.03, 0.035, 2), 0.4), i ? lamp('#BFEFEA', 0.75) : lamp('#FF8A3A', 1.1)));
    it.name = `placa${i}`; it.userData.joint = true;
    plates.add(it);
  }
  world.add(piece(fine(block(4.9, 2.36, 0.12, 0.05, 2), 0.5), WHITE, [tileAt(2)[0], tileAt(7)[1], -3.52]));
  for (const s of [-1, 1]) world.add(piece(rod(0.035, 1.2, 14), metal('#C9D6DC', 0.22), [tileAt(2)[0] + s * 1.9, 0.6, -3.55]));
  world.add(plates);

  world.add(cable(cableOn(track, 0, L, 0.55)));
  world.add(dressed('gui-hoje', GUI.today, 'backpack').root);

  const lamps: Set3D['lamps'] = PLAYERS.map((x, i): Set3D['lamps'][number] => ({ at: [x, i ? 4.0 : 4.8, -0.9], color: '#FFF3E0', power: i ? 15 : 24, radius: 0.5 }));
  lamps.push({ at: [44.7, 3.8, 0], color: '#FFF3E0', power: 10, radius: 0.4 }, { at: [tileAt(2)[0], 4.4, -1], color: '#EAF6FF', power: 12, radius: 0.6 });
  for (let x = 3.6; x < L; x += 7) lamps.push({ at: [x, 6.6, 0.6], color: '#CFE9F6', power: 12, radius: 1.4 });
  return {
    world, lamps,
    probes: { from: [0, 0.3, -1.2], to: [L, 3, 1.2], step: 1.4 },
    info: {
      name: 'loja',
      key: { from: [-3, 9, 7.5], to: [0, 0.8, -1.6], color: '#F3F9FF', power: 0.85, reach: 8.5, soft: 4 },
      rim: { from: [0.5, 0.6, -1], color: '#9FEFE6', power: 1.2 },
      sky: { top: '#17384C', horizon: '#3C6B82', ground: '#12303F', power: 0.45 },
      fog: { color: '#1F465B', from: 20, to: 60 },
      exposure: 1.02, bloom: 0.12, mirror: [20, 2.2, 2.4], shots: {},
    },
  };
};
