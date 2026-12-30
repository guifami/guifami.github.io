import { type Group, Shape, Vector2 } from 'three';
import type { Look } from '../../src/world/look.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { block, group, hose, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { type At, mm, over } from './bench.ts';
import { plain } from './people.ts';
import { Luthier, line } from './vintage.ts';

/**
 * The bass of the grandfather, measured on the picture that Gui sent: a black body with its waist shifted, a white guard,
 * a plate of steel with three black knobs, a neck of pale maple with dark rosewood, and a head of its own, with a round
 * top, a point on one side and four dark keys in line.
 */
const Q = Math.PI / 2;
const CHROME: Look = { kind: 'metal', color: '#D9DCE1', rough: 0.2, metal: 0.75 };
const SMOKE: Look = { kind: 'metal', color: '#54524F', rough: 0.3, metal: 0.7 };
const MAPLE: Look = { kind: 'wood', color: '#EED8B4', color2: '#DDBF92', rough: 0.36, scale: 9, axis: 'y', coat: 0.5 };
const ROSEWOOD: Look = { kind: 'wood', color: '#4A2A20', color2: '#2C1812', rough: 0.45, scale: 14, axis: 'y' };
const BLACK = plain('#0D0D10', 0.34, { coat: 0.5 });

// From the two enlargements of the picture to millimetres, from the nut and from the middle of the neck. It was taken a little from one side, and that comes off here.
const body = (points: At[]): At[] => points.map(([u, v]) => { const x = 205 + u / 7.717 - 274.07; const t = 184.7 + v / 7.717; const w = x - t * 0.01104; return [w * 2.327, -(t + w * 0.085) * 2.327]; });
const head = (points: At[]): At[] => points.map(([u, v]) => [(u - 1702) * 0.1742, (1540 - v) * 0.1742]);

const WOOD = body([
  [462, 335], [440, 332], [415, 348], [380, 380], [342, 362], [308, 292], [296, 190], [288, 122], [265, 82], [230, 66], [188, 76], [140, 120], [107, 190], [89, 280], [91, 370], [111, 460], [146, 560], [175, 655], [185, 745], [175, 830], [146, 912], [104, 1000], [60, 1100], [26, 1210],
  [17, 1300], [30, 1385], [66, 1470], [130, 1548], [220, 1610], [330, 1653], [450, 1675], [570, 1682], [700, 1677], [830, 1655], [935, 1612], [1010, 1555], [1055, 1480], [1066, 1395], [1042, 1290], [992, 1188], [940, 1090], [905, 1010], [893, 940], [900, 868], [926, 788], [957, 700],
  [976, 605], [979, 520], [961, 440], [925, 376], [882, 340], [846, 335], [818, 356], [810, 402], [800, 452], [770, 510], [728, 548], [690, 556], [655, 549],
]);
const GUARD = [
  body([[460, 468], [425, 447], [390, 438], [371, 455], [384, 520], [405, 590], [408, 670], [386, 750], [346, 850], [319, 940], [316, 1020], [345, 1088], [400, 1118], [480, 1121], [600, 1129], [690, 1144], [724, 1142]]),
  body([[724, 1142], [768, 1052], [873, 1025]]),
  body([[873, 1025], [867, 960], [875, 880], [905, 790], [940, 680], [955, 590], [952, 510], [934, 440], [905, 394], [886, 391], [878, 460], [850, 530], [800, 585], [740, 608], [682, 606], [655, 612]]),
];
const PLATE = [body([[770, 1056], [871, 1029]]), body([[871, 1029], [905, 1090], [960, 1182], [1008, 1290], [1031, 1378], [1002, 1412], [950, 1394], [880, 1318], [820, 1222], [772, 1172], [726, 1143]]), body([[726, 1143], [770, 1056]])];
const HEAD = [
  head([[1585, 1540], [1572, 1500], [1532, 1442], [1470, 1396], [1400, 1358]]),
  head([[1400, 1358], [1490, 795], [1580, 230]]),
  head([[1580, 230], [1602, 160], [1650, 117], [1712, 105], [1782, 125], [1842, 172], [1885, 250], [1900, 340], [1895, 450], [1881, 560], [1882, 680], [1912, 790], [1960, 900], [1994, 1020], [2007, 1120], [1998, 1190]]),
  head([[1998, 1190], [1945, 1215], [1888, 1260], [1842, 1322], [1816, 1400], [1819, 1540]]),
];

export function jazz(size = 1): Group {
  const it = new Luthier(690);
  it.body([WOOD], { thick: 43, soft: 10, stops: [[0, '#0B0B0D'], [60, '#0E0E11']] });
  const { up, path } = it.at;
  // Three layers: white, black and white, and only the edge tells.
  const guard = line(GUARD, 5);
  it.add(piece(slab(path(guard), mm(2.4), mm(0.9), 2), plain('#F7F7F5', 0.26, { coat: 0.8 }), [0, 0, over(1.4)]));
  it.screws(body([[393, 455], [424, 690], [362, 873], [478, 1106], [695, 1130], [855, 1000], [890, 810], [935, 620], [912, 430], [682, 628]]), over(2.7), CHROME, 2.1);
  const [end, foot] = [body([[565, 655]])[0][1], body([[565, 1450]])[0][1]];
  const { top, dots } = it.neck({ scale: 864, frets: 20, end, nut: 41, last: 60, top: 11, wood: MAPLE, board: ROSEWOOD, thick: 20, join: body([[565, 560]])[0][1] });
  dots([3, 5, 7, 9, 12, 15, 17, 19], [12], plain('#F4F1E6', 0.3), 3.2);

  const own = it.head(HEAD, MAPLE, top, { thick: 14, lean: 0.1 });
  const posts = head([[1573, 1262], [1624, 967], [1678, 668], [1733, 368]]);
  // Keys like the leaf of a clover, on shafts that look a little up.
  const leaf = new Shape(Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; const r = 13.4 * (1 + 0.13 * Math.cos(a * 4)); return new Vector2(mm(r * Math.cos(a)), mm(r * Math.sin(a))); }));
  posts.forEach(([x, y]) => {
    own.add(piece(pill(mm(9.6), mm(2.4), 0.5, 22), CHROME, [mm(x), mm(y), 0], [Q, 0, 0]), piece(rod(mm(5.6), mm(12), 18), CHROME, [mm(x), mm(y), mm(6)], [Q, 0, 0]), piece(rod(mm(2), mm(0.6), 10), BLACK, [mm(x), mm(y), mm(12.1)], [Q, 0, 0]));
    const far = x - 58;
    const shaft: P3[] = [[mm(x - 10), mm(y + 8), -mm(10)], [mm(x - 34), mm(y + 14), -mm(10)], [mm(far), mm(y + 21), -mm(10)]];
    own.add(piece(hose(shaft, mm(2.7), 8, 8), SMOKE), piece(slab(leaf, mm(6), mm(2.6), 3), SMOKE, [mm(far), mm(y + 21), -mm(10)], [0, 0, 0.32]));
  });
  // The button that holds the two high strings down, and a name too small to be read.
  const [rx, ry] = head([[1755, 1165]])[0];
  own.add(piece(pill(mm(8), mm(3), 0.5, 20), CHROME, [mm(rx), mm(ry), mm(2.4)], [Q, 0, 0]));
  const sign = head([[1868, 775], [1890, 820], [1885, 860], [1910, 880], [1902, 920], [1925, 940], [1938, 985]]).map(([x, y]): P3 => [mm(x), mm(y), mm(0.3)]);
  own.add(piece(hose(sign, mm(0.8), 26, 5), plain('#5A4636', 0.5)));

  // Two pickups with their eight poles.
  for (const [u, v] of [[565, 988], [565, 1272]] as At[]) {
    const [x, y] = body([[u, v]])[0];
    it.add(piece(block(mm(91), mm(18.6), mm(10), mm(3.4), 3), BLACK, [mm(x), up(y), over(4.4)]));
    for (const s of [-1, 1]) it.add(piece(pill(mm(6.4), mm(8), 0.3, 16), BLACK, [mm(x + s * 14), up(y + s * 9), over(1.6)], [Q, 0, 0]));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) it.add(piece(pill(mm(2.4), mm(1.4), 0.5, 10), CHROME, [mm(x + (i - 1.5) * 18.6 + s * 3.6), up(y), over(9.2)], [Q, 0, 0]));
  }
  // The bridge: a bent plate, and on it four saddles with their springs and screws.
  const [bx, by] = body([[566, 1492]])[0];
  it.add(piece(block(mm(76), mm(47), mm(2.6), mm(0.8), 1), CHROME, [mm(bx), up(by), over(1.4)]), piece(block(mm(76), mm(3), mm(12), mm(0.8), 1), CHROME, [mm(bx), up(by - 22), over(6)]));
  for (let i = 0; i < 4; i++) {
    const x = bx + (i - 1.5) * 18.6;
    const back = i * 1.6;
    it.add(piece(block(mm(15.6), mm(13), mm(9), mm(1.6), 2), CHROME, [mm(x), up(by + 13 - back), over(7)]), piece(rod(mm(3.1), mm(19), 10), { ...CHROME, color: '#AEB1B7' }, [mm(x), up(by - 7 - back), over(6)]));
    for (const s of [-1, 1]) it.add(piece(rod(mm(1.4), mm(5), 8), BLACK, [mm(x + s * 4.6), up(by + 13 - back), over(10.6)], [Q, 0, 0]));
  }
  // Volume, volume, tone, and the hole for the cable.
  it.add(piece(slab(path(line(PLATE, 5)), mm(2.6), mm(0.9), 2), CHROME, [0, 0, over(1.5)]));
  for (const [u, v, r] of [[797, 1096, 11.6], [855, 1178, 11.6], [912, 1258, 9.8]] as const) {
    const [x, y] = body([[u, v]])[0];
    const knob = group([mm(x), up(y), over(2.6)]);
    knob.add(piece(pill(mm(r), mm(5), 0.3, 26, mm(r * 0.94)), BLACK, [0, 0, 0], [Q, 0, 0]), piece(pill(mm(r * 0.8), mm(15), 0.22, 24, mm(r * 0.72)), BLACK, [0, 0, 0], [Q, 0, 0]), piece(block(mm(1.4), mm(r * 0.62), mm(0.7), mm(0.2), 1), plain('#F1F1EE', 0.4), [mm(r * 0.16), mm(r * 0.3), mm(15)], [0, 0, -0.5]));
    it.add(knob);
  }
  const [jx, jy] = body([[968, 1335]])[0];
  it.add(piece(pill(mm(6.4), mm(2.4), 0.4, 18), CHROME, [mm(jx), up(jy), over(2.6)], [Q, 0, 0]), piece(rod(mm(3.4), mm(0.6), 14), BLACK, [mm(jx), up(jy), over(5.1)], [Q, 0, 0]));
  it.screws(body([[865, 1048], [745, 1140], [838, 1215], [940, 1190], [1012, 1392]]), over(2.8), CHROME, 2);

  it.strings(own, top, { tail: [by - 20, 9], bridge: [foot, 13.4], half: [28, 28, 15.4], pegs: posts, radii: [1.35, 1.1, 0.9, 0.7], look: CHROME });
  const [horn, low] = [body([[233, 70]])[0], body([[540, 1682]])[0]];
  return it.done([[horn[0], horn[1], over(-20)], [low[0], low[1], over(-20)]], size);
}
