import { BoxGeometry, Group, PlaneGeometry } from 'three';
import { BELT, FLOORS, JOURNEY, PRESS, ROBOT, RUSH } from '../../src/app/domain/journey.ts';
import type { Look } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { joint } from '../cast/dog.ts';
import { plain } from '../cast/people.ts';
import { GUI, dressed } from '../cast/wardrobe.ts';
import { DARK_GLASS, GLASS, NAVY, SHADE, STONE, facade, figure, glassTower, plinth, sign, tree } from '../civic.ts';
import { Q, cable, cableOn, lamp, metal } from '../kit.ts';
import { hexagon } from '../modular.ts';
import { crowd } from '../props.ts';
import { ball, block, dice, fine, group, hoop, piece, pill, rod, slab, star } from '../sculpt/shapes.ts';

const STREET = -3.2;
const ORANGE: Look = { ...plain('#FF7A00', 0.32), coat: 0.5 };

/** Morning in the business district. Each promotion is one terrace up, and each delivery stands alone on it. */
export default (): Set3D => {
  const world = new Group();
  const rnd = dice(41);
  const { track } = JOURNEY.find((s) => s.id === 'cidade')!;
  const L = track.length;
  const ground = (x: number): number => track.at(Math.min(L - 0.01, Math.max(0, x))).y;
  const { aprendiz: A, estagio: E, junior: J, pleno: P } = FLOORS;

  world.add(piece(fine(new PlaneGeometry(L + 40, 60).rotateX(-Q), 2.4), plain('#B9C8D6', 0.75), [L / 2, STREET, -22]));
  // Two rows of towers in a calm rhythm, that go up with the path. The far ones melt into the light.
  for (let i = 0; i < 15; i++) world.add(glassTower(2.7, 7.4 + ground(i * 4.6) * 1.15 + [0, 2.2, 0.8, 3][i % 4], 2.4, [0.4 + i * 4.6, STREET, -10.6 - (i % 2) * 1.6], rnd, { glass: i % 3 === 1 ? DARK_GLASS : GLASS }));
  for (let i = 0; i < 20; i++) { const h = 10 + i * 0.34 + [0, 3.4, 1.4, 4.6, 2.2][i % 5]; world.add(piece(fine(block(3, h, 2, 0.05), 2.4), plain(['#A9C0D8', '#BCCDDD', '#9DB6D1'][i % 3], 0.8), [-8 + i * 4.3, STREET + h / 2, -23 - (i % 2) * 3])); }

  // Terraces of white stone on blades, with one line of light on the edge.
  const deck = (a: number, b: number, y: number) => {
    world.add(piece(fine(block(b - a, 0.24, 3.7, 0.04, 2), 0.42), STONE, [(a + b) / 2, y - 0.12, -0.95]), piece(fine(block(b - a - 0.1, 0.14, 3.5, 0.02, 1), 0.9), NAVY, [(a + b) / 2, y - 0.31, -0.95]));
    world.add(piece(fine(block(b - a - 0.2, 0.03, 0.02, 0.005, 1), 0.6), lamp('#FFE3B0', 2), [(a + b) / 2, y - 0.31, 0.81]));
    for (let q = a + 1.4; q < b; q += 5) world.add(piece(fine(block(0.5, 8, 2.2, 0.06, 2), 1), SHADE, [q, y - 4.4, -1.1]));
  };
  const stairs = (a: number, b: number, y0: number, y1: number) => {
    for (let i = 0; i < 5; i++) { const w = (b - a) / 5; const top = y0 + ((y1 - y0) * (i + 1)) / 5; world.add(piece(fine(block(w + 0.02, 0.3, 1.9, 0.03, 2), 0.3), STONE, [a + (i + 0.5) * w, top - 0.15, -0.05]), piece(fine(block(w - 0.06, 0.025, 0.02, 0.005, 1), 0.4), lamp('#FFE3B0', 2.4), [a + (i + 0.5) * w, top - 0.2, 0.905])); }
  };
  deck(-0.4, A[1], 0); stairs(A[1], E[0], 0, E[2]);
  deck(E[0], E[1], E[2]); stairs(E[1], J[0], E[2], J[2]);
  deck(33.95, J[1], J[2]); stairs(J[1], P[0], J[2], P[2]);
  deck(P[0], P[1] + 0.6, P[2]); deck(61.2, L + 0.3, 0);

  const belt = (a: number, b: number, y: number, lights: Look['react']) => {
    world.add(piece(fine(block(b - a, 0.14, 0.86, 0.06, 3), 0.4), STONE, [(a + b) / 2, y + 0.56, -1.05]), piece(fine(block(b - a - 0.1, 0.02, 0.7, 0.005, 1), 0.4), NAVY, [(a + b) / 2, y + 0.64, -1.05]));
    for (let q = a + 0.4; q < b; q += 0.8) world.add(piece(ball(0.028, 8), lamp('#FFB347', 5, { react: lights, phase: (q * 0.4) % 1 }), [q, y + 0.56, -0.61]));
    for (const q of [a + 0.4, b - 0.4]) world.add(piece(block(0.1, 0.5, 0.7, 0.02, 1), SHADE, [q, y + 0.24, -1.05]));
  };
  const sheet = (k = 1): Group => { const it = group(); for (let i = 0; i < 5; i++) it.add(piece(new BoxGeometry(0.44 * k, 0.03, 0.34 * k), plain('#FFFFFF', 0.8), [0, 0.02 + i * 0.034, 0], [0, (rnd() - 0.5) * 0.12, 0])); it.add(piece(block(0.26 * k, 0.006, 0.05, 0.002, 1), ORANGE, [0, 0.175, -0.05])); return it; };

  // First terrace: the door of the company, and paper that a small press learns to stamp alone.
  world.add(facade(3.2, 12, 0, 5.5, -3.3), sign('itau', 2.75, [7.6, 2.2, -3.25]));
  world.add(piece(fine(block(7.6, 1.55, 0.06, 0.02, 1), 0.6), DARK_GLASS, [7.6, 0.95, -3.29]));
  for (let i = 0; i <= 6; i++) world.add(piece(block(0.07, 1.6, 0.1, 0.01, 1), STONE, [3.8 + i * 1.266, 0.95, -3.26]));
  belt(BELT.from, BELT.to, 0, 'led');
  for (let i = 0; i < 4; i++) { const it = sheet(); it.name = `papel${i}`; it.userData.live = true; world.add(it); }
  world.add(group([PRESS, 0, -1.05], piece(fine(block(0.24, 1.7, 0.2, 0.04, 2), 0.4), NAVY, [0, 0.95, -0.55]), piece(fine(block(0.8, 0.26, 1.1, 0.06, 3), 0.4), STONE, [0, 1.82, -0.1]), piece(ball(0.05, 10), lamp('#7CFFB0', 6, { react: 'kick' }), [0.26, 1.84, 0.46])));
  const stamp = group([PRESS, 1.4, -1.0]);
  stamp.name = 'carimbo'; stamp.userData.live = true;
  stamp.add(piece(rod(0.06, 0.5, 14), metal(), [0, 0.2, 0]), piece(pill(0.2, 0.14, 0.3, 24), ORANGE, [0, -0.1, 0]));
  world.add(stamp);
  // The cup of Hacka DOV: first place.
  world.add(plinth(0.78, 0.5, [13.55, 0, -1.15]));
  const cup = group([13.55, 0.5, -1.15]);
  const gold = { ...plain('#FFC21F', 0.22), coat: 1 };
  cup.add(piece(pill(0.2, 0.1, 0.3, 28), NAVY), piece(rod(0.05, 0.22, 14), gold, [0, 0.2, 0]), piece(pill(0.12, 0.36, 0.3, 36, 0.27), gold, [0, 0.3, 0]), piece(slab(star(0.14, 0.068), 0.05, 0.012), plain('#FFFFFF', 0.4), [0, 0.5, 0.21]));
  for (const s of [-1, 1]) cup.add(piece(hoop(0.12, 0.025, 22), gold, [s * 0.27, 0.5, 0]));
  cup.scale.setScalar(2.05);
  world.add(cup);

  // Second terrace: the robot, and the size of the work that it took over.
  world.add(facade(22.6, 27.3, E[2], 4.9, -3.3), sign('itau', 1.75, [24.95, E[2] + 2.75, -3.25]), figure('300', 1.5, [25, E[2], -2.35], ORANGE));
  world.add(plinth(0.72, 0.16, [ROBOT.x, E[2], -1.0]));
  const robot = group([ROBOT.x, E[2], -1.0]);
  robot.name = 'robo'; robot.userData.live = true;
  const [shell, dark] = [plain('#F1EBDC', 0.35, { coat: 0.4 }), plain('#2A2F38', 0.45)];
  // The body is a small amplifier, and the head a pedal with two knobs for eyes.
  const chest = joint('corpo', [0, 0.62, 0]);
  chest.add(piece(block(0.72, 0.62, 0.46, 0.09, 4), shell), piece(block(0.52, 0.36, 0.05, 0.04, 2), { kind: 'grille', color: '#CFB27A', color2: '#8A6A3A', rough: 0.7, scale: 30 }, [0, -0.05, 0.22]));
  for (let i = 0; i < 3; i++) chest.add(piece(pill(0.04, 0.04, 0.3, 12), plain('#2E9E4F', 0.4), [-0.16 + i * 0.16, 0.22, 0.23], [Q, 0, 0]));
  const skull = joint('cabeca', [0, 0.46, 0]);
  skull.add(piece(block(0.52, 0.36, 0.38, 0.08, 4), plain('#7FA9D6', 0.38), [0, 0.18, 0]));
  for (const s of [-1, 1]) skull.add(piece(pill(0.085, 0.07, 0.25, 20), plain('#FFFFFF', 0.35), [s * 0.12, 0.21, 0.19], [Q, 0, 0]), piece(ball(0.035, 10), plain('#17181C', 0.2), [s * 0.12, 0.21, 0.27]));
  skull.add(piece(block(0.16, 0.03, 0.03, 0.01, 1), dark, [0, 0.07, 0.19]), piece(rod(0.014, 0.24, 8), metal(), [0.16, 0.47, 0]), piece(ball(0.05, 12), lamp('#FFD15C', 5, { react: 'kick' }), [0.16, 0.61, 0]));
  chest.add(skull);
  for (const [side, s] of [['bracoE', 1], ['bracoD', -1]] as const) {
    const arm = joint(side, [s * 0.4, 0.14, 0]);
    arm.add(piece(ball(0.09, 14), dark), piece(rod(0.05, 0.42, 12), metal(), [0, -0.22, 0]), piece(hoop(0.085, 0.032, 16), dark, [0, -0.5, 0], [0, 0, 0]));
    chest.add(arm);
  }
  robot.add(chest);
  for (const s of [-1, 1]) robot.add(piece(pill(0.13, 0.12, 0.4, 18), dark, [s * 0.2, 0.0, 0]), piece(rod(0.05, 0.24, 12), metal(), [s * 0.2, 0.22, 0]));
  world.add(robot);

  // Third terrace: a hexagon, because the architecture is one, and more than one hundred people for the workshops.
  for (let i = 0; i < 4; i++) {
    const at = 30.05 + i * 1.32;
    const it = group([at, ground(at + 0.1), 0]);
    it.add(piece(fine(slab(hexagon(0.8), 0.24, 0.045, 4, 2), 0.2), i % 2 ? SHADE : STONE, [0, -0.12, 0], [-Q, 0, 0]), piece(fine(slab(hexagon(0.74), 0.1, 0.03, 3, 2), 0.3), NAVY, [0, -0.27, 0], [-Q, 0, 0]), piece(rod(0.09, 8, 14), SHADE, [0, -4.3, 0]));
    world.add(it);
  }
  world.add(facade(33.9, 42.5, J[2], 5.2, -4.1), sign('itau', 1.75, [35.5, J[2] + 2.95, -4.05]), figure('+100', 1.6, [40.1, J[2] + 2.75, -4.02], ORANGE, { plinth: null }));
  world.add(plinth(0.85, 0.3, [35.1, J[2], -1.45]));
  const core = group([35.1, J[2] + 1.42, -1.45]);
  const ring = slab(hexagon(1.0), 0.2, 0.03, 2, 2);
  core.add(piece(fine(ring, 0.3), NAVY), piece(slab(hexagon(0.74), 0.24, 0.03, 2, 2), STONE), piece(slab(hexagon(0.42), 0.34, 0.03, 2, 2), ORANGE));
  // Six ports, each one with what plugs in it.
  for (let c = 0; c < 6; c++) { const a = (c / 6) * Math.PI * 2; core.add(piece(block(0.24, 0.24, 0.24, 0.05, 3), c % 2 ? plain('#6AC3FF', 0.35) : plain('#FFD21A', 0.35), [Math.cos(a) * 0.96, Math.sin(a) * 0.96, 0.12], [0, 0, a]), piece(block(0.3, 0.05, 0.05, 0.01, 1), lamp('#FFE3B0', 2.5, { react: 'chase', phase: c / 6 }), [Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.16], [0, 0, a])); }
  world.add(core);
  const stands = 7;
  for (let r = 0; r < stands; r++) world.add(piece(fine(block(4.4, 0.2 + r * 0.24, 0.36, 0.02, 1), 0.5), r % 2 ? SHADE : STONE, [40.2, J[2] + 0.1 + r * 0.12, -1.1 - r * 0.33]));
  const people = crowd(38.15, 42.3, -1.1, stands, 0.265, rnd, { y: J[2] + 0.2, rise: 0.24, k: 0.58, colors: ['#FF7A2A', '#F3F5F2', '#4D6FD9', '#1E2E4A', '#8FB4D6'] });
  if (people.count <= 100) throw new Error(`The audience has only ${people.count}`);
  console.log(`plateia: ${people.count} pessoas`);
  world.add(people.group);

  // Fourth terrace: the same belt, and now it runs.
  world.add(facade(47.2, 53, P[2], 5, -3.3), sign('itau', 1.75, [50.1, P[2] + 2.85, -3.25]), figure('15–35%', 1.12, [50.1, P[2] + 1.25, -3.2], ORANGE, { plinth: null, wdth: 84 }));
  belt(RUSH.from, RUSH.to, P[2], 'chase');
  for (let i = 0; i < 6; i++) { const it = group(); it.name = `pacote${i}`; it.userData.live = true; it.add(piece(block(0.42, 0.3, 0.4, 0.05, 3), i % 2 ? STONE : plain('#FFD21A', 0.4), [0, 0.16, 0]), piece(block(0.08, 0.31, 0.41, 0.01, 1), ORANGE, [0, 0.165, 0])); world.add(it); }
  // The lighthouse is a tower of signals, with a lamp that turns.
  const light = group([54.75, P[2], -1.5]);
  for (let i = 0; i < 5; i++) light.add(piece(fine(pill(0.62 - i * 0.075, 0.66, 0.1, 34, 0.55 - i * 0.075), 0.3), i % 2 ? NAVY : STONE, [0, i * 0.66, 0]));
  light.add(piece(pill(0.5, 0.1, 0.4, 30), NAVY, [0, 3.3, 0]), piece(pill(0.24, 0.46, 0.3, 24), lamp('#FFF1C4', 6), [0, 3.4, 0]), piece(pill(0.42, 0.26, 0.6, 30, 0.1), ORANGE, [0, 3.88, 0]));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; light.add(piece(rod(0.02, 0.5, 6), NAVY, [Math.sin(a) * 0.36, 3.62, Math.cos(a) * 0.36])); }
  world.add(light);
  const beam = group([54.75, P[2] + 3.62, -1.5]);
  beam.name = 'feixe'; beam.userData.live = true;
  beam.add(piece(block(0.62, 0.3, 0.05, 0.02, 1), lamp('#FFF6DA', 7), [0.12, 0, 0]));
  world.add(beam);
  world.add(facade(55.5, 59.9, STREET, P[2] - STREET + 2.1, -3.3), figure('20–50%', 0.92, [57.7, P[2] + 0.55, -3.2], ORANGE, { plinth: null, wdth: 78 }));

  for (const [at, y, z] of [[1.1, 0, -1.7], [2.5, 0, -2.1], [18.3, E[2], -1.9], [19.9, E[2], -1.9], [45.7, P[2], -1.9], [62.4, 0, -1.6]] as const) world.add(tree([at, y, z], 1.15));

  world.add(cable(cableOn(track, 0, L, 0.55, 0.05, 0.35)));
  world.add(dressed('gui-aprendiz', GUI.apprentice, 'backpack').root, dressed('gui-estagio', GUI.intern, 'backpack').root, dressed('gui-junior', GUI.junior, 'backpack').root, dressed('gui-hoje', GUI.lead, 'backpack').root);

  return {
    world,
    lamps: [{ at: [9, 7, 5], color: '#FFE0BC', power: 22, radius: 1.2 }, { at: [30, 9, 5], color: '#FFE0BC', power: 22, radius: 1.2 }, { at: [50, 11, 5], color: '#FFE0BC', power: 22, radius: 1.2 }],
    probes: { from: [0, 0.2, -1], to: [L, 7.4, 1], step: 1.8 },
    info: {
      name: 'cidade',
      key: { from: [10, 10, 9.5], to: [0.6, 1, -1.6], color: '#FFE2BE', power: 1.5, reach: 9.5, soft: 3 },
      rim: { from: [-0.7, 0.6, -0.6], color: '#9CD0FF', power: 1.1 },
      sky: { top: '#5DA9EA', horizon: '#FCE6CC', ground: '#9DB2C8', power: 0.6, seen: 1.05 },
      fog: { color: '#F1E6DA', from: 13, to: 40, high: '#DCE8F2' },
      exposure: 0.86, bloom: 0.12, mood: { morning: 0.55 }, mirror: [31, 6, 3], shots: {},
    },
  };
};
