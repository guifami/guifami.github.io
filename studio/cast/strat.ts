import { type BufferGeometry, type Group, Path, Shape, Vector2 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { block, crease, fine, group, hoop, hose, outline, piece, pill, rod, simple, slab } from '../sculpt/shapes.ts';
import { mark } from './amps.ts';
import { type At, FACE, bench, mm, over, sticker } from './bench.ts';
import { plain } from './people.ts';
import type { Pins } from './strap.ts';

/**
 * Two Stratocasters: the white one, with a rosewood board, of most of the childhood, and the blue one of the final
 * show: a Fender American Professional II in Miami Blue, with a maple neck and a mint pickguard. Every number was measured on the photograph that Gui sent. The frets of the photo agree with the
 * real scale, 648 mm, within 1 mm.
 */
const Q = Math.PI / 2;
const SCALE = 648;
const { up, drawn, sign, taut } = bench(0.611);

const BODY: At[] = [
  [34.4, -448.5], [51.6, -453.5], [69.4, -451.3], [84.4, -442], [93.5, -426.8], [97.5, -409.3], [107.2, -394.9], [124.3, -395.9], [134.4, -410.5], [139, -427.8], [139.4, -445.8], [136.4, -463.5],
  [131.1, -480.6], [124.5, -497.4], [117.8, -514], [115.2, -531.7], [116.9, -549.5], [123, -566.3], [130.5, -582.7], [138.8, -598.6], [145.9, -615.1], [151.7, -632], [157.2, -649.1], [160.9, -666.7],
  [162.6, -684.6], [162, -702.5], [158.8, -720.2], [152.2, -736.8], [142.3, -751.8], [129.4, -764.3], [114.1, -773.5], [97.8, -781.2], [80.2, -784.6], [62.5, -787.7], [44.5, -788.3], [26.6, -789.2],
  [8.6, -789.4], [-7.9, -789.1], [-25.8, -788.3], [-43.7, -786.7], [-61.5, -784.4], [-79.1, -781.2], [-96.1, -775.3], [-112, -767], [-126.5, -756.5], [-140, -744.7], [-150.6, -730.1], [-157.4, -713.6],
  [-160.2, -695.9], [-160, -677.9], [-158.3, -660.1], [-154, -642.7], [-148.3, -625.6], [-141.9, -608.9], [-134.9, -592.3], [-127.9, -575.8], [-121.3, -559.1], [-115.7, -542.1], [-112.9, -524.4],
  [-113.3, -506.5], [-117, -489], [-122.2, -471.8], [-127.7, -454.7], [-132.5, -437.4], [-136.6, -419.9], [-139.4, -402.2], [-139.3, -384.4], [-136.8, -366.7], [-131, -349.8], [-119.8, -336],
  [-107.9, -330.8], [-99.4, -333.1], [-93.6, -339.8], [-92, -348.6], [-90.4, -366.6], [-86.2, -383.8], [-75, -397.7], [-61.8, -406.4], [-46, -409], [-34.4, -404.6], [-27.4, -399.2],
];
const GUARD: At[] = [
  [29.2, -459.7], [39.7, -465.2], [51, -469], [62.9, -470.3], [74.7, -468.5], [85.7, -463.7], [95.2, -456.5], [103.1, -447.5], [108.4, -436.7], [112.1, -425.4], [114.3, -414.6], [117.4, -411.5], [120.9, -415.2],
  [124.2, -426], [125.6, -437.9], [125, -449], [122.9, -460.3], [119.8, -470.7], [116.1, -481.3], [111.3, -492.3], [106.9, -503.1], [103.4, -514.7], [101, -525.9], [100.4, -537.6], [101.6, -548.5], [104.6, -560],
  [108.6, -571.3], [113, -582.5], [118.2, -593.2], [123.4, -604], [128.2, -615], [132.7, -626.1], [137.3, -637.1], [141.2, -648.5], [144.3, -659.9], [146.4, -671.8], [144.9, -683.3], [137, -689.3], [126, -685.8],
  [116.4, -678.7], [107.3, -670.9], [98, -663.3], [88.3, -656.3], [77.5, -651.1], [65.8, -648.7], [53.9, -647.9], [4, -647.7], [-45.4, -647.5], [-56.4, -643], [-64.4, -634.1], [-69.7, -623.4], [-72, -611.7],
  [-72.6, -599.8], [-71.2, -587.9], [-68.4, -576.9], [-64.9, -565.4], [-60.4, -554.4], [-56, -543.2], [-52, -531.9], [-48.6, -520.4], [-45.9, -508.8], [-44.5, -496.9], [-44.6, -484.9], [-45.5, -473],
  [-46.8, -463.3], [-49.1, -451.5], [-51.1, -439.7], [-44.9, -431.3], [-33.6, -435.3], [-27, -437],
];
const HEAD: At[] = [
  [21.4, 0], [22.6, 9], [23.9, 21.6], [27.8, 30.8], [33.2, 39.1], [37.1, 42.2], [41.3, 44.8], [45, 48.2], [47.8, 52.1], [48.2, 57.1], [47.2, 67], [45.7, 76.9], [43.5, 86.6], [41.1, 96.2], [39.2, 106], [37.2, 115.8],
  [35.7, 125.7], [35.8, 130.7], [38.2, 135], [42.3, 137.7], [50.3, 143.6], [55.4, 152.1], [57.4, 161.8], [56, 171.7], [51, 180.2], [43.5, 186.8], [34.1, 189.9], [25.5, 189], [17.1, 183.8], [10.5, 176.3], [5.9, 167.6],
  [3, 158.1], [-2.6, 139.1], [-8.2, 120.4], [-13.9, 101.2], [-19.5, 82.1], [-25, 63.1], [-30, 46], [-32.4, 38], [-33.8, 33.6], [-34.1, 28.7], [-33, 24], [-30.4, 20.4], [-26.6, 17.4], [-23.4, 13.8], [-21.8, 8], [-21.4, 0],
];
const SCREWS: At[] = [[-44.5, -437.3], [35.5, -469], [118.3, -420.3], [110.2, -480.5], [103.1, -574.8], [125.6, -624.4], [136.8, -681], [-48.2, -642], [-65.8, -590.2], [-49.3, -539]];
const KNOBS: At[] = [[55.5, -613.2], [94, -636.3], [126.8, -667.6]];
/** Middle of each pickup, and how much it is turned: the one of the bridge is slanted. */
const PICKUPS: [At, number][] = [[[0, -489.8], 0], [[0, -549.4], 0], [[0.4, -607], -0.182]];
/** Where each string rests, from the lowest to the highest: on the bridge, on the nut, and at its peg. */
const STRINGS: { x: number; y: number; nut: number; peg: At; r: number }[] = [
  { x: -26.4, y: -654.5, nut: -17.4, peg: [-19.4, 42.4], r: 0.75 }, { x: -15.6, y: -653, nut: -10.5, peg: [-12.4, 66.2], r: 0.62 }, { x: -5, y: -651.5, nut: -3.5, peg: [-5.2, 89.6], r: 0.5 },
  { x: 5.6, y: -653, nut: 3.5, peg: [2, 113.4], r: 0.42 }, { x: 16.2, y: -651.5, nut: 10.4, peg: [9, 137], r: 0.34 }, { x: 26.8, y: -650, nut: 17.4, peg: [16.4, 161.4], r: 0.28 },
];

const BLUE: Look = { ...plain('#009CD0', 0.14), coat: 1 };
const MINT = plain('#D9DDB4', 0.32, { coat: 0.5 });
const AGED = plain('#E6DCAE', 0.36);
const MAPLE: Look = { kind: 'wood', color: '#E79A3C', color2: '#CC7D2A', rough: 0.3, scale: 11, axis: 'y', coat: 0.7 };
const BOARD: Look = { ...MAPLE, color: '#ECA54A', color2: '#D98F38' };
const CHROME: Look = { kind: 'metal', color: '#D3D5D9', rough: 0.14, metal: 1 };
const NICKEL: Look = { kind: 'metal', color: '#DAD7D0', rough: 0.3, metal: 1 };
/** What changes from one to the other: body, pickguard, plastic parts, board, its dots, and the names on the head. */
interface Dress { body: Look; guard: Look; caps: Look; board: Look; dots: Look; neck: Look; names?: boolean; slack: number }
const DARK = plain('#121316', 0.6);
const MIAMI: Dress = { body: BLUE, guard: MINT, caps: AGED, board: BOARD, dots: plain('#0B0A0A', 0.4), neck: MAPLE, names: true, slack: 0.0004 };
const WHITE: Dress = {
  body: { ...plain('#F6F5F0', 0.14), coat: 1 }, guard: plain('#FCFCFA', 0.3, { coat: 0.6 }), caps: plain('#FFFFFF', 0.34),
  board: { kind: 'wood', color: '#4A2A1C', color2: '#2A1710', rough: 0.42, scale: 14, axis: 'y' }, dots: plain('#F2E9D3', 0.3), neck: { ...MAPLE, color: '#E3B878', color2: '#CB9A58' }, slack: 0.0007,
};

const width = (y: number): number => 42.8 + (-y / 466) * 13;
const fret = (n: number): number => -SCALE * (1 - 2 ** (-n / 12));

/** The body is cut on a slope where the arm rests, and hollow behind, where it meets the ribs. */
function contours(g: BufferGeometry, back: number, thick: number): BufferGeometry {
  const p = g.attributes['position'];
  const beyond = ([ax, ay]: At, [bx, by]: At, x: number, y: number) => Math.max(0, ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / Math.hypot(bx - ax, by - ay));
  const within = (v: number) => Math.min(1, Math.max(0, v));
  for (let i = 0; i < p.count; i++) {
    const [x, y] = [p.getX(i) / mm(1), (p.getY(i) - up(0)) / mm(1)];
    const arm = Math.min(18, (beyond([-30, -800], [-168, -575], x, y) / 62) ** 1.6 * 14);
    const ribs = Math.min(13, (beyond([-50, -700], [-55, -330], x, y) / 62) ** 1.7 * 12) * within((-370 - y) / 70) * within((y + 690) / 80);
    const t = (p.getZ(i) - back) / thick;
    p.setZ(i, p.getZ(i) - mm(arm) * t + mm(ribs) * (1 - t));
  }
  return crease(g, 0.6);
}
/** A screw that is seen from the front, with its cross. */
const screw = (it: Group, [x, y]: At, r: number, z: number, look: Look): void => void it.add(piece(pill(mm(r), mm(r * 0.5), 0.5, 10), look, [mm(x), up(y), z], [Q, 0, 0]));
const stadium = (w: number, h: number): Shape => {
  const [a, r] = [mm(w / 2 - h / 2), mm(h / 2)];
  const s = new Shape();
  s.moveTo(-a, -r); s.lineTo(a, -r); s.absarc(a, 0, r, -Q, Q, false); s.lineTo(-a, r); s.absarc(-a, 0, r, Q, Q * 3, false);
  return s;
};

/** Stands up along Y, with the strings facing +Z, as the other instruments. The origin is the middle of the body. */
export const whiteStrat = (size = 1): Group => strat(size, WHITE);
export function strat(size = 1, { body, guard, caps, board, dots, neck: maple, names, slack }: Dress = MIAMI): Group {
  const it = group();
  // Its parts are small, and Gui looks at it closely: the builder may move the surface less than in the figures.
  it.userData.slack = slack;
  const thick = mm(44.5);
  it.add(piece(contours(fine(slab(drawn(BODY, 190), thick, mm(11), 5), 0.032).translate(0, 0, FACE - thick / 2), FACE - thick, thick), body));
  it.add(piece(slab(drawn(GUARD, 170), mm(2.6), mm(0.9), 1), guard, [0, 0, over(1.1)]));
  const skin = over(2.4);
  for (const at of SCREWS) screw(it, at, 2.5, skin, NICKEL);

  // The neck: maple, with the board and the frets, and a heel over the guard.
  const heel = -470.5;
  const blade = (inset = 0) => {
    const s = new Shape();
    const [a, b] = [mm(width(heel) / 2 - inset), mm(width(0) / 2 - inset)];
    s.moveTo(-a, up(heel + 5)); s.quadraticCurveTo(-a, up(heel + 1), -a + mm(4), up(heel + 0.8)); s.quadraticCurveTo(0, up(heel - 1.2), a - mm(4), up(heel + 0.8)); s.quadraticCurveTo(a, up(heel + 1), a, up(heel + 5));
    s.lineTo(b, up(0)); s.lineTo(-b, up(0)); s.closePath();
    return s;
  };
  const top = over(9.6);
  it.add(piece(slab(blade(0.4), mm(21), mm(9.5), 4, 5), maple, [0, 0, top - mm(5.4) - mm(10.5)]), piece(slab(blade(), mm(6), mm(1.3), 2, 5), board, [0, 0, top - mm(3)]));
  for (let n = 1; n <= 22; n++) it.add(piece(rod(mm(1.15), mm(width(fret(n)) - 1), 6), NICKEL, [0, up(fret(n)), top + mm(0.35)], [0, 0, Q]));
  for (const n of [3, 5, 7, 9, 12, 15, 17, 19, 21])
    for (const x of n === 12 ? [-10.6, 10.6] : [0]) it.add(piece(rod(mm(3.2), mm(0.5), 14), dots, [mm(x), up((fret(n) + fret(n - 1)) / 2), top + mm(0.3)], [Q, 0, 0]));
  it.add(piece(block(mm(42.4), mm(4), mm(7), mm(0.8), 1), plain('#F2EEE2', 0.35), [0, up(2.6), top - mm(1)]));

  // The head, with its six pegs on one side.
  const face = top - mm(8);
  it.add(piece(slab(drawn(HEAD, 120), mm(14), mm(1.6), 2), maple, [0, 0, face - mm(7)]));
  const lean = Math.atan2(35.8, 119);
  STRINGS.forEach(({ peg: [x, y] }, i) => {
    it.add(piece(pill(mm(7.4), mm(2.6), 0.5, 20), CHROME, [mm(x), up(y), face], [Q, 0, 0]), piece(pill(mm(4.4), mm(3.4), 0.3, 16), CHROME, [mm(x), up(y), face + mm(2)], [Q, 0, 0]), piece(rod(mm(3), mm(11 - i * 0.7), 14), NICKEL, [mm(x), up(y), face + mm(8.5 - i * 0.35)], [Q, 0, 0]));
    it.add(piece(rod(mm(1.1), mm(0.4), 8), DARK, [mm(x), up(y), face + mm(14.1 - i * 0.7)], [Q, 0, 0]));
    for (const h of [5.4, 6.6]) it.add(piece(hoop(mm(3.2), mm(0.6), 14), NICKEL, [mm(x), up(y), face + mm(h)]));
    // Away from the peg, square to their line: the shaft, a collar and the button.
    const key = group([mm(x), up(y), face - mm(9)]);
    key.rotation.z = -lean;
    key.add(piece(rod(mm(2.2), mm(20), 10), CHROME, [mm(-13), mm(1.5), 0], [0, 0, Q]), piece(pill(mm(3.2), mm(2.6), 0.4, 12), CHROME, [mm(-10.5), mm(1.5), 0], [0, 0, Q]));
    const button = outline([[-6.2, -5.4], [-5.4, 4.6], [-2.6, 8.8], [2.2, 9.4], [5.2, 6.6], [6, 0], [5.2, -6.4], [1.8, -9.4], [-3, -9]].map(([bx, by]): At => [mm(bx), mm(by)]), 30);
    key.add(piece(slab(button, mm(6), mm(2.4), 3), { ...CHROME, color: '#C6C8CB', rough: 0.24 }, [mm(-21.5), mm(2.6), 0], [0.35 - i * 0.05, 0, 0]));
    it.add(key);
  });
  it.add(piece(block(mm(12.5), mm(4), mm(3), mm(1), 1), CHROME, [mm(15), up(68), face + mm(5)]), piece(rod(mm(1.8), mm(5), 8), CHROME, [mm(15), up(68), face + mm(2.5)], [Q, 0, 0]));
  for (const x of [10.2, 19.8]) it.add(piece(block(mm(1.4), mm(4.4), mm(1), mm(0.2), 1), DARK, [mm(x), up(68), face + mm(6.2)]));
  it.add(sticker(outline(([[0.6, 28.4], [4, 22], [5.6, 15.6], [3.6, 11.6], [0.8, 10.8], [-2, 11.6], [-3.6, 15.6], [-2.4, 22]] as At[]).map(([x, y]): At => [mm(x), up(y)]), 24), plain('#3B1409', 0.7), face + mm(0.2)));
  // The name goes up along the edge of the head.
  const ink = plain('#4B3A1C', 0.35);
  const [c, s] = [Math.cos(1.745), Math.sin(1.745)];
  const place = (p: Vector2) => new Vector2(mm(34) + p.x * c - p.y * s, up(77) + p.x * s + p.y * c);
  if (names) it.add(sticker(mark('fender', mm(47)).ink.map((shape) => { const own = new Shape(simple(shape.getPoints(), mm(0.05)).map(place)); own.holes.push(...shape.holes.map((hole) => new Path(hole.getPoints().map(place)))); return own; }), ink, face + mm(0.25)));
  sign(it, 'STRATOCASTER', 2.5, 700, 90, [31.6, 101.5], 1.745, 0, face + mm(0.25), ink);
  // Three lines too small to be read, near the tip.
  for (const [x, long] of [[31.4, 9.6], [34.2, 7.4], [37, 9.6]]) it.add(piece(block(mm(1), mm(long), mm(0.3), mm(0.1), 1), ink, [mm(x), up(166), face + mm(0.2)]));

  // Three pickups with six poles.
  for (const [[x, y], turn] of PICKUPS) {
    const own = group([mm(x), up(y), skin]);
    own.rotation.z = turn;
    own.add(piece(slab(stadium(70, 18), mm(7.4), mm(1.8), 2, 7), caps, [0, 0, mm(2.2)]));
    for (let i = 0; i < 6; i++) own.add(piece(rod(mm(2.5), mm(0.9), 14), { ...NICKEL, color: '#8E8C88' }, [mm((i - 2.5) * 10.5), 0, mm(6.2)], [Q, 0, 0]), piece(hoop(mm(2.6), mm(0.35), 14), DARK, [mm((i - 2.5) * 10.5), 0, mm(6)]));
    for (const side of [-1, 1]) own.add(piece(pill(mm(2.4), mm(1.4), 0.5, 10), NICKEL, [mm(side * 38.4), 0, 0], [Q, 0, 0]));
    it.add(own);
  }

  // Three knobs with their numbers, and the switch of five places.
  KNOBS.forEach(([x, y], i) => {
    const own = group([mm(x), up(y), skin]);
    own.rotation.z = 0.5 - i * 0.4;
    own.add(piece(pill(mm(12.8), mm(5), 0.3, 26, mm(10.4)), caps, [0, 0, 0], [Q, 0, 0]), piece(pill(mm(9.2), mm(14), 0.25, 24, mm(7.6)), caps, [0, 0, mm(1)], [Q, 0, 0]));
    for (let n = 0; n < 10; n++) { const a = (n / 10) * Math.PI * 1.8; own.add(piece(block(mm(0.8), mm(1.9), mm(0.3), mm(0.1), 1), plain('#5E512B', 0.5), [Math.sin(a) * mm(10.8), Math.cos(a) * mm(10.8), mm(3.9)], [0, 0, -a])); }
    it.add(own);
  });
  const slot = -0.748;
  it.add(piece(block(mm(27), mm(1.7), mm(0.5), mm(0.2), 1), DARK, [mm(97), up(-592.2), skin + mm(0.3)], [0, 0, slot - 0.07]));
  screw(it, [82.9, -577], 2.5, skin, NICKEL); screw(it, [111.2, -607.4], 2.5, skin, NICKEL);
  it.add(piece(block(mm(3), mm(1.2), mm(9), mm(0.3), 1), CHROME, [mm(96), up(-591.2), skin + mm(4)], [0, 0, slot]), piece(pill(mm(3.6), mm(10), 0.5, 14, mm(2.6)), caps, [mm(96), up(-591.2), skin + mm(6)], [Q, 0, 0]));

  // The bridge: a plate that floats, bent up behind, with six saddles and the arm.
  const plate = new Shape();
  plate.moveTo(mm(-37.5), up(-677)); plate.lineTo(mm(47), up(-677)); plate.lineTo(mm(47), up(-653.5)); plate.lineTo(mm(38.8), up(-652.5)); plate.lineTo(mm(38.8), up(-640)); plate.quadraticCurveTo(mm(38.8), up(-635), mm(33.8), up(-635));
  plate.lineTo(mm(-32.5), up(-635)); plate.quadraticCurveTo(mm(-37.5), up(-635), mm(-37.5), up(-640)); plate.closePath();
  it.add(piece(slab(plate, mm(3), mm(0.7), 2, 6), CHROME, [0, 0, over(5)]), piece(block(mm(84.5), mm(2.8), mm(11), mm(0.8), 2), CHROME, [mm(4.75), up(-675.6), over(9)]));
  for (const x of [-28.4, 30]) it.add(piece(pill(mm(4.8), mm(5), 0.35, 18), CHROME, [mm(x), up(-638.4), over(3.6)], [Q, 0, 0]), piece(rod(mm(2), mm(0.6), 6), DARK, [mm(x), up(-638.4), over(8.7)], [Q, 0, 0]));
  const steel: Look = { kind: 'metal', color: '#C2C1BE', rough: 0.24, metal: 1 };
  for (const { x, y } of STRINGS) {
    it.add(piece(block(mm(10.2), mm(20), mm(3), mm(1.1), 2), steel, [mm(x), up(y - 6.5), over(11.6)]), piece(block(mm(10.2), mm(4), mm(6.6), mm(1.2), 2), steel, [mm(x), up(y + 1.6), over(9.8)]));
    it.add(piece(block(mm(3.2), mm(6), mm(0.6), mm(0.2), 1), DARK, [mm(x), up(-659.4), over(13)]));
    for (const side of [-1, 1]) it.add(piece(rod(mm(1.2), mm(1.4), 8), NICKEL, [mm(x + side * 3.3), up(y - 0.4), over(13.4)], [Q, 0, 0]));
    const long = 674 + y - 16;
    if (long > 1) it.add(piece(rod(mm(1.5), mm(long), 8), NICKEL, [mm(x), up(-674 + long / 2), over(10.6)]));
    it.add(piece(pill(mm(2.4), mm(2.4), 0.5, 10), NICKEL, [mm(x), up(-677.4), over(10.6)], [Math.PI, 0, 0]));
  }
  const arm: [number, number, number][] = [[38, -660.5, 8], [38.4, -659, 15], [43, -647, 20], [57, -615, 25], [70, -586, 28.5], [75.4, -571, 29.5], [76.6, -556, 30], [76.8, -544, 30]];
  it.add(piece(hose(arm.map(([x, y, z]) => [mm(x), up(y), over(z)]), mm(2.5), 40, 10), CHROME), piece(pill(mm(3.9), mm(7), 0.4, 14), CHROME, [mm(38), up(-660.5), over(6)], [Q, 0, 0]));
  it.add(piece(pill(mm(2.9), mm(27), 0.35, 14, mm(3.7)), caps, [mm(76.8), up(-545), over(30)]));

  STRINGS.forEach(({ x, y, nut, peg: [px, py], r }, i) => {
    const [high, low] = [over(14.2), top + mm(2.4)];
    taut(it, [x, -659.4, over(12.6)], [x, y, high], r, NICKEL); taut(it, [x, y, high], [nut, 2.6, low], r, NICKEL);
    const end: [number, number, number] = [px + 3.2, py, face + mm(6)];
    if (i > 3) { const tree: [number, number, number] = [i === 4 ? 11.6 : 18.4, 68, face + mm(3.2)]; taut(it, [nut, 2.6, low], tree, r, NICKEL); taut(it, tree, end, r, NICKEL); } else taut(it, [nut, 2.6, low], end, r, NICKEL);
  });

  // The plate of the cable is a small boat, with a deep place for the plug.
  const boat = outline(([[58, -686], [61, -679], [69, -675], [79, -677], [92, -685.5], [106, -698.5], [118, -714], [125, -727.5], [122.6, -732.4], [111, -730.5], [94, -722], [76, -709], [63, -696.5]] as At[]).map(([x, y]): At => [mm(x), up(y)]), 60);
  it.add(piece(slab(boat, mm(2.6), mm(1), 2), { ...CHROME, color: '#C9CBCF', rough: 0.2 }, [0, 0, over(1)]));
  const cup = group([mm(97), up(-708), over(2.2)]);
  cup.rotation.z = -0.76;
  cup.add(piece(pill(mm(1), mm(1.6), 0.5, 26), CHROME, [0, 0, 0], [Q, 0, 0], [21, 1, 10]), piece(pill(mm(1), mm(0.5), 0.4, 26), plain('#3E3F42', 0.25, { metal: 1 }), [mm(-6), 0, mm(1.4)], [Q, 0, 0], [12.4, 1, 8.4]), piece(rod(mm(6), mm(2.2), 6), CHROME, [mm(-8.5), 0, mm(2)], [Q, 0, 0]), piece(hoop(mm(4.6), mm(1), 18), CHROME, [mm(-8.5), 0, mm(3.2)]), piece(rod(mm(3.8), mm(0.5), 16), plain('#050506', 0.9), [mm(-8.5), 0, mm(3.2)], [Q, 0, 0]));
  it.add(cup);
  screw(it, [64.6, -683], 2.3, over(2.2), NICKEL); screw(it, [120.6, -727], 2.3, over(2.2), NICKEL);

  // Behind: the plate of the neck, the cover of the springs, and the pins of the strap.
  const back = FACE - thick;
  it.add(piece(block(mm(51), mm(52), mm(2.4), mm(1), 1), CHROME, [0, up(-472), back - mm(0.6)]), piece(block(mm(76), mm(140), mm(2.2), mm(0.9), 1), guard, [mm(4), up(-615), back - mm(0.6)]));
  for (const x of [-19, 19]) for (const y of [-452, -492]) it.add(piece(pill(mm(3.8), mm(2), 0.5, 10), NICKEL, [mm(x), up(y), back - mm(1.4)], [-Q, 0, 0]));
  const middle = FACE - thick / 2;
  for (const [x, y, turn] of [[-103.5, -331.5, 0.12], [0, -789, Math.PI]] as const) {
    const pin = group([mm(x), up(y), middle]); pin.rotation.z = turn;
    pin.add(piece(rod(mm(3.6), mm(8), 10), CHROME, [0, mm(3), 0]), piece(pill(mm(7), mm(3), 0.5, 16), CHROME, [0, mm(6.4), 0]));
    it.add(pin);
  }
  it.scale.setScalar(size);
  it.userData['pins'] = [[mm(-104.5), up(-323), middle], [0, up(-797), middle]] satisfies Pins;
  return it;
}
