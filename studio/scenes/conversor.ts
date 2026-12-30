import { Group } from 'three';
import { BYE, ROAD } from '../../src/app/domain/journey.ts';
import { ASIDE, hills } from '../../src/world/acts/conversor.ts';
import type { Set3D } from '../build.ts';
import { performer } from '../cast/guests.ts';
import { whiteStrat } from '../cast/strat.ts';
import { DUO, GREEN_STRAP, GUI, dressed } from '../cast/wardrobe.ts';

/** Inside the cable. The landscape is made on the page, from the wave itself; the cast is sculpted. */
export default (): Set3D => {
  const world = new Group();
  const L = ROAD.length;
  world.add(
    dressed('gui', DUO.tv.gui, 'cort').root,
    performer('rafa', { ...DUO.tv.rafa, hands: ['fist', 'relaxed'] }, () => whiteStrat(0.86), GREEN_STRAP, { tilt: 1.02, at: [0.01, -0.03, 0.012], turn: 0.08, neck: [-0.04, 0.1, -0.04], spine: [0.02, 0.08, -0.02], frets: 0.42, strums: -0.03 }).root,
    dressed('gui-aprendiz', GUI.apprentice, 'backpack').root,
  );
  const y = hills(BYE.x, 0);
  return {
    world, lamps: [{ at: [8, 7, 3], color: '#FF9A4A', power: 8, radius: 1 }, { at: [40, 7, 3], color: '#8FC4FF', power: 8, radius: 1 }, { at: [BYE.x - 1.2, y + 2.6, 2.6], color: '#FFE0B8', power: 3.4, radius: 0.5 }, { at: [ASIDE.x + 0.2, hills(ASIDE.x, ASIDE.z) + 2.5, ASIDE.z + 1.6], color: '#FFE0B8', power: 3.4, radius: 0.4 }],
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
