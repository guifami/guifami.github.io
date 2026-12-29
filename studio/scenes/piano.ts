import { Group, PlaneGeometry, Shape, Vector2 } from 'three';
import { BENCH, JOURNEY, PICK } from '../../src/app/domain/journey.ts';
import type { Set3D } from '../build.ts';
import { bag } from '../cast/backpack.ts';
import { LIME, OAK, arch, cross, front } from '../cast/church.ts';
import { grand } from '../cast/instruments.ts';
import { makePerson, plain } from '../cast/people.ts';
import { drums, inFront } from '../cast/squad.ts';
import { stingray } from '../cast/stingray.ts';
import { GUI, dressed } from '../cast/wardrobe.ts';
import { tree } from '../civic.ts';
import { Q, cable, cableOn, floor, lamp, metal, partition } from '../kit.ts';
import { crowd, microphone } from '../props.ts';
import { type P3 } from '../sculpt/sdf.ts';
import { ball, block, dice, fine, group, piece, rod, slab } from '../sculpt/shapes.ts';

const DARK = plain('#20242B', 0.5);
/** Where the street ends and the hall begins, and the platform inside of it. */
const [DOOR, STAGE] = [6.6, { from: 13.9, to: 24.2, high: 0.4, back: -5.0, front: -3.15 }];

/** The desk from where the Bible is read. The book is open. */
function pulpit(): Group {
  const it = group();
  it.add(piece(fine(block(0.86, 0.09, 0.56, 0.02, 2), 0.3), OAK, [0, 0.045, 0]), piece(fine(block(0.56, 0.98, 0.34, 0.03, 3), 0.3), OAK, [0, 0.56, 0]));
  const face = cross(0.5, plain('#F6E7C4', 0.5), 0.55); face.position.set(0, 0.32, 0.185); it.add(face);
  const top = group([0, 1.12, 0.02]); top.rotation.x = 0.34;
  top.add(piece(fine(block(0.88, 0.06, 0.58, 0.02, 2), 0.3), OAK), piece(block(0.88, 0.07, 0.04, 0.012, 1), OAK, [0, 0.05, 0.28]));
  top.add(piece(block(0.6, 0.03, 0.4, 0.008, 1), plain('#3A1C12', 0.5), [0, 0.045, 0]));
  for (const s of [-1, 1]) {
    top.add(piece(block(0.27, 0.05, 0.36, 0.014, 2), plain('#FCF8EC', 0.85), [s * 0.14, 0.075, 0], [0, 0, s * 0.09]));
    for (let l = 0; l < 7; l++) top.add(piece(block(0.19 - (l % 3) * 0.02, 0.003, 0.012, 0.001, 1), plain('#6A6458', 0.9), [s * 0.14, 0.103 + 0.004, -0.13 + l * 0.042], [0, 0, s * 0.09]));
  }
  top.add(piece(block(0.02, 0.004, 0.44, 0.001, 1), plain('#C3121F', 0.6), [0.01, 0.1, 0.05]));
  it.add(top);
  const neck = group([0.34, 1.2, -0.16]); neck.rotation.set(0.5, 0, 0.12);
  neck.add(piece(rod(0.012, 0.42, 8), DARK, [0, 0.2, 0]), piece(ball(0.036, 14), DARK, [0, 0.43, 0]));
  it.add(neck);
  return it;
}

/** An evangelical church, on a morning: its front on the street, and inside the benches, the platform, the band and the piano. */
export default (): Set3D => {
  const world = new Group();
  const { track } = JOURNEY.find((s) => s.id === 'piano')!;
  const L = track.length;
  const rnd = dice(23);

  // The street.
  world.add(floor(0, DOOR, plain('#D8CDB8', 0.9), { cell: 0.34 }));
  world.add(piece(fine(block(DOOR, 0.05, 4.2, 0.02, 1), 0.4), { kind: 'cloth', color: '#7FA35C', color2: '#6C9150', rough: 1, scale: 0.6 }, [DOOR / 2, 0.01, -4.4]), piece(fine(block(1.7, 0.03, 4.4, 0.01, 1), 0.3), plain('#E6DDCB', 0.9), [3.3, 0.035, -2.6]));
  world.add(front(3.3, -4.5));
  // A clear morning over the roof.
  world.add(piece(fine(new PlaneGeometry(DOOR + 1.4, 11), 0.5), lamp('#8FC3F0', 0.95), [DOOR / 2 - 0.4, 5.5, -6.35]));
  for (const [cx, cy, k] of [[0.9, 4.75, 0.8], [5.6, 4.2, 1], [2.1, 6.6, 1.1], [5.0, 7.4, 0.9]] as const) for (const [dx, dy, r] of [[-0.42, 0, 0.24], [0, 0.1, 0.36], [0.4, 0.02, 0.27], [0.72, -0.05, 0.16]] as const) world.add(piece(ball(r * k, 16), lamp('#FFFFFF', 1.0), [cx + dx * k, cy + dy * k, -6.2], [0, 0, 0], [1.15, 0.8, 0.25]));
  for (const [x, z, k] of [[0.75, -3.2, 1.15], [5.9, -3.0, 1.0]] as const) world.add(tree([x, 0, z], k));
  for (let i = 0; i < 16; i++) { const a = rnd(); world.add(piece(ball(0.07 + a * 0.05, 10), plain(['#FFD15C', '#FFFFFF', '#FF9A6B'][i % 3], 0.8), [(i < 8 ? 1.35 : 4.35) + (i % 8) * 0.14 - (i < 8 ? 0 : 0), 0.13 + a * 0.05, -2.5 - rnd() * 0.5])); }

  // The hall. The wall has real openings, so that the morning can come in.
  world.add(floor(DOOR, L, { kind: 'wood', color: '#B98A5A', color2: '#8C5F38', rough: 0.4, scale: 1.7, axis: 'x', coat: 0.3 }, { cell: 0.3 }));
  const face = new Shape();
  face.moveTo(DOOR, 1.27); face.lineTo(L, 1.27); face.lineTo(L, 11); face.lineTo(DOOR, 11); face.closePath();
  const windows = [8.4, 11.6, 15.3, 22.5];
  for (const x of windows) face.holes.push(arch(x, 1.5, 2.1, 2.4));
  world.add(piece(fine(slab(face, 0.3, 0.01, 1, 14), 0.42), LIME, [0, 0, -5.2]));
  // Coloured glass, in plain shapes.
  const glass = ['#FFD98A', '#8CC4F2', '#F5A46B', '#9FD6A8', '#FFF1CC'];
  for (const [n, x] of windows.entries()) {
    world.add(piece(new PlaneGeometry(2.2, 5), lamp('#FFF3D2', 1.2), [x, 4.1, -5.95]));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) world.add(piece(block(0.48, 0.54, 0.02, 0.004, 1), lamp(glass[(i * 2 + j * 3 + n) % 5], 1.25), [x - 0.5 + i * 0.5, 2.4 + j * 0.56, -5.3]));
    for (let j = 0; j < 6; j++) world.add(piece(block(1.5, 0.045, 0.08, 0.01, 1), plain('#8C5F38', 0.6), [x, 2.68 + j * 0.56, -5.22]));
    for (const s of [-1, 1]) world.add(piece(block(0.045, 3.4, 0.08, 0.01, 1), plain('#8C5F38', 0.6), [x + s * 0.25, 3.7, -5.22]));
    world.add(piece(fine(block(1.9, 0.14, 0.5, 0.03, 2), 0.4), LIME, [x, 2.03, -4.95]));
  }
  for (let x = DOOR + 0.5; x < L; x += 1) world.add(piece(fine(block(0.94, 1.25, 0.08, 0.02, 1), 0.5), OAK, [x, 0.65, -4.98]));
  world.add(piece(fine(block(L - DOOR, 0.1, 0.18, 0.02, 1), 0.6), OAK, [(L + DOOR) / 2, 1.3, -4.95]));
  for (const x of [DOOR + 0.35, 10.0, 13.5, 21.2, L - 0.5]) world.add(piece(fine(block(0.36, 0.42, 6, 0.04, 2), 0.6), OAK, [x, 7.4, -3]), piece(fine(block(0.3, 7.4, 0.34, 0.04, 2), 0.6), LIME, [x, 3.7, -4.95]));

  // Rows of benches that look at the platform, and the people who came.
  for (let i = 0; i < 4; i++) {
    const x = 8.0 + i * 1.32;
    const z = -3.0;
    const long = 3.0;
    world.add(piece(fine(block(0.5, 0.07, long, 0.02, 1), 0.4), OAK, [x, 0.46, z]), piece(fine(block(0.07, 0.62, long, 0.02, 1), 0.4), OAK, [x - 0.27, 0.8, z], [0, 0, 0.1]));
    for (const d of [-1, 1]) world.add(piece(fine(slab(new Shape([[-0.36, 0], [0.3, 0], [0.3, 0.5], [0.12, 0.62], [-0.2, 0.7], [-0.34, 1.16], [-0.44, 1.12]].map(([a, b]) => new Vector2(a, b))), 0.07, 0.012, 2), 0.3), OAK, [x, 0, z + d * (long / 2 - 0.02)]));
    const row = crowd(-1.2, 1.3, 0, 1, 0.56, rnd, { k: 1.42 }).group;
    const turned = group([x + 0.02, 0.48, z], row); turned.rotation.y = Q; world.add(turned);
  }

  // The platform, with the cross on a wall of wood that shines from behind.
  const { from, to, high, back, front: edge } = STAGE;
  const mid = (from + to) / 2;
  world.add(piece(fine(block(to - from, high, edge - back, 0.03, 2), 0.35), plain('#5B3A22', 0.6), [mid, high / 2, (edge + back) / 2]), piece(fine(block(to - from + 0.06, 0.05, edge - back + 0.06, 0.02, 2), 0.35), OAK, [mid, high - 0.024, (edge + back) / 2 + 0.02]));
  world.add(piece(fine(block(to - from - 0.1, 0.035, 0.02, 0.006, 1), 0.5), lamp('#FFDFA6', 2.2), [mid, high - 0.11, edge + 0.012]));
  const altar = 18.45;
  for (let i = 0; i < 17; i++) world.add(piece(fine(block(0.15, 5.0, 0.09, 0.012, 1), 0.6), OAK, [altar - 1.64 + i * 0.205, 2.9, -4.86]));
  world.add(piece(fine(block(3.62, 5.12, 0.04, 0.01, 1), 0.6), lamp('#FFD694', 1.25), [altar, 2.9, -4.94]));
  const big = cross(1.95, plain('#FFF9EC', 0.6), 1.35); big.position.set(altar, 2.85, -4.62); world.add(big);
  const halo = cross(2.1, lamp('#FFE9BD', 2.4), 2.3); halo.position.set(altar, 2.775, -4.73); halo.scale.z = 0.2; world.add(halo);
  const desk = pulpit(); desk.position.set(20.35, high, -3.72); world.add(desk);
  // The band has its things there: drums, microphones, two loudspeakers.
  const kit = drums('#A3231C'); kit.position.set(15.0, high, -4.0); kit.scale.setScalar(0.9); world.add(kit);
  for (const [x, z] of [[21.7, -3.7], [22.6, -3.9]] as const) { const mic = microphone(1.75, [x, high, z], false); mic.scale.setScalar(0.62); world.add(mic); }
  for (const x of [14.25, 23.6]) {
    const box = group([x, 2.7, -4.45]); box.rotation.set(0.16, x < 18 ? 0.3 : -0.3, 0);
    box.add(piece(fine(block(0.5, 0.86, 0.42, 0.03, 2), 0.3), DARK), piece(rod(0.17, 0.03, 26), { kind: 'grille', color: '#3A3F49', color2: '#15171B', rough: 0.6, scale: 40 }, [0, -0.16, 0.212], [Q, 0, 0]), piece(rod(0.075, 0.03, 20), { kind: 'grille', color: '#3A3F49', color2: '#15171B', rough: 0.6, scale: 40 }, [0, 0.24, 0.212], [Q, 0, 0]));
    world.add(box);
  }
  for (const [x, z] of [[19.4, -3.5], [23.3, -3.5]] as const) world.add(flowers([x, high, z]));

  // The grand piano. He looks to the right, the keys look to him, and the lid opens to who is watching.
  const wide = grand();
  wide.position.set(BENCH.at + 0.92, 0, BENCH.z);
  const black = plain('#0C0C0F', 0.12, { coat: 1 });
  world.add(wide, piece(fine(block(0.52, 0.12, 1.0, 0.04, 3), 0.2), plain('#1B1B20', 0.5), [BENCH.at, 0.58, BENCH.z]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => piece(rod(0.035, 0.56, 10), black, [BENCH.at + a * 0.18, 0.28, BENCH.z + b * 0.38])));
  // His other instrument of today rests by the tail, on its stand, until he takes it to the show.
  const low = group([PICK.x, PICK.y, PICK.z], stingray(1.08)); low.name = 'baixo-no-tripe'; low.userData.live = true;
  low.rotation.set(-0.2, -0.1, 0.06); low.scale.setScalar(1.16);
  const today = makePerson(GUI.today); today.root.name = 'gui-show'; inFront(today, stingray(1.08));
  world.add(low, today.root, group([PICK.x, 0, PICK.z - 0.02], piece(rod(0.02, 1.0, 8), metal(), [0, 0.5, -0.22], [0.2, 0, 0]), piece(block(0.42, 0.05, 0.3, 0.02, 2), DARK, [0, 0.12, 0.05]), ...[-1, 1].map((s) => piece(rod(0.016, 0.5, 8), metal(), [s * 0.14, 0.2, 0.02], [0.5, 0, s * 0.4]))));
  const load = bag(1); load.name = 'mochila'; load.userData.live = true;
  load.position.set(BENCH.at - 0.95, 0.36, BENCH.z - 0.1); load.rotation.set(0.16, Math.PI + 0.5, 0);
  world.add(load);

  world.add(partition(0, 1, LIME, plain('#F3EFE4', 0.6), { back: -5 }), partition(DOOR, 1, LIME, OAK, { back: -5.2, h: 11 }), partition(L, -1, LIME, plain('#F3EFE4', 0.6), { back: -5 }));
  world.add(cable(cableOn(track, 0, L, 0.6)));
  world.add(dressed('gui-piano', GUI.today).root, dressed('gui-hoje', GUI.today, 'backpack').root);
  return {
    world,
    lamps: [
      { at: [3.3, 4.6, 0.6], color: '#FFF1D8', power: 26, radius: 1.6 }, { at: [3.3, 1.5, -4.75], color: '#FFD694', power: 3, radius: 0.4 },
      { at: [8.4, 5.2, -3.6], color: '#FFE9BE', power: 12, radius: 1 }, { at: [11.6, 5.2, -3.6], color: '#FFE9BE', power: 12, radius: 1 }, { at: [altar, 5.2, -2.9], color: '#FFE3B0', power: 20, radius: 0.8 }, { at: [22.4, 5.2, -3.4], color: '#FFE9BE', power: 13, radius: 1 },
      { at: [10, 5.5, 3], color: '#DCE8F6', power: 9, radius: 1.4 }, { at: [16.2, 5.5, 3], color: '#E8EAF0', power: 13, radius: 1.4 }, { at: [22, 5.5, 3], color: '#DCE8F6', power: 9, radius: 1.4 },
    ],
    probes: { from: [0, 0.3, -1.6], to: [L, 2.6, 1], step: 1.1 },
    info: {
      name: 'piano',
      key: { from: [7, 8.5, -3.2], to: [0, 0.6, -0.6], color: '#FFE6B4', power: 1.5, reach: 8, soft: 3 },
      rim: { from: [0.6, 0.5, -1], color: '#FFE3AC', power: 2.1 },
      sky: { top: '#A9CBEE', horizon: '#FBEBCB', ground: '#C0A27A', power: 0.6 },
      fog: { color: '#F6E4C2', from: 14, to: 60 },
      exposure: 0.8, bloom: 0.18, mirror: [16, 2, 1.6], shots: {},
    },
  };
};

/** White flowers in a tall vase. */
function flowers(at: P3): Group {
  const it = group(at, piece(rod(0.12, 0.42, 22, 0.08), plain('#F6F3EC', 0.4, { coat: 0.5 }), [0, 0.21, 0]));
  for (let i = 0; i < 17; i++) { const [a, r] = [i * 2.4, 0.05 * Math.sqrt(i)]; it.add(piece(ball(0.06, 10), plain(i % 4 ? '#FFFFFF' : '#FFE2A8', 0.85), [Math.cos(a) * r, 0.66 - r * 0.8 + (i % 3) * 0.03, Math.sin(a) * r]), piece(ball(0.055, 8), plain('#5C8F5B', 0.9), [Math.cos(a + 1) * (r + 0.03), 0.5 - r * 0.4, Math.sin(a + 1) * (r + 0.03)])); }
  return it;
}
