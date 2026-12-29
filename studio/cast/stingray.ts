import { type Group, Shape } from 'three';
import type { Look } from '../../src/world/look.ts';
import { block, dice, group, hoop, outline, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { type At, FACE, bench, mm, over, sticker } from './bench.ts';
import { plain } from './people.ts';
import type { Pins } from './strap.ts';

/**
 * The bass that Gui plays today: a Music Man StingRay 5, white, with a maple neck and a tortoiseshell pickguard.
 * Every number was measured on two photographs of his bass, that agree within 2 mm. The scale is the real one, 864 mm.
 */
const Q = Math.PI / 2;
const { up, drawn, path, sign, taut } = bench(0.777);

const BODY: At[] = [
  [-33.3, -543.7], [-43.7, -543.7], [-54.8, -539.7], [-66, -532.6], [-75.7, -521.4], [-82.4, -504.6], [-85.2, -484.6], [-85.2, -464.4], [-85.6, -450.7], [-88, -441.8], [-92.8, -435.3],
  [-100.9, -432], [-109.8, -434], [-120.3, -441.8], [-128.4, -454.7], [-134.9, -472.5], [-138.4, -492.6], [-138.1, -512.6], [-135.7, -532.6], [-130.3, -552.4], [-124.1, -572.2], [-118.8, -591.8],
  [-114.9, -611.4], [-113.6, -630.9], [-116, -652.7], [-122.3, -673.5], [-130.9, -692.7], [-141.5, -715.7], [-152.1, -737], [-160.5, -757.5], [-166, -776.4], [-168.9, -798.9], [-168.1, -825],
  [-162.7, -847.3], [-154.6, -867.3], [-141.5, -885.7], [-124.9, -902.5], [-103.4, -917.9], [-78.5, -930.2], [-50.2, -938.2], [-21.8, -941.8], [6.5, -942.6], [34.8, -939.7], [63.2, -932.4],
  [91.7, -920], [116.8, -904], [138.5, -884.2], [154.7, -862.8], [165.2, -839.9], [170.3, -817.6], [169.8, -795.1], [165.2, -772.6], [157, -753.7], [146.5, -734.7], [134.5, -715.7], [124.7, -696.6],
  [119.2, -677.4], [118.8, -658.1], [123.5, -638.7], [131.2, -619.2], [137.4, -599.7], [139.3, -580], [135.9, -564.3], [128.7, -553.2], [119.2, -548], [111, -547.6], [103.5, -552.4], [99, -561.1],
  [97.3, -572.2], [93.4, -587.9], [86.6, -602], [76.2, -611.4], [62.9, -615.3], [50.5, -612.2], [41, -603.6], [35.9, -593.4], [33.8, -580],
];
const GUARD: At[] = [
  [-34.8, -608.3], [-43.6, -617.7], [-53.1, -630.9], [-62.6, -647.2], [-72, -666.6], [-79.9, -688.9], [-86.3, -715.7], [-89.4, -738.5], [-89.3, -761.3], [-85.2, -780.1], [-77.9, -795.1], [-67.7, -807.1],
  [-56.2, -816.8], [-43.3, -822.8], [-28.9, -825.8], [-11, -827.6], [6.9, -828.8], [24.8, -831.7], [42.7, -838.4], [56.9, -847.3], [69.7, -858.4], [80.3, -871], [88.6, -884.2], [93.5, -892.3], [99.1, -896.7],
  [106.2, -897.8], [115.5, -895.2], [127.8, -887.1], [139.4, -874.6], [147.6, -858.4], [153, -839.9], [155.6, -817.6], [154.6, -795.1], [149.3, -772.6], [141.1, -753.7], [129.1, -734.7], [116.3, -717.2],
  [102.1, -698.9], [87.8, -679.7], [72, -660.4], [55.3, -642.6], [40.8, -626.2], [33.5, -619.2],
];
const HEAD: At[] = [
  [-22.4, 0], [-22.6, 6], [-28.5, 12], [-38.1, 18.4], [-47.6, 26.5], [-49.2, 39.4], [-44.4, 61.1], [-36.5, 97.4], [-28.6, 135.8], [-20.6, 172.7], [-14.9, 193.1], [-7.7, 205.1], [2.8, 211.7], [13.2, 214], [24.5, 211.7],
  [34.9, 205.1], [42.8, 197.7], [46.4, 190.3], [45.1, 182.8], [41.1, 176.4], [37, 168], [34.9, 157], [35.2, 145], [39.1, 124.8], [44, 101.9], [49, 79.2], [52, 62.9], [51.9, 52.1], [46.3, 42.1], [36.8, 33.1], [28.6, 22.5], [23.6, 10], [22.8, 0],
];
const SCREWS: At[] = [[-42.9, -620.8], [40.8, -630.1], [-75.5, -689.7], [91.3, -688.1], [-83.8, -766.6], [134.6, -751.4], [-28.9, -819.8], [47, -834], [151.4, -828.8], [102.1, -890.8]];
const KNOBS: At[] = [[111.7, -734.7], [134.8, -778.6], [135.3, -828], [111.7, -868.7]];
/** Where each string rests, from the lowest to the highest: on the bridge, on the nut, and at its peg. */
const STRINGS: { saddle: At; nut: number; peg: At; r: number }[] = [
  { saddle: [-34.6, -873.2], nut: -18.1, peg: [-25.1, 41.2], r: 1.75 }, { saddle: [-17.4, -871.7], nut: -9, peg: [-16.7, 86.5], r: 1.45 }, { saddle: [0, -869.5], nut: 0.2, peg: [-7.1, 130.3], r: 1.2 },
  { saddle: [17.4, -866.5], nut: 9.3, peg: [2.2, 172.7], r: 1.0 }, { saddle: [34.6, -864.3], nut: 18.4, peg: [25.4, 98.3], r: 0.85 },
];
/** The flakes of the tortoiseshell that can be seen in the photographs, cream and red, as lines. The faint ones are drawn by lot. */
const CREAM: At[][] = [
  [[-57.1, -639.2], [-51, -649.1], [-49.8, -661.7], [-50.3, -672.1], [-55.4, -677.6]], [[-49.2, -647.5], [-45.8, -654.6]], [[-67.6, -711.4], [-69.1, -719.7]], [[-27.9, -654.3], [-24.8, -660.4], [-27.2, -664.2]], [[-25.3, -659.7], [-21, -660.5]],
  [[-64.2, -746], [-62.5, -748.3]], [[-82.9, -741.4], [-81.2, -743.7]], [[-82.5, -759.4], [-78.6, -755.6]], [[-73.6, -780.3], [-69.1, -777.8], [-64.5, -778.8]], [[26, -653.9], [27.3, -655.8]], [[36, -653.2], [38.3, -652.1]], [[11.1, -666.2], [13.9, -665.3]],
  [[74.2, -670.3], [78, -670.8], [80.4, -677.9]], [[67.6, -690.4], [70.8, -692.4]], [[71.6, -753.9], [74.5, -752.8]], [[17.7, -732.6], [23, -736.7]], [[7.6, -687.5], [9.9, -686.8]], [[-8.9, -719.4], [-7.2, -715.3]], [[99, -710.2], [100.4, -712]],
  [[36.7, -713.9], [37.9, -714.3]], [[-23.5, -674.4], [-21.8, -675.5]], [[69.9, -743.5], [74.6, -743.3]], [[-53, -730.2], [-51.8, -730.4]], [[110.2, -819.6], [113.4, -821.5], [118.6, -824]], [[135.9, -851.8], [140.4, -857]], [[117.2, -811.4], [117.4, -809.1]],
  [[111.9, -813.6], [112.7, -809.7]], [[105.9, -823.1], [108, -824.9]], [[66, -804.5], [67.2, -805.4]], [[104, -720], [105.9, -721.2]], [[127.6, -793.5], [128.6, -793.5]],
];
const RED: At[][] = [
  [[-69.5, -689.5], [-68.8, -700], [-67.1, -708.4]], [[-71.5, -694.2], [-69.5, -706.7]], [[5.1, -685.9], [9.6, -685.8], [10.3, -691.4]], [[-9, -717.1], [-6.6, -722.5], [-6.7, -727.9]], [[-13, -704.7], [-10.5, -708.7]], [[15.4, -649], [19.9, -652.6], [25, -655.8]],
  [[88.1, -709.9], [89.3, -713.8]], [[-54, -646.6], [-51.8, -662.2]], [[7.2, -679.3], [10, -679.4]], [[-15.7, -742.1], [-13.4, -743.8]], [[21.6, -635], [24.7, -635.4]], [[-21.9, -795], [-19.4, -795.3]], [[12.2, -643], [13.5, -648]],
  [[104.6, -765.5], [106.9, -762.8], [108.2, -768]], [[109, -765.6], [108, -769]], [[126.2, -874.1], [126.6, -871.2]], [[117.6, -853.1], [119.3, -853.6]], [[105.8, -785.1], [107.5, -786.4]], [[141.7, -793.8], [143.6, -794]],
];

const WHITE: Look = { ...plain('#F6F3EA', 0.16), coat: 1 };
const MAPLE: Look = { kind: 'wood', color: '#E3B984', color2: '#CC9860', rough: 0.42, scale: 11, axis: 'y', coat: 0.25 };
const BOARD: Look = { ...MAPLE, color: '#DDAC75', color2: '#C48D56', coat: 0.15 };
const SHELL: Look = { ...plain('#2B1514', 0.14), coat: 1 };
const BLACK: Look = { ...plain('#0A0A0C', 0.12), coat: 1 };
const CHROME: Look = { kind: 'metal', color: '#CFD1D4', rough: 0.14, metal: 1 };
const NICKEL: Look = { kind: 'metal', color: '#D9D5CC', rough: 0.3, metal: 1 };
const DARK_STEEL: Look = { kind: 'metal', color: '#8D8A86', rough: 0.35, metal: 1 };

const width = (y: number): number => 45.2 + (-y / 634.8) * 24.1;
const fret = (n: number): number => -864 * (1 - 2 ** (-n / 12));

/** A flake: a line with a belly, laid flat. */
function flake(line: At[], fat: number, rnd: () => number): Shape {
  const [left, right]: At[][] = [[], []];
  line.forEach(([x, y], i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const w = (fat * (0.7 + rnd() * 0.6) * (i === 0 || i === line.length - 1 ? 0.55 : 1)) / (Math.hypot(dx, dy) || 1);
    left.push([x - dy * w, y + dx * w]); right.unshift([x + dy * w, y - dx * w]);
  });
  return path([...left, ...right]);
}

/** Stands up along Y, with the strings facing +Z, as the other instruments. The origin is the middle of the body. */
export function stingray(size = 1): Group {
  const it = group();
  // Its parts are small, and he looks at it closely: the builder may move the surface less than in the figures.
  it.userData.slack = 0.0004;
  const rnd = dice(5);
  it.add(piece(slab(drawn(BODY, 210), 0.049, 0.0125, 5), WHITE, [0, 0, FACE - 0.0245]));
  it.add(piece(slab(drawn(GUARD, 130), mm(3), mm(0.9), 1), SHELL, [0, 0, over(1.2)]));
  const skin = over(3.2);
  it.add(sticker(RED.map((line) => flake(line, 1.7, rnd)), plain('#7A2A1B', 0.2, { coat: 1 }), skin + 0.0004), sticker(CREAM.map((line) => flake(line, 0.95, rnd)), plain('#D9AE92', 0.25, { coat: 1 }), skin + 0.0008));
  const faint: Shape[] = [];
  while (faint.length < 70) {
    const [x, y, a, long] = [-86 + rnd() * 238, -625 - rnd() * 265, rnd() * Math.PI, 1.5 + rnd() * 5];
    // Inside the guard, away from its edge.
    let odd = false;
    GUARD.forEach(([ax, ay], i) => { const [bx, by] = GUARD[(i + 1) % GUARD.length]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd; });
    if (odd && GUARD.every(([gx, gy]) => Math.hypot(gx - x, gy - y) > 8)) faint.push(flake([[x, y], [x + Math.cos(a) * long, y + Math.sin(a) * long]], 0.9, rnd));
  }
  it.add(sticker(faint, plain('#4E2019', 0.2, { coat: 1 }), skin));
  for (const [x, y] of SCREWS) it.add(piece(pill(mm(2.7), mm(1.1), 0.5, 10), NICKEL, [mm(x), up(y), over(2.6)], [Q, 0, 0]));

  // The neck: one piece of maple with a soft back, and the heel with round corners over the guard.
  const heel = -634.8;
  const blade = (r: number, inset = 0) => {
    const s = new Shape();
    const [a, b] = [mm(width(heel) / 2 - inset), mm(width(0) / 2 - inset)];
    s.moveTo(-a, up(heel + r)); s.quadraticCurveTo(-a, up(heel), -a + mm(r), up(heel)); s.lineTo(a - mm(r), up(heel)); s.quadraticCurveTo(a, up(heel), a, up(heel + r));
    s.lineTo(b, up(0)); s.lineTo(-b, up(0)); s.closePath();
    return s;
  };
  const top = over(10.5);
  it.add(piece(slab(blade(11, 0.4), mm(21), mm(9.5), 4, 5), MAPLE, [0, 0, top - mm(5.6) - mm(10.5)]));
  it.add(piece(slab(blade(11), mm(6), mm(1.2), 2, 5), BOARD, [0, 0, top - mm(3)]));
  for (let n = 1; n <= 22; n++) it.add(piece(rod(mm(1.25), mm(width(fret(n)) - 1), 6), NICKEL, [0, up(fret(n)), top + mm(0.35)], [0, 0, Q]));
  for (const n of [3, 5, 7, 9, 12, 15, 17, 19, 21])
    for (const x of n === 12 ? [-16, 16] : [0]) it.add(piece(rod(mm(3.7), mm(0.5), 14), plain('#0B0A0A', 0.4), [mm(x), up((fret(n) + fret(n - 1)) / 2), top + mm(0.35)], [Q, 0, 0]));
  it.add(piece(block(mm(45), mm(4.6), mm(7.5), mm(0.8), 1), plain('#D9D6CE', 0.35), [0, up(2.3), top - mm(1.4)]));
  // The wheel of the truss rod, that shows between the heel and the strings.
  it.add(piece(pill(mm(5), mm(7), 0.3, 12), DARK_STEEL, [mm(1), up(heel - 5), over(4)], [Q, 0, 0]));

  // The head: maple with a white face, four pegs on one side and one on the other.
  const face = top - mm(7);
  it.add(piece(slab(drawn(HEAD, 110), mm(14), mm(1.4), 2), MAPLE, [0, 0, face - mm(8)]), piece(slab(drawn(HEAD, 110), mm(1.6), mm(0.7), 2), WHITE, [0, 0, face - mm(0.7)]));
  const clover = outline([[4, 0], [8, 6], [7, 14], [13, 18.5], [20, 14], [24.5, 7], [27, 0], [24.5, -7], [20, -14], [13, -18.5], [7, -14], [8, -6]].map(([x, y]): At => [mm(x), mm(y)]), 44);
  STRINGS.forEach(({ peg: [x, y] }, i) => {
    const side = i === 4 ? 1 : -1;
    const edge = [-46, -37.5, -28.5, -19.5, 44.8][i];
    it.add(piece(pill(mm(9.6), mm(2.4), 0.5, 20), CHROME, [mm(x), up(y), face], [Q, 0, 0]), piece(pill(mm(7), mm(9), 0.3, 18, mm(6)), CHROME, [mm(x), up(y), face + mm(2)], [Q, 0, 0]), piece(pill(mm(5.8), mm(17), 0.12, 16), NICKEL, [mm(x), up(y), face + mm(4)], [Q, 0, 0]));
    it.add(piece(block(mm(1.8), mm(9), mm(3.4), mm(0.3), 1), plain('#1B1B1D', 0.5), [mm(x), up(y), face + mm(20)], [0, 0, i * 0.7]));
    it.add(piece(rod(mm(2.6), mm(16), 8), CHROME, [mm(edge + side * 5), up(y), face - mm(16)], [0, 0, Q]), piece(block(mm(24), mm(24), mm(5), mm(2), 1), CHROME, [mm(x), up(y), face - mm(17)]));
    const key = group([mm(edge + side * 8), up(y), face - mm(16)]);
    key.rotation.set([0.25, -0.3, 0.75, 0.2, 0.2][i], side < 0 ? Math.PI : 0, 0);
    key.add(piece(slab(clover, mm(3.4), mm(1.2), 2), CHROME));
    it.add(key);
  });
  it.add(piece(pill(mm(6.8), mm(4), 0.4, 16), CHROME, [mm(3.8), up(70.1), face + mm(3)], [Q, 0, 0]), piece(rod(mm(2), mm(5), 8), CHROME, [mm(3.8), up(70.1), face + mm(1)], [Q, 0, 0]));
  // The two names, along the edge.
  const ink = plain('#17171B', 0.4);
  sign(it, 'MUSIC MAN', 4.1, 850, 78, [30.5, 117], 1.66, 0, face + mm(0.8), ink);
  sign(it, 'StingRay5', 7.2, 420, 80, [31.5, 155], 1.33, 0.3, face + mm(0.8), ink);

  // One big pickup with ten poles, right under the strings.
  it.add(piece(block(mm(98.4), mm(48), mm(9), mm(2.4), 2), plain('#1A1B1E', 0.5), [mm(0.6), up(-777), over(6.5)]), piece(block(mm(11), mm(40), mm(6), mm(3), 2), plain('#141517', 0.55), [mm(-51.5), up(-778), over(4.5)]));
  it.add(piece(pill(mm(7), mm(5), 0.3, 16), plain('#5C6067', 0.4), [mm(52.4), up(-777.1), over(2.4)], [Q, 0, 0]));
  for (const [x, y] of [[-52, -765.8], [-52, -790.6], [53.6, -777.1]] as const) it.add(piece(pill(mm(2.3), mm(1.2), 0.5, 10), NICKEL, [mm(x), up(y), over(x > 0 ? 7.2 : 7.4)], [Q, 0, 0]));
  for (const y of [-764.3, -788.4]) for (const x of [-33, -16.2, 0.7, 17.6, 34.4])
    it.add(piece(rod(mm(4.9), mm(1), 18), DARK_STEEL, [mm(x), up(y), over(11.1)], [Q, 0, 0]), piece(hoop(mm(5), mm(0.6), 20), NICKEL, [mm(x), up(y), over(11.3)]));

  // Four knobs that shine like drops, and the switch between two screws.
  for (const [x, y] of KNOBS) it.add(piece(pill(mm(10.2), mm(3), 0.4, 22), BLACK, [mm(x), up(y), over(2.4)], [Q, 0, 0]), piece(pill(mm(9.2), mm(15), 0.75, 24, mm(8.8)), BLACK, [mm(x), up(y), over(3)], [Q, 0, 0]));
  it.add(piece(block(mm(1.7), mm(36), mm(0.6), mm(0.2), 1), plain('#050506', 0.6), [mm(94.4), up(-807), over(2.8)]), piece(block(mm(3), mm(5.5), mm(8), mm(1.2), 1), plain('#1A1A1C', 0.3), [mm(94.6), up(-821), over(6)]));
  for (const y of [-786.1, -828]) it.add(piece(pill(mm(3), mm(1.8), 0.6, 12), CHROME, [mm(94.4), up(y), over(2.6)], [Q, 0, 0]));

  // The bridge: a plate that opens to the neck, two big posts, five saddles, and a lip where the strings go in.
  const plate = new Shape();
  plate.moveTo(mm(-48), up(-915)); plate.lineTo(mm(49), up(-915)); plate.quadraticCurveTo(mm(54.5), up(-915), mm(56), up(-906)); plate.lineTo(mm(61), up(-872)); plate.quadraticCurveTo(mm(61.5), up(-856), mm(54), up(-855.5));
  plate.lineTo(mm(-49), up(-855.5)); plate.quadraticCurveTo(mm(-56), up(-856), mm(-55), up(-872)); plate.lineTo(mm(-51.5), up(-906)); plate.quadraticCurveTo(mm(-51), up(-915), mm(-48), up(-915));
  it.add(piece(slab(plate, mm(3.4), mm(0.8), 2, 6), CHROME, [0, 0, over(1.7)]), piece(block(mm(106), mm(11.5), mm(16), mm(3.6), 3), CHROME, [mm(2.4), up(-909.5), over(8)]));
  for (const [x, y] of [[-47.5, -876], [53.6, -866.5]] as const) it.add(piece(pill(mm(9.2), mm(8.4), 0.35, 22, mm(8.2)), CHROME, [mm(x), up(y), over(3)], [Q, 0, 0]), piece(rod(mm(3.2), mm(0.8), 6), plain('#1B1B1D', 0.6), [mm(x), up(y), over(11.3)], [Q, 0, 0]));
  sign(it, 'Music Man', 5, 700, 80, [-13.5, -912], 0, 0.25, over(16.6), plain('#F4F1EA', 0.4));
  for (const { saddle: [x, y] } of STRINGS) {
    it.add(piece(block(mm(16.6), mm(9), mm(11), mm(2.4), 2), DARK_STEEL, [mm(x), up(y), over(9)]));
    for (const s of [-1, 1]) it.add(piece(rod(mm(1.5), mm(1.6), 8), NICKEL, [mm(x + s * 5.6), up(y), over(14.6)], [Q, 0, 0]));
    const long = 903 + y;
    it.add(piece(rod(mm(2.6), mm(long), 8), NICKEL, [mm(x + 5), up(y - long / 2 - 1), over(8)]));
    for (let i = 1; i < 7; i++) it.add(piece(hoop(mm(2.7), mm(0.55), 8), DARK_STEEL, [mm(x + 5), up(y - 3 - i * ((long - 5) / 7)), over(8)], [Q, 0, 0]));
  }

  // Strings: through the lip, over the saddle and the nut, and around the peg.
  STRINGS.forEach(({ saddle: [x, y], nut, peg: [px, py], r }, i) => {
    const [high, low] = [over(16.4), top + mm(3)];
    taut(it, [x, -905, over(10)], [x, y, high], r, NICKEL); taut(it, [x, y, high], [nut, 0, low], r, NICKEL);
    const end: [number, number, number] = [px + (i === 4 ? -1 : 1) * 5.4, py, face + mm(8)];
    if (i === 2 || i === 3) { const tree: [number, number, number] = [3.8 + (i === 2 ? -4 : 3.6), 70, face + mm(4.5)]; taut(it, [nut, 0, low], tree, r, NICKEL); taut(it, tree, end, r, NICKEL); } else taut(it, [nut, 0, low], end, r, NICKEL);
  });

  // What is behind: the plate of the neck and its six screws, and the pins of the strap.
  const back = FACE - 0.049;
  it.add(piece(block(mm(52), mm(62), mm(3), mm(1.2), 1), CHROME, [mm(-9), up(-628), back - mm(0.8)]));
  for (const x of [-28, -9, 10]) for (const y of [-604, -652]) it.add(piece(pill(mm(4), mm(2.2), 0.5, 10), NICKEL, [mm(x), up(y), back - mm(2)], [-Q, 0, 0]));
  for (const [x, y, turn] of [[2.2, -942, Math.PI], [-103, -433, 0.25]] as const) {
    const pin = group([mm(x), up(y), FACE - 0.0245]); pin.rotation.z = turn;
    pin.add(piece(rod(mm(4), mm(9), 10), CHROME, [0, mm(3), 0]), piece(pill(mm(7.5), mm(3), 0.5, 16), CHROME, [0, mm(7), 0]));
    it.add(pin);
  }
  it.scale.setScalar(size);
  it.userData['pins'] = [[mm(-106), up(-426), FACE - 0.0245], [mm(2.2), up(-950), FACE - 0.0245]] satisfies Pins;
  return it;
}
