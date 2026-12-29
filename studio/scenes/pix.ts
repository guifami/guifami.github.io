import { Group, PlaneGeometry } from 'three';
import { JOURNEY, PHONE, SERVICES } from '../../src/app/domain/journey.ts';
import type { Set3D } from '../build.ts';
import { bag } from '../cast/backpack.ts';
import { SEATS, office } from '../cast/office.ts';
import { agent, service, telephone } from '../cast/phone.ts';
import { plain } from '../cast/people.ts';
import { SQUAD, player } from '../cast/squad.ts';
import { GUI, dressed } from '../cast/wardrobe.ts';
import { NAVY, STONE, figure, plinth, sign } from '../civic.ts';
import { Q, cable, cableOn, floor, lamp, metal, partition } from '../kit.ts';
import { setCoarse } from '../sculpt/sdf.ts';
import { ball, block, dice, fine, group, hoop, piece, pill, rod, slab, star } from '../sculpt/shapes.ts';

/** Where the office ends, and how far back the net of the services is. */
const [OFFICE_END, NET] = [12, -2.75];

/** The office of the squad, and then inside the fibre, where payments go by. Every delivery of the team stands alone on its own base. */
export default (): Set3D => {
  const world = new Group();
  const { track } = JOURNEY.find((s) => s.id === 'pix')!;
  const L = track.length;
  world.add(floor(0, L, { kind: 'plain', color: '#16314C', rough: 0.24, coat: 1 }, { cell: 0.42, near: 2.6 }));
  world.add(piece(fine(new PlaneGeometry(L, 14), 0.8), plain('#14304E', 0.7), [L / 2, 6, -7.6]));
  // The fibre: a few threads of glass from one end to the other, with one quiet light in each.
  for (let i = 0; i < 6; i++) {
    const [y, z] = [0.5 + i * 1.5, -6.9];
    world.add(piece(fine(rod(0.12, L, 14).rotateZ(Q), 1.1), { ...plain('#24507A', 0.2), coat: 1 }, [L / 2, y, z]));
    for (let x = 13 + ((i * 3.7) % 5); x < L; x += 8.5) world.add(piece(pill(0.05, 1.1, 0.95, 8), lamp('#9FD8FF', 1.1), [x, y, z + 0.1], [0, 0, Q]));
  }
  world.add(piece(fine(rod(0.045, L, 8).rotateZ(Q), 1), lamp('#7CC8FF', 1.1), [L / 2, 0.02, 1.5]));
  for (let x = 22.9; x < L; x += 16) world.add(piece(fine(block(0.34, 14, 0.34, 0.04, 2), 0.7), STONE, [x, 5, -6.0]));

  world.add(sign('bradesco', 0.8, [23.6, 4.1, -5.6]), sign('bradesco', 0.85, [57.2, 3.6, -5.6]));

  // The floor of the bank where the squad works: nine people, counting Gui, who stands beside the board.
  world.add(office(OFFICE_END, dice(5)));
  const seats = ['ios-1', 'ios-2', 'java', 'android-1', 'android-2'];
  const bench = ['qa-1', 'qa-2', 'qa-3'];
  setCoarse(1.35);
  for (const { id, recipe } of SQUAD) {
    const it = player(id, recipe);
    const [x, z, turn] = seats.includes(id) ? SEATS[seats.indexOf(id)] : [1.1 + bench.indexOf(id) * 1.15, -4.2, 0.12];
    it.root.position.set(x, 0, z); it.root.rotation.y = turn;
    world.add(it.root);
  }
  setCoarse(1);
  world.add(dressed('gui-lider', GUI.lead).root);
  // While he speaks, the backpack waits on the floor.
  const load = bag(1); load.name = 'mochila'; load.userData.live = true;
  load.position.set(5.3, 0.4, -4.55); load.rotation.set(0.16, Math.PI + 0.25, 0);
  world.add(load);

  const coin = (name: string, k = 1): Group => { const it = group(); it.name = name; it.userData.live = true; it.add(piece(pill(0.2 * k, 0.07 * k, 0.4, 26), plain('#F5B92E', 0.3, { coat: 1, soft: 0.3 }), [0, 0, -0.035 * k], [Q, 0, 0]), piece(slab(star(0.1 * k, 0.05 * k), 0.03, 0.006), plain('#FFF1C4', 0.4), [0, 0, 0.08 * k])); return it; };

  // Pix Automático: a loop pedal. One step, and the payment comes back alone.
  world.add(plinth(1.75, 0.18, [14.2, 0, -1.6]), plinth(2.1, 0.18, [20, 0, -1.8]), plinth(1.6, 0.18, [27, 0, -1.6]), plinth(1.75, 0.18, [33.3, 0, -1.65]));
  const loop = group([14.2, 0.16, -1.5]);
  loop.add(piece(fine(block(2.5, 0.75, 1.9, 0.12, 4), 0.35), STONE, [0, 0.42, 0], [0.16, 0, 0]), piece(pill(0.36, 0.12, 0.3, 30), metal(), [0, 0.76, 0.42], [0.16, 0, 0]));
  loop.add(piece(hoop(1.02, 0.075, 48), STONE, [0, 2.3, -0.4]));
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; loop.add(piece(ball(0.075, 10), lamp('#FFE9A8', 5, { react: 'chase', phase: i / 16 }), [Math.sin(a) * 1.02, 2.3 + Math.cos(a) * 1.02, -0.32])); }
  loop.add(piece(rod(0.06, 0.7, 12), metal(), [0, 1.0, -0.4]));
  world.add(loop);
  const button = group([14.2, 1.08, -1.0]); button.name = 'botao'; button.userData.live = true;
  button.add(piece(pill(0.26, 0.2, 0.3, 28), plain('#E32517', 0.3, { coat: 0.6 }))); world.add(button);
  for (let i = 0; i < 4; i++) world.add(coin(`volta${i}`, 1.05));

  // MED 2.0: the tape goes backwards, and brings the money back.
  const deck = group([20, 0.16, -1.9]);
  deck.add(piece(fine(block(3.7, 2.7, 0.7, 0.1, 4), 0.35), STONE, [0, 1.5, 0]), piece(fine(block(3.3, 0.6, 0.06, 0.03, 2), 0.4), NAVY, [0, 0.6, 0.36]));
  for (let i = 0; i < 5; i++) deck.add(piece(block(0.36, 0.2, 0.12, 0.03, 2), i === 1 ? lamp('#FF7A4A', 2.4, { react: 'kick' }) : plain('#F3F5F2', 0.4), [-0.96 + i * 0.48, 0.62, 0.42]));
  deck.add(piece(block(0.7, 0.24, 0.16, 0.03, 2), metal(), [0, 1.18, 0.4]));
  for (const s of [-1, 1]) deck.add(piece(block(2.0, 0.035, 0.05, 0.005, 1), plain('#5A3423', 0.4), [s * 0.72, 1.3, 0.42], [0, 0, s * 0.36]));
  world.add(deck);
  for (const [name, x] of [['rolo-a', 19.02], ['rolo-b', 20.98]] as const) {
    const reel = group([x, 2.21, -1.42]); reel.name = name; reel.userData.live = true;
    reel.add(piece(rod(0.56, 0.06, 40), plain('#5A3423', 0.35), [0, 0, 0], [Q, 0, 0]), piece(hoop(0.72, 0.04, 44), metal(), [0, 0, 0.03]), piece(pill(0.16, 0.12, 0.3, 24), plain('#CC092F', 0.35), [0, 0, 0.03], [Q, 0, 0]));
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; reel.add(piece(block(0.12, 0.6, 0.04, 0.015, 1), metal(), [Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0.05], [0, 0, -a])); }
    world.add(reel);
  }
  for (let i = 0; i < 4; i++) world.add(coin(`resgate${i}`, 0.9));

  // Limits: a fader that only goes up after somebody says yes.
  const board = group([26.6, 0.16, -1.7]);
  board.add(piece(fine(block(2.3, 4.1, 0.4, 0.09, 4), 0.35), STONE, [0, 2.05, 0]), piece(block(0.16, 3.0, 0.06, 0.03, 2), plain('#17181C', 0.4), [0, 2.0, 0.2]));
  for (let i = 0; i < 11; i++) board.add(piece(block(i % 5 ? 0.2 : 0.36, 0.035, 0.02, 0.005, 1), NAVY, [-0.62, 0.62 + i * 0.275, 0.21]));
  world.add(board);
  const cap = group([26.6, 0.8, -1.38]); cap.name = 'fader'; cap.userData.live = true;
  cap.add(piece(block(0.86, 0.44, 0.34, 0.07, 3), plain('#CC092F', 0.35, { coat: 0.5 })), piece(block(0.88, 0.05, 0.36, 0.01, 1), STONE)); world.add(cap);
  // The signal that gives way, as in a railway.
  for (const [name, color, y] of [['pede', '#FFC04D', 1.95], ['pode', '#5BE08A', 2.45]] as const) { const it = group([28.25, y, -1.35]); it.name = name; it.userData.live = true; it.add(piece(ball(0.17, 18), lamp(color, 5))); world.add(it); }
  world.add(piece(rod(0.06, 1.7, 12), metal(), [28.25, 0.85, -1.5]), piece(block(0.5, 1.15, 0.24, 0.1, 3), plain('#20242B', 0.45), [28.25, 2.2, -1.5]));
  for (const y of [1.95, 2.45]) world.add(piece(ball(0.14, 14), plain('#4A4F59', 0.4), [28.25, y, -1.38]));

  // The gate that says no to unauthorized betting houses.
  const gate = group([33.3, 0.1, -1.6]);
  for (const s of [-1, 1]) gate.add(piece(fine(block(0.55, 3.5, 0.7, 0.08, 3), 0.35), STONE, [s * 1.35, 1.75, 0]), piece(ball(0.2, 18), lamp('#FF4A32', 4, { react: 'kick' }), [s * 1.35, 3.66, 0]));
  gate.add(piece(fine(block(3.3, 0.5, 0.75, 0.08, 3), 0.35), NAVY, [0, 3.1, 0]));
  world.add(gate);
  const bars = group([33.3, 0, -1.6]); bars.name = 'grade'; bars.userData.live = true;
  for (let i = 0; i < 6; i++) bars.add(piece(rod(0.065, 2.7, 12), metal(), [-0.92 + i * 0.37, 1.42, 0]));
  for (const y of [0.5, 2.3]) bars.add(piece(rod(0.05, 2.1, 10), metal(), [0, y, 0], [0, 0, Q]));
  world.add(bars);
  // A dice is the message that does not get in.
  const die = group(); die.name = 'dado'; die.userData.live = true;
  die.add(piece(block(0.46, 0.46, 0.46, 0.09, 4), plain('#E32517', 0.3, { coat: 0.6 })));
  for (const [x, y] of [[-0.11, -0.11], [0.11, 0.11], [0, 0], [-0.11, 0.11], [0.11, -0.11]]) die.add(piece(pill(0.04, 0.02, 0.4, 12), plain('#FFFFFF', 0.4), [x, y, 0.222], [Q, 0, 0]), piece(pill(0.04, 0.02, 0.4, 12), plain('#FFFFFF', 0.4), [0.222, y, x], [0, 0, -Q]));
  world.add(die);

  // The Incident: a payment on a telephone as big as a house, and the five services behind it, that do not exist.
  const phone = telephone();
  phone.body.name = 'telefone'; phone.body.userData.live = true;
  for (const it of [phone.body, ...phone.screens]) { it.position.x += PHONE.x; it.position.y += PHONE.foot; it.position.z += PHONE.z; world.add(it); }
  world.add(piece(fine(block(PHONE.w + 0.9, PHONE.foot, 1.0, 0.07, 3), 0.3), STONE, [PHONE.x, PHONE.foot / 2, PHONE.z - 0.1]), piece(fine(block(PHONE.w + 0.8, 0.04, 0.02, 0.006, 1), 0.4), lamp('#FFE3B0', 2.4, { react: 'kick' }), [PHONE.x, PHONE.foot - 0.1, PHONE.z + 0.405]));
  const net = [[PHONE.x + PHONE.w / 2, 3.6], ...SERVICES] as const;
  net.slice(1).forEach(([x, y], i) => {
    const [px, py] = net[i];
    const [dx, dy] = [x - px, y - py];
    world.add(piece(rod(0.055, Math.hypot(dx, dy), 12), lamp('#7FE0FF', 1.7, { react: 'faulty', phase: i / 5 }), [(x + px) / 2, (y + py) / 2, NET], [0, 0, Math.atan2(dy, dx) + Q]));
    const it = service(i); it.position.set(x, y, NET + 0.1); world.add(it);
    for (const [kind, color] of [['mal', '#FF4A32'], ['bem', '#5BE08A']] as const) {
      const mark = group([x, y - 0.36, NET + 0.36]); mark.name = `${kind}${i}`; mark.userData.live = true;
      // Not only the colour: a wave that is broken, or whole.
      for (let k = 0; k < 9; k++) { const h = kind === 'mal' ? [0.03, 0.03, 0.19, 0.025, 0.22, 0.025, 0.03, 0.16, 0.03][k] : 0.06 + 0.09 * Math.abs(Math.sin((k / 8) * Math.PI * 2)); mark.add(piece(block(0.05, h, 0.03, 0.012, 1), lamp(color, 4), [-0.32 + k * 0.08, 0, 0])); }
      world.add(mark);
    }
  });
  // From the last one back to the ground: the net is held by two posts.
  for (const [x, y] of [SERVICES[3], SERVICES[4]]) world.add(piece(rod(0.05, y - 0.5, 12), metal(), [x, (y - 0.5) / 2, NET]), piece(pill(0.36, 0.08, 0.4, 26), STONE, [x, 0.02, NET]));
  for (let i = 0; i < 5; i++) { const it = group(); it.name = `pacote${i}`; it.userData.live = true; it.add(piece(ball(0.105, 16), lamp(i % 2 ? '#FFFFFF' : '#1BE36A', 3.4))); world.add(it); }
  world.add(agent('procura'), agent('conserta'), agent('confere'));

  // What the AI got right, in production.
  world.add(figure('93%', 1.6, [59.2, 0, -2.1], lamp('#FFFFFF', 0.9), { plinth: plain('#CC092F', 0.35, { coat: 0.5 }) }));

  // Messages at full speed.
  for (let i = 0; i < 4; i++) { const it = group(); it.name = `msg${i}`; it.userData.live = true; it.add(piece(pill(0.09, 0.72, 0.95, 14, 0.09), lamp(['#FFE081', '#FFFFFF'][i % 2], 3), [0.36, 0, 0], [0, 0, Q])); world.add(it); }
  world.add(partition(L, -1, NAVY, plain('#FFD21A', 0.5)));
  world.add(cable(cableOn(track, 0, L, 0.5)));
  world.add(dressed('gui-hoje', GUI.lead, 'backpack').root);

  // Daylight and white lamps in the office, and the light of the screen around the telephone.
  const lamps: Set3D['lamps'] = [
    ...[1.9, 4.65, 7.4, 10.15].flatMap((x): Set3D['lamps'] => [{ at: [x, 5.1, -1.6], color: '#FFF4E2', power: 15, radius: 0.9 }, { at: [x, 5.1, -3.7], color: '#FFF4E2', power: 10, radius: 0.9 }]),
    { at: [10.7, 3.0, -6.4], color: '#BFE0FF', power: 9, radius: 0.8 }, { at: [PHONE.x, 3.2, PHONE.z + 1.5], color: '#CFF5DD', power: 5, radius: 0.8 }, { at: [48.7, 3.4, NET + 1.6], color: '#9FD8FF', power: 7, radius: 0.8 },
  ];
  for (let x = 14; x < L; x += 5.5) lamps.push({ at: [x, 5.2, 1.6], color: '#EAF7FF', power: 14, radius: 0.7 }, { at: [x + 2.6, 3.2, -5.4], color: '#7DB8FF', power: 4, radius: 0.7 });
  return {
    world, lamps,
    probes: { from: [0, 0.3, -2], to: [L, 3.6, 1.2], step: 1.5 },
    info: {
      name: 'pix',
      key: { from: [-4, 9, 8], to: [0, 0.8, -1.4], color: '#F2FBFF', power: 0.95, reach: 8.5, soft: 3 },
      rim: { from: [0.5, 0.6, -1], color: '#8CC6FF', power: 1.8 },
      sky: { top: '#1E4A78', horizon: '#2E6296', ground: '#10243C', power: 0.44 },
      fog: { color: '#1C4269', from: 14, to: 46 },
      exposure: 1.0, bloom: 0.16, mirror: [16, 2.4, 3], shots: {},
    },
  };
};
