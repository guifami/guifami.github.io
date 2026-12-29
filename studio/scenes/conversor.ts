import { Group, Shape, Vector2 } from 'three';
import { BYE, ROAD } from '../../src/app/domain/journey.ts';
import { HILL, LETTERS, POST, hills } from '../../src/world/acts/conversor.ts';
import type { Set3D } from '../build.ts';
import { performer } from '../cast/guests.ts';
import { plain } from '../cast/people.ts';
import { whiteStrat } from '../cast/strat.ts';
import { DUO, GREEN_STRAP, GUI, dressed } from '../cast/wardrobe.ts';
import { Q, lamp, metal, wood, word } from '../kit.ts';
import { ball, block, fine, group, hoop, piece, rod, slab } from '../sculpt/shapes.ts';

/** A board of the post: it ends in a point, and says to whom that way belongs. */
function board(text: string, color: string, way: 1 | -1): Group {
  const it = group();
  const name = word(text, 0.27, plain('#FFF6E2', 0.45), { wdth: 100, depth: 0.03, gap: 0.02 });
  const w = (name.userData['width'] as number) / 2 + 0.14;
  const shape = new Shape(([[-w, -0.21], [w, -0.21], [w + 0.24, 0], [w, 0.21], [-w, 0.21], [-w + 0.07, 0]] as const).map(([x, y]) => new Vector2(x * way, y)));
  name.position.set(way * 0.05, -0.1, 0.055);
  it.add(piece(fine(slab(shape, 0.07, 0.02, 2), 0.2), plain(color, 0.45, { coat: 0.4 })), name);
  for (const x of [-w + 0.17, w - 0.02]) it.add(piece(ball(0.014, 8), metal('#D9DCE2'), [x * way, 0.15, 0.04]));
  return it;
}

/** Inside the cable. The landscape is made on the page, from the wave itself; the cast, the post of the goodbye and his letters are sculpted. */
export default (): Set3D => {
  const world = new Group();
  const L = ROAD.length;
  world.add(
    dressed('gui', DUO.tv.gui, 'cort').root,
    performer('rafa', { ...DUO.tv.rafa, hands: ['fist', 'relaxed'] }, () => whiteStrat(0.86), GREEN_STRAP, { tilt: 1.02, at: [0.01, -0.03, 0.012], turn: 0.08, neck: [-0.04, 0.1, -0.04], spine: [0.02, 0.08, -0.02], frets: 0.42, strums: -0.03 }).root,
    dressed('gui-aprendiz', GUI.apprentice, 'backpack').root,
  );
  const post = group([POST.x, hills(POST.x, POST.z) - 0.3, POST.z]);
  const oak = wood('#9A6232', '#6B3E1B', 'y', 4);
  post.add(piece(fine(rod(0.055, 2.6, 12, 0.05), 0.4), oak, [0, 1.3, 0]), piece(ball(0.085, 14), plain('#FFD21A', 0.4, { coat: 0.4 }), [0, 2.64, 0]));
  const [mine, his] = [board('GUI', '#FF5A1F', 1), board('RAFA', '#2E9E4F', -1)];
  mine.position.set(0.2, 2.28, 0.07); mine.rotation.set(0, -0.1, 0.04);
  his.position.set(-0.24, 1.78, 0.07); his.rotation.set(0, 0.22, -0.1);
  post.add(mine, his);
  world.add(post);
  // Where Rafa goes: a ring on the ground, and a curtain of light around it.
  const stage = group();
  stage.name = 'palco-rafa';
  stage.userData.live = true;
  stage.add(piece(rod(0.62, 0.05, 40), plain('#12361F', 0.3, { coat: 0.8 }), [0, 0.0, 0]), piece(hoop(0.64, 0.028, 48), lamp('#46F07E', 3.2), [0, 0.03, 0], [Q, 0, 0]), piece(hoop(0.86, 0.014, 48), lamp('#46F07E', 1.8), [0, 0.015, 0], [Q, 0, 0]));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; stage.add(piece(rod(0.008, 0.5 + (i % 3) * 0.28, 5), lamp('#46F07E', 1.1), [Math.cos(a) * 0.75, 0.3 + (i % 3) * 0.14, Math.sin(a) * 0.75])); }
  world.add(stage);
  // G, U, I: as tall as two of him, with an edge of light.
  for (const { id } of LETTERS) {
    const it = group();
    it.name = id;
    it.userData.live = true;
    const t = id.at(-1)!.toUpperCase();
    const face = word(t, 2.15, lamp('#FF5A1F', 0.3, { rough: 0.3, coat: 0.6 }), { wdth: 92, depth: 0.1, gap: 0 });
    const body = word(t, 2.15, plain('#8E2408', 0.4, { coat: 0.4 }), { wdth: 92, depth: 0.5, gap: 0 });
    face.position.z = 0.3;
    // A column of its own, like the ones around it, with a line of the cable at its edge.
    const w = (face.userData['width'] as number) + 0.16;
    it.add(body, face, piece(block(w, 4, 0.8, 0.06, 2), plain('#5B2A6E', 0.4), [0, -2.02, 0]), piece(block(w + 0.03, 0.07, 0.83, 0.03, 2), lamp('#FFD21A', 0.9), [0, -0.06, 0]));
    world.add(it);
  }
  const y = hills(BYE.x, 0);
  return {
    world, lamps: [{ at: [8, 7, 3], color: '#FF9A4A', power: 8, radius: 1 }, { at: [40, 7, 3], color: '#8FC4FF', power: 8, radius: 1 }, { at: [BYE.x - 1.2, y + 2.6, 2.6], color: '#FFE0B8', power: 3.4, radius: 0.5 }, { at: [HILL.x + 0.3, hills(HILL.x, HILL.z) + 2.4, HILL.z + 1.8], color: '#9CFFB8', power: 2.6, radius: 0.4 }],
    probes: { from: [0, 0, -5], to: [L, 4, 1], step: 2 },
    info: {
      name: 'conversor',
      key: { from: [6, 9, 8], to: [0, 0.5, -1.5], color: '#FFC890', power: 1.35, reach: 8.5, soft: 3 },
      rim: { from: [0.7, 0.5, -0.9], color: '#FFB347', power: 2.2 },
      sky: { top: '#7A1F2B', horizon: '#F0702A', ground: '#5A1420', power: 0.55, seen: 0.7 },
      fog: { color: '#B23A20', from: 13, to: 40, high: '#5A1420' },
      exposure: 0.95, bloom: 0.28, mirror: [8, 3, 3], shots: {},
    },
  };
};
