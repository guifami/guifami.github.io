import type { Group } from 'three';
import type { Look } from '../../src/world/look.ts';
import { block, group, hoop, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { type At, FACE, bench, mm, over } from './bench.ts';
import { plain } from './people.ts';
import { Luthier, line, pegs } from './vintage.ts';

/**
 * The bass that goes with Gui through most of the childhood: a natural Cort of four strings. Its outline was read on a
 * photograph taken from the front, where the frets agree with the real scale, 864 mm.
 */
const Q = Math.PI / 2;
const SCALE = 864;
/** From the pixels of that photograph to millimetres: the nut is 0, and the saddles are at the scale. */
const read = (points: At[]): At[] => points.map(([x, y]) => [(x - 366) * 1.207, -SCALE - (y - 822) * 1.207]);
const BODY: At[][] = [
  read([[343, 571], [325, 565], [308, 545], [298, 515], [294, 488], [293, 470], [287, 461], [274, 466], [262, 482], [255, 515], [262, 560], [272, 598], [270, 645], [252, 690], [236, 725], [232, 752], [240, 790], [262, 825], [300, 848], [345, 862], [400, 866], [440, 858], [475, 835], [492, 800], [495, 770], [485, 735], [468, 705], [455, 670], [452, 645], [460, 625], [474, 608], [480, 595], [475, 582], [462, 577], [450, 585], [438, 605], [420, 618], [400, 621], [391, 615]]),
  read([[391, 615], [343, 571]]),
];
const HEAD: At[][] = [
  [[-20, 0], [-21, 9], [-27, 19], [-37, 30], [-41, 44]], [[-41, 44], [-38, 78], [-33, 112], [-29, 142]],
  [[-29, 142], [-18, 151], [-4, 158], [10, 168], [22, 174], [31, 170], [35, 160]],
  [[35, 160], [35, 130], [38, 92], [41, 56]], [[41, 56], [38, 40], [30, 26], [22.5, 12], [20, 0]],
];
const ASH: Look = { kind: 'wood', color: '#EBCB97', color2: '#B98650', rough: 0.3, scale: 13, axis: 'y', coat: 0.75 };
const MAPLE: Look = { kind: 'wood', color: '#DDB47C', color2: '#BB8A50', rough: 0.36, scale: 11, axis: 'y', coat: 0.5 };
const CHROME: Look = { kind: 'metal', color: '#D6D8DC', rough: 0.2, metal: 0.75 };
const NICKEL: Look = { kind: 'metal', color: '#DAD7D0', rough: 0.3, metal: 0.8 };
const BLACK: Look = { kind: 'metal', color: '#1A1B1E', rough: 0.3, metal: 0.4 };
const SOAP = plain('#111214', 0.42);
const DARK = plain('#0C0D0F', 0.6);

/** Stands up along Y, with the strings facing +Z, as the other instruments. */
export function cort(size = 1, body: Look = ASH): Group {
  const it = new Luthier(740);
  it.it.userData.slack = 0.0007;
  const { up, path } = it.at;
  it.add(piece(slab(path(line(BODY, 9)), mm(42), mm(11), 4), body, [0, 0, FACE - mm(21)]));
  const { top, dots } = it.neck({ scale: SCALE, frets: 24, end: -654, join: -690, nut: 40, last: 62, top: 9, wood: MAPLE });
  dots([3, 5, 7, 9, 12, 15, 17, 19, 21, 24], [12, 24], plain('#F2EEE2', 0.3), 3.3);

  // Two black pickups like bars of soap, each one with its poles hidden, between two screws.
  for (const y of [-701, -790]) {
    it.add(piece(slab(path(([[-44, 13], [-38, 19], [38, 19], [44, 13], [44, -13], [38, -19], [-38, -19], [-44, -13]] as At[]).map(([x, d]): At => [x + 0.6, y + d])), mm(11), mm(3.4), 3), SOAP, [0, 0, over(4.4)]));
    it.screws([[-37, y], [38, y]], over(9.4), NICKEL, 2.4);
  }
  // The bridge: a plate, and four saddles that are pushed by their screws.
  it.add(piece(block(mm(79), mm(54), mm(4), mm(2), 2), CHROME, [mm(0.6), up(-868), over(2)]), piece(block(mm(79), mm(6), mm(14), mm(2), 2), CHROME, [mm(0.6), up(-893), over(7)]));
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 19 + 0.6;
    const y = -SCALE + [-5, -2.6, -1, 1][i];
    it.add(piece(block(mm(16.4), mm(13), mm(10), mm(2.6), 2), { ...CHROME, color: '#C3C5C9', rough: 0.26 }, [mm(x), up(y), over(8.4)]));
    it.add(piece(rod(mm(2.1), mm(893 + y - 8), 8), NICKEL, [mm(x), up((-893 + y - 6) / 2), over(8)]));
    for (const s of [-1, 1]) it.add(piece(rod(mm(1.5), mm(1.6), 8), DARK, [mm(x + s * 5.6), up(y + 1), over(13.6)], [Q, 0, 0]));
  }
  // Four knobs in two rows, with a flat top, and the socket at the edge.
  for (const [x, y] of [[71, -771], [111, -792], [73, -815], [116, -836]] as At[]) {
    it.add(piece(pill(mm(10.6), mm(3), 0.4, 22), CHROME, [mm(x), up(y), FACE], [Q, 0, 0]), piece(pill(mm(9.4), mm(16), 0.18, 24, mm(8.6)), CHROME, [mm(x), up(y), FACE], [Q, 0, 0]), piece(hoop(mm(7), mm(0.5), 20), DARK, [mm(x), up(y), over(16)]));
    it.add(piece(block(mm(1.4), mm(6), mm(0.6), mm(0.2), 1), DARK, [mm(x), up(y + 5), over(16.1)]));
  }

  // The head: two pegs on each side, on a dark face, with the name along it.
  const own = it.head(HEAD, plain('#17120F', 0.3, { coat: 0.5 }), top, { back: MAPLE, lean: 0.18, thick: 14 });
  const places: At[] = [[-24, 52], [-20, 104], [21, 112], [25, 60]];
  pegs(own, places, () => [piece(block(mm(3), mm(24), mm(20), mm(1.4), 2), BLACK), piece(pill(mm(6), mm(4), 0.4, 14), BLACK, [0, 0, 0], [0, 0, Q])], 30, 5);
  for (const [x, y] of places) own.add(piece(pill(mm(10), mm(2.4), 0.5, 18), BLACK, [mm(x), mm(y), 0], [Q, 0, 0]));
  bench(0).sign(own, 'Cort', 13, 760, 84, [8, 122], Q, 0.22, mm(0.6), plain('#E9E2D0', 0.35));
  own.add(piece(block(mm(9), mm(4), mm(4), mm(1), 1), CHROME, [mm(-9), mm(34), mm(2)]));

  it.strings(own, top, { tail: [-893, 10], bridge: [-SCALE, 14.4], half: [28.5, 28.5, 15], pegs: places, radii: [1.35, 1.1, 0.85, 0.65] });
  return it.done([[-95, -431, over(-21)], [0, -918, over(-21)]], size);
}
