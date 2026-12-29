import { Group, PlaneGeometry } from 'three';
import { JOURNEY, SWAP } from '../../src/app/domain/journey.ts';
import { REST } from '../../src/world/acts/troca.ts';
import type { Look } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { cort } from '../cast/cort.ts';
import { feet, fret, strum, wield } from '../cast/guests.ts';
import { acoustic, amplifier, electric } from '../cast/instruments.ts';
import { makePerson, plain, strike } from '../cast/people.ts';
import { whiteStrat } from '../cast/strat.ts';
import { sixties } from '../cast/unplugged.ts';
import { DUO, dressed } from '../cast/wardrobe.ts';
import { Q, cable, cableOn, curtain, floor, lamp, metal, partition, spotlight, truss, wood, word } from '../kit.ts';
import { block, fine, group, hoop, hose, piece, pill, rod } from '../sculpt/shapes.ts';

/** All the browns of an old photograph. */
const SEPIA = { dark: '#2B1A10', deep: '#4A2F1D', brown: '#7A5232', tan: '#A97C50', pale: '#D9B98A', light: '#EAD5AE' };
const old = (color: string, rough = 0.8): Look => plain(color, rough);

/** A small set of drums, in the tones of the photograph. */
function drums(): Group {
  const it = group();
  const [shell, skin, steel] = [old(SEPIA.deep, 0.35), old(SEPIA.light, 0.6), metal('#C9A878', 0.35)];
  const drum = (r: number, d: number, at: [number, number, number], turn: [number, number, number]) => {
    const g = group(at);
    g.rotation.set(...turn);
    g.add(piece(rod(r, d, 34), shell), piece(rod(r * 0.97, 0.012, 34), skin, [0, d / 2 + 0.004, 0]), piece(hoop(r, 0.016, 36), steel, [0, d / 2, 0], [Q, 0, 0]), piece(hoop(r, 0.016, 36), steel, [0, -d / 2, 0], [Q, 0, 0]));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.add(piece(rod(0.008, d * 0.96, 5), steel, [Math.cos(a) * (r + 0.012), 0, Math.sin(a) * (r + 0.012)])); }
    it.add(g);
  };
  drum(0.42, 0.42, [0, 0.43, 0], [Q, 0, 0]);
  drum(0.2, 0.2, [-0.24, 1.0, -0.06], [0.35, 0, -0.1]);
  drum(0.22, 0.22, [0.26, 1.0, -0.06], [0.35, 0, 0.1]);
  drum(0.25, 0.34, [0.72, 0.42, -0.1], [0.05, 0, 0]);
  drum(0.22, 0.14, [-0.66, 0.68, -0.12], [0.12, 0, 0]);
  for (const [x, y, r] of [[-0.82, 1.42, 0.3], [0.84, 1.5, 0.33]] as const) it.add(piece(pill(r, 0.014, 0.5, 36, r * 0.2), metal('#D9B46C', 0.3), [x, y, -0.2], [0.24, 0, x * 0.14]), piece(rod(0.014, y, 8), steel, [x, y / 2, -0.24]));
  const year = word('60', 0.36, old(SEPIA.deep, 0.5), { wdth: 100, depth: 0.012, gap: 0.02 });
  year.position.set(0, 0.25, 0.222);
  it.add(year);
  return it;
}

/** The young grandfather with his bass. He is the same doll of the lesson: the same cap and the same moustache, fifty years before. */
function young(): Group {
  const it = makePerson({
    age: 'adult', face: 'smile', skin: '#CFA176', hair: { cut: 'grey', color: SEPIA.dark, brows: SEPIA.dark }, moustache: SEPIA.dark, hands: ['fist', 'relaxed'],
    outfit: { top: { kind: 'cloth', color: '#6B4A30', color2: '#573A25', rough: 0.9 }, sleeves: 'long', suit: { shirt: old(SEPIA.light, 0.75), tie: old(SEPIA.dark, 0.5), wide: 0.014, notch: 0.5, buttons: 2, lapels: true }, hat: { shape: 'flat', look: { kind: 'cloth', color: SEPIA.deep, color2: '#3A2416', rough: 0.92 }, tilt: -0.14 }, bottom: { kind: 'cloth', color: '#5A3D28', color2: '#4A311F', rough: 0.9 }, tailored: true, shoes: SEPIA.dark, sole: '#1C100A' },
  });
  it.root.name = 'avo-jovem';
  const bass = sixties(1.12);
  strike(it, { hips: { at: [0, it.build.leg * 0.985, 0], turn: [0, 0, 0] }, spine: [0.02, -0.04, 0.02], neck: [0.05, 0, 0.04], legs: feet(it, 0.14, 0.3) });
  wield(it, bass, old(SEPIA.dark, 0.6), { tilt: 0.92, at: [0.015, -0.03, 0.014], turn: 0.1 });
  fret(it, bass, 0.5); strum(it, bass, -0.05);
  it.root.scale.setScalar(1.3);
  it.root.position.set(SWAP.picture + 0.5, 0.52, -3.75);
  return it.root as unknown as Group;
}

/** After the first lessons, a while later: the picture of the band of the grandfather, as big as a stage, and the two stands where everything changes. */
export default (): Set3D => {
  const world = new Group();
  const { track } = JOURNEY.find((s) => s.id === 'troca')!;
  const L = track.length;
  const [wall, deep] = [-2.85, -5.3];
  const paper = plain('#5F938C', 0.88);
  const walnut = wood('#6E4425', '#4A2B15', 'x', 2.4, { coat: 0.35 });
  world.add(floor(0, L, wood('#A9683A', '#7A4522', 'x', 1.7, { coat: 0.35 }), { cell: 0.3 }));
  world.add(partition(0, 1, paper, undefined, { front: -1.15 }), partition(L, -1, paper, undefined, { front: -1.15 }));

  // The wall, with the opening of the picture in it.
  const [w, h, low] = [5.0, 3.75, 0.5];
  const [a, b] = [SWAP.picture - w / 2, SWAP.picture + w / 2];
  const face = (x0: number, x1: number, y0: number, y1: number) => world.add(piece(fine(block(x1 - x0, y1 - y0, 0.16, 0.005, 1), 0.4), paper, [(x0 + x1) / 2, (y0 + y1) / 2, wall - 0.08]));
  face(0, a, 0, 11); face(b, L, 0, 11); face(a, b, 0, low); face(a, b, low + h, 11);
  // Paper of the sixties: rings inside rings, only where there is nothing else to see.
  for (let i = 0; i * 0.92 < L; i++) for (let j = 0; j < 9; j++) {
    const [x, y] = [0.46 + i * 0.92, 1.55 + j * 0.92];
    if (x > a - 0.75 && x < b + 0.75 && y < low + h + 1.25) continue;
    const tones = (i + j) % 2 ? ['#6E9F97', '#5F938C', '#79A79E'] : ['#558982', '#5F938C', '#6E9F97'];
    for (const [k, r] of [0.4, 0.28, 0.15].entries()) world.add(piece(rod(r, 0.012, 34), plain(tones[k], 0.85), [x, y, wall + 0.006 + k * 0.006], [Q, 0, 0]));
  }
  world.add(piece(fine(block(L, 0.92, 0.08, 0.02, 1), 0.4), walnut, [L / 2, 0.46, wall + 0.03]), piece(fine(block(L, 0.07, 0.16, 0.025, 2), 0.4), walnut, [L / 2, 0.95, wall + 0.06]), piece(fine(block(L, 0.16, 0.14, 0.03, 2), 0.4), walnut, [L / 2, 0.08, wall + 0.08]));

  // A frame of gold, as thick as a stage, and a stage inside it.
  const gold = metal('#D9A441', 0.36);
  const mid = low + h / 2;
  for (const s of [-1, 1]) {
    world.add(piece(fine(block(0.3, h + 0.6, 0.34, 0.06, 4), 0.3), gold, [SWAP.picture + s * (w / 2 + 0.14), mid, wall + 0.1]), piece(fine(block(w + 0.58, 0.3, 0.34, 0.06, 4), 0.3), gold, [SWAP.picture, mid + s * (h / 2 + 0.14), wall + 0.1]));
    world.add(piece(fine(block(0.09, h + 0.1, 0.4, 0.03, 3), 0.3), plain('#5A3A1C', 0.5), [SWAP.picture + s * (w / 2 - 0.03), mid, wall + 0.1]), piece(fine(block(w, 0.09, 0.4, 0.03, 3), 0.3), plain('#5A3A1C', 0.5), [SWAP.picture, mid + s * (h / 2 - 0.03), wall + 0.1]));
    for (const t of [-1, 1]) world.add(piece(fine(pill(0.25, 0.12, 0.5, 26, 0.17), 0.2), gold, [SWAP.picture + s * (w / 2 + 0.14), mid + t * (h / 2 + 0.14), wall + 0.24], [Q, 0, 0]));
  }
  const back = group([SWAP.picture, low, 0]);
  back.add(piece(fine(new PlaneGeometry(w + 0.6, h + 0.6), 0.3), old('#B48A5C', 0.9), [0, h / 2, deep]), piece(fine(new PlaneGeometry(w + 0.6, wall - deep).rotateX(-Q), 0.25), wood(SEPIA.brown, SEPIA.deep, 'x', 2, { coat: 0.4 }), [0, 0.012, (wall + deep) / 2]));
  for (const s of [-1, 1]) { back.add(piece(fine(new PlaneGeometry(wall - deep, h + 0.6).rotateY(-s * Q), 0.3), old(SEPIA.deep, 0.9), [s * (w / 2 + 0.12), h / 2, (wall + deep) / 2])); const side = curtain(1.15, h + 0.3, { kind: 'cloth', color: SEPIA.brown, color2: SEPIA.deep, rough: 0.92 }, 3.2); side.position.set(s * (w / 2 - 0.42), 0, deep + 0.75); back.add(side); }
  back.add(piece(fine(new PlaneGeometry(w + 0.6, wall - deep).rotateX(Q), 0.4), old(SEPIA.deep, 0.9), [0, h + 0.1, (wall + deep) / 2]));
  // The instruments of the band wait for whoever is not in this story.
  const kit = drums(); kit.position.set(-1.12, 0.012, deep + 0.95); kit.scale.setScalar(1.12); back.add(kit);
  const guitar = electric(1.2, '#8A5A32'); guitar.position.set(1.72, 0.5, deep + 1.05); guitar.rotation.set(-0.16, -0.2, 0); back.add(guitar, piece(hose([[1.47, 0.03, deep + 1.3], [1.72, 0.34, deep + 1.0], [1.97, 0.03, deep + 1.3]], 0.018, 18, 8), old(SEPIA.dark, 0.5)));
  const amp = amplifier(1.0, 0.85, 0.45, { skin: SEPIA.deep, cloth: '#C9A36C', panel: SEPIA.pale }); amp.position.set(1.78, 0.012, deep + 0.5); amp.rotation.y = -0.15; back.add(amp);
  const mic = group([0.42, 0.012, -3.2]);
  mic.add(piece(rod(0.013, 1.38, 8), metal('#C9A878', 0.35), [0.52, 0.69, 0]), piece(pill(0.15, 0.03, 0.4, 24), old(SEPIA.dark, 0.5), [0.52, 0, 0]), piece(pill(0.06, 0.13, 0.5, 18), { kind: 'grille', color: SEPIA.pale, color2: SEPIA.brown, rough: 0.4, scale: 60 }, [0.52, 1.36, 0], [0.2, 0, 0]));
  back.add(mic);
  world.add(back);
  // The years are written on the back of that stage, in letters of wood.
  const title = word('ANOS 60', 0.33, old(SEPIA.light, 0.6), { wdth: 112, depth: 0.09, gap: 0.05 });
  title.position.set(0, h - 0.78, deep + 0.1);
  back.add(title);
  world.add(young());

  // The two stands, each one with a small step, an amplifier behind, and the colour of who will take what is on it.
  for (const [x, tone, skin] of [[SWAP.gui, '#FF7A2A', '#6B4226'], [SWAP.rafa, '#2E9E4F', '#2E3F4A']] as const) {
    const it = group([x, 0, 0]);
    it.add(piece(fine(pill(0.62, 0.1, 0.4, 44), 0.2), plain(tone, 0.5, { coat: 0.3 }), [0, 0, REST.z]), piece(fine(pill(0.54, 0.02, 0.4, 44), 0.2), plain('#F1DDB4', 0.6), [0, 0.1, REST.z]));
    const dark = plain('#1B1C20', 0.45);
    it.add(piece(rod(0.017, 1.12, 10), dark, [0, 0.66, REST.z - 0.2], [-0.16, 0, 0]));
    for (const s of [-1, 1]) it.add(piece(hose([[0, 0.34, REST.z - 0.13], [s * 0.12, 0.28, REST.z - 0.02], [s * 0.15, 0.29, REST.z + 0.1]], 0.013, 16, 8), dark), piece(hose([[0, 0.42, REST.z - 0.15], [s * 0.2, 0.13, REST.z - (s > 0 ? 0.32 : 0.3)]], 0.014, 10, 8), dark), piece(hose([[0, 1.14, REST.z - 0.27], [s * 0.05, 1.2, REST.z - 0.25], [s * 0.055, 1.24, REST.z - 0.17]], 0.011, 14, 8), dark));
    const box = amplifier(0.86, 0.74, 0.36, { skin, cloth: '#D2AF70', panel: '#D9B061' }, false);
    box.position.set(x === SWAP.gui ? 1.12 : -0.98, 0, wall + 0.42); box.rotation.y = x === SWAP.gui ? -0.16 : 0.16;
    it.add(box);
    world.add(it);
  }
  for (const [name, make] of [['baixo', () => cort(1)], ['guitarra', () => whiteStrat(1)], ['violao-gui', () => acoustic(1)], ['violao-rafa', () => acoustic(1)]] as const) {
    const it = group([0, 0, 0], make());
    it.name = name; it.userData.live = true;
    world.add(it);
  }

  world.add(truss(0.2, L - 0.2, 7.1, -1.4), spotlight([SWAP.gui - 0.6, 6.8, 0.2], [SWAP.gui, 0, -0.9], '#FFE2B8', { react: 'kick', glow: 0.1 }), spotlight([SWAP.rafa + 0.5, 6.8, 0.2], [SWAP.rafa, 0, -0.9], '#FFE2B8', { react: 'kick', glow: 0.1 }));
  world.add(cable(cableOn(track, 0, L, 0.62)));
  world.add(...[dressed('gui-licao', DUO.licao.gui, 'violao'), dressed('rafa-licao', DUO.licao.rafa, 'violao'), dressed('gui-festival', DUO.festival.gui, 'cort'), dressed('rafa-festival', DUO.festival.rafa, 'strat')].map((it) => it.root));
  return {
    world,
    lamps: [
      { at: [SWAP.picture - 1.2, 3.9, -3.1], color: '#FFCB86', power: 6, radius: 0.4 }, { at: [SWAP.picture + 1.2, 3.9, -3.1], color: '#FFD9A0', power: 6, radius: 0.4 }, { at: [SWAP.picture, 2.6, -0.6], color: '#FFEBD4', power: 3, radius: 0.5 },
      { at: [2.2, 5.0, 1.4], color: '#FFE6CC', power: 8, radius: 0.7 }, { at: [SWAP.rafa, 5.0, 1.0], color: '#FFF0DE', power: 10, radius: 0.5 }, { at: [SWAP.gui + 0.3, 5.0, 1.0], color: '#FFF0DE', power: 11, radius: 0.5 }, { at: [L - 1.0, 4.6, 1.0], color: '#FFE0C0', power: 6, radius: 0.6 },
    ],
    probes: { from: [0, 0.2, -1.4], to: [L, 3.2, 1.2], step: 1.0 },
    info: {
      name: 'troca',
      key: { from: [4, 9, 8.5], to: [0, 0.8, -1.4], color: '#FFEAD2', power: 0.8, reach: 8, soft: 4 },
      rim: { from: [-0.4, 0.5, -1], color: '#FFB35C', power: 1.1 },
      sky: { top: '#3E4A50', horizon: '#5A5A54', ground: '#3A2A20', power: 0.3 },
      fog: { color: '#2F4442', from: 20, to: 60 },
      exposure: 1, bloom: 0.17, mirror: [6, 1.8, 2], shots: {},
    },
  };
};
