import { type Group, Shape } from 'three';
import { type Dot, flow, ink } from '../lettering.ts';
import { lamp, metal } from '../kit.ts';
import { block, dice, group, piece, rod, slab } from '../sculpt/shapes.ts';
import { plain } from './people.ts';

/**
 * A Nord Stage 4 with 88 keys, in its red, after the pictures of its maker: the sticks on the left, the drawbars, a small
 * screen in the middle, and the knobs of the synthesizer and the effects on the right.
 */
const Q = Math.PI / 2;
const RED = plain('#A8141C', 0.34, { coat: 0.5 });
const SLATE = plain('#49505C', 0.5);
const BLACK = plain('#121317', 0.4);
const WHITE = plain('#F6F6F2', 0.3, { coat: 0.4 });

const arc = (x: number, y: number, r: number, from: number, to: number): Dot[] => Array.from({ length: 17 }, (_, i) => { const a = (from + ((to - from) * i) / 16) * Math.PI; return [x + Math.cos(a) * r, y + Math.sin(a) * r, 0.085]; });
const stroke = (...points: [number, number][]): Dot[] => points.map(([x, y]): Dot => [x, y, 0.085]);
/** Its thin round letters: only circles and straight lines. */
const LETTERS: Record<string, [number, Dot[][]]> = {
  n: [1.1, [stroke([0, 0], [0, 1]), [...arc(0.42, 0.58, 0.42, 1, 0), ...stroke([0.84, 0])]]], o: [1.3, [arc(0.5, 0.5, 0.5, 0, 2)]], r: [0.78, [stroke([0, 0], [0, 1]), arc(0.42, 0.58, 0.42, 1, 0.5)]],
  d: [1.28, [arc(0.5, 0.5, 0.5, 0, 2), stroke([1, 0], [1, 1.5])]], s: [0.98, [flow([[0.72, 0.9, 0.085], [0.4, 1, 0.085], [0.1, 0.8, 0.085], [0.38, 0.54, 0.085], [0.7, 0.26, 0.085], [0.38, 0, 0.085], [0, 0.1, 0.085]])]],
  t: [0.8, [[...stroke([0.16, 1.4]), ...arc(0.5, 0.34, 0.34, 1, 1.5)], stroke([0, 1], [0.52, 1])]], a: [1.28, [arc(0.5, 0.5, 0.5, 0, 2), stroke([1, 0], [1, 1])]],
  g: [1.28, [arc(0.5, 0.5, 0.5, 0, 2), [...stroke([1, 1]), ...arc(0.5, 0, 0.5, 0, -0.8)]]], e: [1.25, [[...stroke([0.04, 0.5], [1, 0.5]), ...arc(0.5, 0.5, 0.5, 0.04, 1.78)]]], '4': [1.0, [stroke([0.72, 0], [0.72, 1.5], [0, 0.46], [0.98, 0.46])]], ' ': [0.62, []],
};
function lettering(text: string, h: number, depth: number): ReturnType<typeof slab> {
  let x = 0;
  const strokes: Dot[][] = [];
  for (const c of text) { const [wide, lines] = LETTERS[c]; strokes.push(...lines.map((l) => l.map(([a, b, r]): Dot => [a + x, b, r]))); x += wide; }
  const shapes: Shape[] = ink(strokes, 0.045, 0.01);
  const g = slab(shapes, depth / h, 0, 1, 1);
  g.translate(-x / 2 + 0.1, 0, 0);
  g.scale(h, h, h);
  return g;
}

/** It looks to +Z, with the keys at the back, where the player is. */
export function nord(high = 0.86): Group {
  const it = group();
  const top = group([0, high, 0]);
  // From here on, as the player sees it: x to the right, and z closer.
  const own = group(); own.rotation.y = Math.PI; top.add(own); it.add(top);
  const W = 1.24;
  const cheek = new Shape();
  cheek.moveTo(-0.17, 0); cheek.lineTo(-0.17, 0.104); cheek.quadraticCurveTo(-0.168, 0.124, -0.148, 0.124); cheek.lineTo(-0.005, 0.114); cheek.quadraticCurveTo(0.02, 0.11, 0.05, 0.1); cheek.lineTo(0.166, 0.076); cheek.quadraticCurveTo(0.178, 0.07, 0.178, 0.05); cheek.lineTo(0.172, 0); cheek.closePath();
  for (const s of [-1, 1]) own.add(piece(slab(cheek, 0.026, 0.006, 2), RED, [s * (W / 2), 0, 0], [0, -Q, 0]));
  own.add(piece(block(W, 0.05, 0.33, 0.006, 1), BLACK, [0, 0.028, 0]), piece(block(W, 0.1, 0.012, 0.003, 1), RED, [0, 0.062, -0.164]), piece(block(W, 0.012, 0.172, 0.003, 1), RED, [0, 0.112, -0.082], [0.07, 0, 0]), piece(block(W, 0.03, 0.01, 0.002, 1), RED, [0, 0.092, 0.004]));

  // The panel, laid on the red.
  const panel = group([0, 0.1185, -0.082]); panel.rotation.x = 0.07; own.add(panel);
  const put = (x0: number, x1: number, z0: number, z1: number, look = SLATE, h = 0.002) => panel.add(piece(block(x1 - x0, h, z1 - z0, 0.0006, 1), look, [(x0 + x1) / 2, h / 2, (z0 + z1) / 2]));
  for (const [a, b] of [[-0.38, -0.194], [-0.188, -0.108], [0.022, 0.264], [0.29, 0.462]]) { put(a, b, -0.066, 0.07); put(a, b, -0.07, -0.062, WHITE, 0.003); }
  put(0.07, 0.264, 0.036, 0.068, WHITE, 0.003); put(-0.07, -0.012, -0.024, 0.008, BLACK, 0.004);
  const text = (x: number, z: number, w: number) => panel.add(piece(block(w, 0.001, 0.0032, 0.0003, 1), lamp('#DFF2FF', 2.2), [x, 0.0046, z]));
  text(-0.05, -0.017, 0.026); text(-0.036, -0.008, 0.052); text(-0.046, 0.001, 0.034);
  // Nine drawbars, each one with its light.
  for (let i = 0; i < 9; i++) {
    const x = -0.342 + i * 0.0155;
    const at = [0.03, 0.048, 0.034, 0.012, 0.004, 0.022, 0.0, 0.01, -0.008][i];
    panel.add(piece(block(0.004, 0.002, 0.082, 0.0005, 1), BLACK, [x, 0.003, 0.014]), piece(block(0.0105, 0.016, 0.018, 0.003, 1), i % 4 === 1 ? BLACK : WHITE, [x, 0.011, at]), piece(block(0.003, 0.0015, 0.05, 0.0005, 1), lamp('#FF3B2A', 2.4), [x + 0.0072, 0.003, -0.012]));
  }
  const roll = dice(44);
  const knob = (x: number, z: number, r = 0.0068) => panel.add(piece(rod(r, 0.014, 12, r * 0.86), BLACK, [x, 0.009, z]), piece(block(0.0016, 0.0012, r * 0.9, 0.0003, 1), WHITE, [x, 0.0166, z - r * 0.4]));
  const key = (x: number, z: number, look = WHITE) => panel.add(piece(block(0.0092, 0.005, 0.0062, 0.0014, 1), look, [x, 0.004, z]));
  const light = lamp('#FF4030', 3);
  for (const x of [0.085, 0.108, 0.131, 0.154, 0.177, 0.2, 0.225, 0.248]) { knob(x, 0.022); if (x > 0.15) knob(x, -0.036, 0.0058); }
  for (const x of [0.305, 0.33, 0.355, 0.38, 0.405, 0.43, 0.452]) for (const z of [-0.04, 0.0, 0.042]) if (roll() > 0.22) knob(x, z, 0.0062);
  for (const z of [-0.03, 0.03]) knob(-0.122, z); knob(-0.412, -0.05); knob(-0.412, -0.02);
  for (const [a, b, z] of [[-0.18, -0.13, -0.04], [-0.18, -0.13, 0.045], [-0.1, 0.012, 0.03], [-0.1, 0.012, 0.045], [-0.1, 0.012, -0.045], [0.034, 0.064, -0.02], [0.034, 0.064, 0.01], [0.08, 0.255, 0.052], [0.3, 0.455, 0.06], [-0.37, -0.2, -0.045]]) for (let x = a; x <= b; x += 0.0135) key(x, z, roll() > 0.8 ? light : roll() > 0.45 ? WHITE : BLACK);
  // The wooden stick that bends the notes, and the wheel.
  panel.add(piece(block(0.03, 0.02, 0.012, 0.005, 2), plain('#C99A5A', 0.45), [-0.47, 0.012, -0.03]), piece(block(0.034, 0.002, 0.024, 0.001, 1), BLACK, [-0.47, 0.001, -0.03]), piece(rod(0.016, 0.007, 20), metal(), [-0.44, 0.006, 0.005], [0, 0, Q]));
  panel.add(piece(lettering('nord stage 4', 0.0095, 0.0016), WHITE, [0.535, 0.0014, 0.058], [-Q, 0, 0]));

  // Fifty-two white keys, and thirty-six black ones, from an A to a C.
  const step = (W - 0.034) / 52;
  own.add(piece(block(W - 0.03, 0.01, 0.15, 0.001, 1), BLACK, [0, 0.066, 0.086]));
  for (let i = 0; i < 52; i++) {
    const x = (i - 25.5) * step;
    own.add(piece(block(step - 0.0014, 0.018, 0.146, 0.002, 1), WHITE, [x, 0.079, 0.088]));
    if (i < 51 && ![1, 4].includes(i % 7)) own.add(piece(block(step * 0.52, 0.016, 0.092, 0.002, 1), BLACK, [x + step / 2, 0.094, 0.06]));
  }
  // What the audience sees: the name, and the sockets.
  top.add(piece(lettering('nord stage 4', 0.034, 0.003), WHITE, [0.05, 0.045, 0.1716]));
  for (let i = 0; i < 9; i++) top.add(piece(rod(0.0066, 0.006, 12), metal('#8D929B', 0.35), [-0.56 + i * 0.026, 0.036, 0.171], [Q, 0, 0]));

  // Two pairs of legs that cross.
  for (const x of [-0.4, 0.4]) {
    for (const s of [-1, 1]) it.add(piece(rod(0.017, Math.hypot(high, 0.44), 8), BLACK, [x + s * 0.02, high / 2, 0], [s * Math.atan2(0.44, high), 0, 0]));
    for (const z of [-0.22, 0.22]) it.add(piece(block(0.05, 0.03, 0.06, 0.012, 1), BLACK, [x, 0.015, z]));
  }
  it.add(piece(rod(0.013, 0.8, 8), BLACK, [0, high / 2, 0], [0, 0, Q]));
  return it;
}
