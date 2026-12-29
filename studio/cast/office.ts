import { type Group, Vector2, Shape } from 'three';
import type { Look } from '../../src/world/look.ts';
import { glassTower, sign, tree } from '../civic.ts';
import { Q, lamp, metal, word } from '../kit.ts';
import { ball, block, fine, group, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { plain } from './people.ts';

const OAK: Look = { kind: 'wood', color: '#C89B66', color2: '#A87B49', rough: 0.45, scale: 2.2, axis: 'x', coat: 0.2 };
const INK = plain('#1E2230', 0.4);
const STEEL = metal('#B9BEC7', 0.35);

/** A computer that is open. The screen looks to -Z, to who works on it, and the lid is what the others see. */
export function laptop(open = 1.9): Group {
  const it = group();
  it.add(piece(block(0.44, 0.022, 0.3, 0.008, 2), plain('#9BA1AB', 0.35), [0, 0.011, 0]), piece(block(0.36, 0.006, 0.13, 0.002, 1), INK, [0, 0.024, -0.03]));
  const lid = group([0, 0.02, 0.148]);
  lid.rotation.x = open - Q;
  lid.add(piece(block(0.44, 0.29, 0.014, 0.008, 2), plain('#9BA1AB', 0.35), [0, 0.145, 0]), piece(block(0.4, 0.25, 0.006, 0.002, 1), lamp('#DCEBFF', 1.4), [0, 0.148, -0.009]), piece(ball(0.018, 12), plain('#E9ECF0', 0.4), [0, 0.15, 0.008], [0, 0, 0], [1, 1, 0.2]));
  it.add(lid);
  return it;
}
/** A chair of an office, on wheels. It looks to +Z. */
export function chair(seat: number, look: Look = plain('#2B3450', 0.8)): Group {
  const it = group();
  it.add(piece(fine(block(0.56, 0.1, 0.52, 0.045, 3), 0.2), look, [0, seat - 0.06, 0]), piece(fine(block(0.52, 0.66, 0.08, 0.04, 3), 0.2), look, [0, seat + 0.42, -0.3], [-0.12, 0, 0]), piece(rod(0.035, seat - 0.18, 12), STEEL, [0, (seat - 0.02) / 2 + 0.03, 0]), piece(block(0.07, 0.4, 0.03, 0.01, 1), STEEL, [0, seat + 0.1, -0.32]));
  for (let i = 0; i < 5; i++) it.add(arm((i / 5) * Math.PI * 2));
  return it;
}
const arm = (a: number): Group => { const it = group(); it.rotation.y = a; it.add(piece(rod(0.02, 0.3, 8), STEEL, [0, 0.085, 0.15], [Q, 0, 0]), piece(ball(0.04, 10), INK, [0, 0.04, 0.29])); return it; };

/** The board that everybody looks at: what the business asks for on one side, and what technology delivers on the other. */
function board(w: number, h: number): Group {
  const it = group();
  it.add(piece(fine(block(w + 0.14, h + 0.14, 0.1, 0.03, 2), 0.4), INK, [0, 0, -0.06]), piece(fine(block(w, h, 0.02, 0.01, 1), 0.4), lamp('#F4F8FC', 0.82), [0, 0, 0]));
  const text = (t: string, size: number, x: number, y: number, look: Look, wdth = 86) => { const row = word(t, size, look, { wdth, depth: 0.012, gap: 0.01 }); row.position.set(x, y, 0.012); it.add(row); };
  const card = (x: number, y: number, cw: number, ch: number, look: Look) => it.add(piece(block(cw, ch, 0.02, 0.012, 2), look, [x, y, 0.016]));
  const [top, left] = [h / 2, -w / 2];
  it.add(piece(block(w - 0.24, 0.32, 0.018, 0.012, 1), plain('#1E2E4A', 0.5), [0, top - 0.27, 0.013]));
  { const row = word('PIX', 0.2, lamp('#FFFFFF', 1.2), { wdth: 100, depth: 0.014, gap: 0.02 }); row.position.set(left + 0.46, top - 0.35, 0.026); it.add(row); }
  // A line that goes up, in the corner of the title.
  for (let i = 0; i < 9; i++) card(w / 2 - 1.2 + i * 0.115, top - 0.38 + (i * 0.016 + (i % 3) * 0.02) / 2 + 0.03, 0.07, 0.06 + i * 0.018 + (i % 3) * 0.02, lamp('#5BE08A', 1.1));
  const columns = [['NEGÓCIO', '#CC092F', left + w * 0.27], ['TECNOLOGIA', '#2F63C8', left + w * 0.74]] as const;
  for (const [t, c, x] of columns) text(t, 0.15, x, top - 0.68, plain(c, 0.5), 92);
  it.add(piece(block(0.014, h - 0.78, 0.01, 0.003, 1), plain('#B9C4D2', 0.6), [left + w * 0.505, -0.3, 0.014]));
  const tones = ['#FFD15C', '#8CC6FF', '#9CE2A8', '#FFB08A'];
  for (const [k, [, c, x]] of columns.entries()) for (let i = 0; i < 6; i++) {
    const [cx, cy] = [x + (i % 2 ? 0.44 : -0.44), top - 0.93 - Math.floor(i / 2) * 0.42];
    card(cx, cy, 0.78, 0.33, plain(tones[(i + k * 2) % 4], 0.6));
    for (let l = 0; l < 2; l++) card(cx - 0.08 - l * 0.06, cy + 0.06 - l * 0.09, 0.5 - l * 0.12, 0.028, plain('#3A4254', 0.7));
    it.add(piece(pill(0.045, 0.02, 0.4, 14), plain(c, 0.5), [cx + 0.29, cy - 0.08, 0.026], [Q, 0, 0]));
  }
  return it;
}

/** Where the table is, how high it is, and how high one sits. */
export const TABLE = { x: 8.05, z: -2.35, w: 4.3, d: 1.25, h: 0.86, seat: 0.62 } as const;
export const SCREEN = { x: 7.35, y: 3.35, w: 4.15, h: 2.3 } as const;

/** A floor of a bank: white walls, oak, glass to the city, one long table, and the mark on the wall. From `x = 0` to `to`. */
export function office(to: number, rnd: () => number): Group {
  const it = group();
  const [back, high] = [-5.35, 5.7];
  const white = plain('#F1EFEA', 0.8);
  it.add(piece(fine(block(to, 0.03, 7.9, 0.005, 1), 0.36), { kind: 'cloth', color: '#8C99AC', color2: '#7D8BA0', rough: 0.95, scale: 0.5 }, [to / 2, 0.012, -1.45]));
  // The wall: panels of oak behind the screen, white at the left, and a window at the right.
  const glass = [9.75, to - 0.2] as const;
  it.add(piece(fine(block(glass[0], high, 0.16, 0.01, 1), 0.5), white, [glass[0] / 2, high / 2, back - 0.1]));
  for (let x = 4.95; x < glass[0] - 0.05; x += 0.165) it.add(piece(fine(block(0.115, high - 0.1, 0.09, 0.012, 1), 0.7), OAK, [x, high / 2, back + 0.03]));
  it.add(piece(fine(block(to, 0.14, 0.06, 0.01, 1), 0.6), plain('#D9D5CC', 0.6), [to / 2, 0.08, back + 0.02]));
  const mid = (glass[0] + glass[1]) / 2;
  const wide = glass[1] - glass[0];
  it.add(piece(fine(block(wide + 0.3, 0.75, 0.2, 0.01, 1), 0.5), white, [mid, 0.37, back - 0.1]), piece(fine(block(wide + 0.3, 0.5, 0.2, 0.01, 1), 0.5), white, [mid, high - 0.25, back - 0.1]));
  for (let i = 0; i <= 3; i++) it.add(piece(block(0.07, high - 1.2, 0.12, 0.01, 1), INK, [glass[0] + (wide * i) / 3, high / 2 + 0.12, back - 0.05]));
  it.add(piece(block(wide, 0.06, 0.1, 0.01, 1), INK, [mid, 3.5, back - 0.05]), piece(fine(block(wide + 1.4, 6.4, 0.05, 0.01, 1), 0.8), lamp('#BFE0FA', 0.85), [mid + 0.2, 3, back - 2.05]));
  for (const [x, w, h, z] of [[-0.75, 0.9, 3.4, -1.7], [0.2, 0.8, 4.4, -1.8], [0.95, 0.8, 2.9, -1.5]] as const) it.add(glassTower(w, h, 0.4, [mid + x, 0, back + z], rnd));
  // The ceiling: long lights in two rows.
  it.add(piece(fine(block(to, 0.12, 4.6, 0.01, 1), 0.6), plain('#E6E8EA', 0.85), [to / 2, high + 0.06, -3.1]));
  for (const z of [-1.7, -3.7]) for (let x = 1.9; x < to - 1; x += 2.75) it.add(piece(fine(block(1.9, 0.07, 0.2, 0.02, 2), 0.4), lamp('#FFF7E8', 2.2), [x, high - 0.05, z]));

  it.add(sign('bradesco', 0.62, [2.55, 3.55, back + 0.18]));
  const screen = board(SCREEN.w, SCREEN.h);
  screen.position.set(SCREEN.x, SCREEN.y, back + 0.24);
  it.add(screen);

  // The long table, with what people leave on it.
  const { x, z, w, d, h, seat } = TABLE;
  it.add(piece(fine(block(w, 0.075, d, 0.03, 3), 0.25), OAK, [x, h - 0.0375, z]));
  for (const s of [-1, 1]) it.add(piece(fine(block(0.08, h - 0.08, d * 0.72, 0.02, 1), 0.3), INK, [x + s * (w / 2 - 0.45), (h - 0.08) / 2, z]));
  const mug = (mx: number, mz: number, c: string) => it.add(piece(rod(0.045, 0.1, 18), plain(c, 0.35, { coat: 0.6 }), [mx, h + 0.05, mz]), piece(rod(0.038, 0.004, 16), plain('#3B2417', 0.3), [mx, h + 0.1, mz]));
  const paper = (mx: number, mz: number, turn: number) => it.add(piece(block(0.24, 0.008, 0.32, 0.002, 1), plain('#FBFBF8', 0.8), [mx, h + 0.005, mz], [0, turn, 0]));
  for (const [i, sx] of SEATS.slice(0, 4).map(([v]) => v).entries()) {
    const pc = laptop(1.95); pc.position.set(sx, h, z - 0.22); it.add(pc);
    if (i % 2) mug(sx + 0.36, z + 0.02, i === 1 ? '#CC092F' : '#F3F5F2'); else paper(sx + 0.42, z + 0.16, 0.2 - i * 0.2);
    // On the table, the telephones for which they write.
    if (i) it.add(piece(block(0.1, 0.014, 0.2, 0.006, 2), INK, [sx - 0.34, h + 0.008, z + 0.22], [0, i * 0.5, 0]), piece(block(0.088, 0.004, 0.18, 0.001, 1), lamp('#9FE4FF', 0.8), [sx - 0.34, h + 0.017, z + 0.22], [0, i * 0.5, 0]));
  }
  for (const [sx, sz, turn] of SEATS) { const c = chair(seat); c.position.set(sx, 0, sz); c.rotation.y = turn; it.add(c); }
  // The bench of the three QAs, each one with a big screen.
  it.add(piece(fine(block(3.5, 0.07, 0.8, 0.025, 3), 0.25), plain('#F6F7F8', 0.4), [2.25, 1.0, -3.35]));
  for (const s of [-1, 1]) it.add(piece(block(0.07, 0.97, 0.6, 0.015, 1), INK, [2.25 + s * 1.6, 0.485, -3.35]));
  for (const [i, mx] of [1.1, 2.25, 3.4].entries()) {
    const screen_ = group([mx + 0.46, 1.035, -3.2]); screen_.rotation.y = -0.5; screen_.scale.setScalar(0.86);
    screen_.add(piece(pill(0.13, 0.02, 0.3, 22), STEEL, [0, 0.01, 0]), piece(rod(0.018, 0.16, 8), STEEL, [0, 0.09, 0]), piece(block(0.62, 0.36, 0.03, 0.012, 2), INK, [0, 0.32, 0]));
    // On its back everybody sees the result: a mark of approval.
    const tick = new Shape([[-0.1, 0.0], [-0.035, -0.07], [0.1, 0.075], [0.075, 0.1], [-0.035, -0.02], [-0.075, 0.025]].map(([a, b]) => new Vector2(a, b)));
    screen_.add(piece(pill(0.1, 0.012, 0.4, 24), lamp('#5BE08A', 1.6, { react: 'led', phase: i / 3 }), [0, 0.32, 0.016], [Q, 0, 0]), piece(slab(tick, 0.01, 0.002, 1), plain('#FFFFFF', 0.5), [0, 0.315, 0.034], [0, 0, 0], [0.62, 0.62, 1]));
    it.add(screen_);
  }
  // The wall of glass between the office and the net, with the door open.
  for (const gz of [-5.2, -3.6, -2.0]) it.add(piece(block(0.08, high, 0.08, 0.01, 1), INK, [to, high / 2, gz]));
  it.add(piece(block(0.08, 0.08, 3.3, 0.01, 1), INK, [to, high - 0.04, -3.6]), piece(block(0.09, 0.1, 3.2, 0.01, 1), INK, [to, 0.05, -3.6]), piece(fine(block(0.03, 0.5, 3.1, 0.005, 1), 0.5), lamp('#CFE6FF', 0.6), [to, 1.7, -3.6]));
  it.add(tree([4.35, 0, -4.7], 1.15), tree([11.15, 0, -4.4], 1.25), tree([0.45, 0, -4.7], 1.05));
  return it;
}
/** The chairs of the table: four look to the room, and one is at its end. */
export const SEATS = [[6.42, -3.42, 0], [7.5, -3.42, 0], [8.58, -3.42, 0], [9.66, -3.42, 0], [10.72, -2.35, -Math.PI / 2]] as const;
