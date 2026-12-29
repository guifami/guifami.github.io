import { Group, Shape } from 'three';
import { SOCKET } from '../../src/app/domain/journey.ts';
import type { Look } from '../../src/world/look.ts';
import { ball, block, fine, group, hoop, outline, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { plain } from './people.ts';
import type { Pins } from './strap.ts';

const Q = Math.PI / 2;

const chrome: Look = { kind: 'metal', color: '#C9CCD2', rough: 0.22, metal: 1 };
const steel: Look = { kind: 'metal', color: '#D8D6CF', rough: 0.3, metal: 1 };

const mirrorX = (half: [number, number][]): [number, number][] => [...half, ...half.slice().reverse().map(([x, y]): [number, number] => [-x, y])];

interface Neck { from: number; to: number; w0: number; w1: number; z: number; board: Look; back: Look; frets: number; nut: number; dots?: string }

export function neck(it: Group, { from, to, w0, w1, z, board, back, frets, dots }: Neck): void {
  const shape = (grow: number) => {
    const s = new Shape();
    s.moveTo(-w0 / 2 - grow, from); s.lineTo(w0 / 2 + grow, from); s.lineTo(w1 / 2 + grow, to); s.lineTo(-w1 / 2 - grow, to); s.closePath();
    return s;
  };
  it.add(piece(slab(shape(0), w0 * 0.5, w0 * 0.16), back, [0, 0, z - w0 * 0.25]));
  it.add(piece(slab(shape(0.0005), w0 * 0.13, w0 * 0.03), board, [0, 0, z + w0 * 0.05]));
  const scale = (to - from) * 1.42;
  for (let i = 1; i <= frets; i++) {
    const y = to - scale * (1 - 2 ** (-i / 12));
    if (y < from + 0.01) break;
    const w = w1 + ((to - y) / (to - from)) * (w0 - w1);
    it.add(piece(rod(w0 * 0.022, w * 0.98, 6), steel, [0, y, z + w0 * 0.115], [0, 0, Math.PI / 2]));
    if (dots && [3, 5, 7, 9, 12, 15, 17].includes(i)) {
      const back_ = to - scale * (1 - 2 ** (-(i - 1) / 12));
      it.add(piece(rod(w0 * 0.075, w0 * 0.02, 12), plain(dots, 0.3), [0, (y + back_) / 2, z + w0 * 0.115], [Math.PI / 2, 0, 0]));
    }
  }
}

export function strings(it: Group, n: number, from: [number, number, number], to: [number, number, number], r: number, look: Look = steel): void {
  // from/to: [half width, y, z]
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? (i / (n - 1)) * 2 - 1 : 0;
    const [ax, ay, az] = [t * from[0], from[1], from[2]];
    const [bx, by, bz] = [t * to[0], to[1], to[2]];
    const len = Math.hypot(bx - ax, by - ay, bz - az);
    const s = piece(rod(r * (1.25 - (i / n) * 0.6), len, 6), look, [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2]);
    s.rotation.set(Math.atan2(bz - az, by - ay), 0, -Math.atan2(bx - ax, by - ay));
    it.add(s);
  }
}

export function tuners(it: Group, places: [number, number, number][], z: number, k: number): void {
  for (const [x, y, side] of places) {
    it.add(piece(pill(0.011 * k, 0.03 * k, 0.3, 16), chrome, [x, y, z], [Math.PI / 2, 0, 0]));
    it.add(piece(rod(0.006 * k, 0.05 * k, 8), chrome, [x + side * 0.03 * k, y, z - 0.012 * k], [0, 0, Math.PI / 2]));
    it.add(piece(block(0.012 * k, 0.034 * k, 0.022 * k, 0.006 * k), chrome, [x + side * 0.058 * k, y, z - 0.012 * k]));
  }
}

/** All of them stand up along Y, with the strings facing +Z. The origin is the middle of the body. */
export function electric(size = 1, color = '#F5F4EF'): Group {
  const it = group();
  const white = plain(color, 0.22, { coat: 1 });
  const shape = outline([
    [0.0, -0.2], [-0.1, -0.205], [-0.158, -0.15], [-0.155, -0.075], [-0.115, -0.01], [-0.12, 0.055], [-0.152, 0.13], [-0.15, 0.188], [-0.118, 0.19],
    [-0.075, 0.125], [-0.034, 0.105], [0.034, 0.1], [0.066, 0.092], [0.098, 0.12], [0.13, 0.152], [0.142, 0.115], [0.118, 0.045], [0.104, -0.01], [0.136, -0.075], [0.152, -0.14], [0.108, -0.196],
  ], 160);
  it.add(piece(slab(shape, 0.05, 0.017, 5), white));
  const guard = outline([[-0.03, 0.085], [-0.1, 0.06], [-0.088, 0.0], [-0.075, -0.07], [-0.03, -0.09], [0.04, -0.105], [0.095, -0.165], [0.118, -0.12], [0.085, -0.03], [0.085, 0.04], [0.095, 0.095], [0.04, 0.08]], 110);
  it.add(piece(slab(guard, 0.006, 0.002, 2), plain('#FBFBF8', 0.35), [0, 0, 0.0265]));
  const maple: Look = { kind: 'wood', color: '#E3B878', color2: '#CB9A58', rough: 0.35, scale: 9, axis: 'y', coat: 0.6 };
  const rose: Look = { kind: 'wood', color: '#4A2A1C', color2: '#2A1710', rough: 0.45, scale: 14, axis: 'y' };
  neck(it, { from: 0.045, to: 0.61, w0: 0.054, w1: 0.04, z: 0.028, board: rose, back: maple, frets: 21, nut: 0.61, dots: '#F2E9D3' });
  const top = new Shape();
  top.moveTo(-0.021, 0.605); top.lineTo(0.021, 0.605); top.bezierCurveTo(0.052, 0.63, 0.034, 0.665, 0.04, 0.7); top.bezierCurveTo(0.05, 0.775, 0.03, 0.8, 0.0, 0.79); top.bezierCurveTo(-0.018, 0.782, -0.02, 0.765, -0.024, 0.75); top.lineTo(-0.032, 0.64); top.closePath();
  it.add(piece(slab(top, 0.022, 0.006), maple, [0, 0, 0.012]));
  tuners(it, [0, 1, 2, 3, 4, 5].map((i): [number, number, number] => [-0.018 + i * 0.002, 0.645 + i * 0.022, -1]), 0.022, 0.62);
  for (const [y, tilt] of [[0.045, 0], [-0.015, 0], [-0.075, 0.16]]) {
    it.add(piece(block(0.076, 0.02, 0.014, 0.0095), plain('#FFFFFF', 0.4), [0, y, 0.033], [0, 0, tilt]));
    for (let i = 0; i < 6; i++) it.add(piece(rod(0.003, 0.002, 8), chrome, [(i - 2.5) * 0.011, y + (i - 2.5) * 0.011 * tilt, 0.041], [Math.PI / 2, 0, 0]));
  }
  it.add(piece(block(0.078, 0.036, 0.012, 0.003), chrome, [0, -0.135, 0.032]));
  for (const [x, y] of [[0.072, -0.078], [0.09, -0.112], [0.1, -0.146]]) it.add(piece(pill(0.013, 0.018, 0.2, 20, 0.009), plain('#FBFBF8', 0.35), [x, y, 0.029], [Math.PI / 2, 0, 0]));
  strings(it, 6, [0.026, -0.13, 0.044], [0.016, 0.61, 0.039], 0.0013);
  it.userData['pins'] = [[-0.135, 0.19, 0], [0, -0.2, 0]] satisfies Pins;
  it.scale.setScalar(size);
  return it;
}

export function acoustic(size = 1, top: Look = { kind: 'wood', color: '#DFA35C', color2: '#C4853F', rough: 0.32, scale: 10, axis: 'y', coat: 0.8 }, cord?: Look): Group {
  const it = group();
  const half: [number, number][] = [[0.0, -0.245], [0.085, -0.238], [0.158, -0.19], [0.182, -0.115], [0.16, -0.035], [0.122, 0.03], [0.118, 0.075], [0.134, 0.13], [0.128, 0.186], [0.082, 0.222], [0.0, 0.232]];
  const shape = outline([...half, ...half.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])], 160);
  const side: Look = { kind: 'wood', color: '#7A3E1D', color2: '#532710', rough: 0.28, scale: 8, axis: 'y', coat: 0.8 };
  it.add(piece(slab(shape, 0.095, 0.006, 3), side, [0, 0, -0.04]));
  it.add(piece(slab(shape, 0.012, 0.005, 3), plain('#F1E2BF', 0.4), [0, 0, 0.0055], [0, 0, 0], [1.012, 1.01, 1]));
  it.add(piece(slab(shape, 0.012, 0.004, 3), top, [0, 0, 0.0085], [0, 0, 0], [0.978, 0.984, 1]));
  it.add(piece(rod(0.0475, 0.002, 48), plain('#1A0E09', 0.9), [0, 0.055, 0.0146], [Math.PI / 2, 0, 0]));
  for (const [R, r, c] of [[0.051, 0.0022, '#2A1710'], [0.0565, 0.0026, '#F1E2BF'], [0.0625, 0.0024, '#8E2D1F'], [0.068, 0.0018, '#2A1710']] as const)
    it.add(piece(hoop(R, r, 64), plain(c, 0.4), [0, 0.055, 0.0145], [0, 0, 0], [1, 1, 0.4]));
  const dark: Look = { kind: 'wood', color: '#3A2117', color2: '#1F110C', rough: 0.4, scale: 14, axis: 'y' };
  neck(it, { from: 0.105, to: 0.62, w0: 0.058, w1: 0.048, z: 0.018, board: dark, back: side, frets: 19, nut: 0.62 });
  const head = new Shape();
  head.moveTo(-0.026, 0.618); head.lineTo(0.026, 0.618); head.lineTo(0.036, 0.66); head.lineTo(0.034, 0.765); head.bezierCurveTo(0.018, 0.785, 0.012, 0.77, 0, 0.782); head.bezierCurveTo(-0.012, 0.77, -0.018, 0.785, -0.034, 0.765); head.lineTo(-0.036, 0.66); head.closePath();
  it.add(piece(slab(head, 0.02, 0.005), side, [0, 0, 0.008]));
  tuners(it, [0.668, 0.702, 0.736].flatMap((y): [number, number, number][] => [[-0.02, y, -1], [0.02, y, 1]]), 0.016, 0.75);
  it.add(piece(block(0.05, 0.006, 0.01, 0.002), plain('#F4EEDC', 0.4), [0, 0.619, 0.026]));
  it.add(piece(block(0.105, 0.022, 0.012, 0.005), dark, [0, -0.108, 0.018]));
  it.add(piece(block(0.06, 0.004, 0.008, 0.002), plain('#F4EEDC', 0.4), [0, -0.104, 0.0265]));
  if (cord !== undefined) strings(it, 6, [0.026, -0.104, 0.03], [0.02, 0.618, 0.0315], 0.0015, cord);
  else strings(it, 6, [0.026, -0.104, 0.03], [0.02, 0.618, 0.0315], 0.0015);
  it.userData['pins'] = [[-0.05, 0.225, -0.04], [0, -0.245, -0.04]] satisfies Pins;
  it.scale.setScalar(size);
  return it;
}

/** An old amplifier of no maker, with a cloth grille and a leather handle. `on` lights the lamp and the tubes. */
export function amplifier(w: number, h: number, d: number, tones: { skin: string; cloth: string; panel: string }, on = true): Group {
  const it = group();
  const r = Math.min(w, h) * 0.07;
  it.add(piece(block(w, h, d, r, 6), { kind: 'tolex', color: tones.skin, rough: 0.62, scale: 60 / Math.max(w, 1) }, [0, h / 2, 0]));
  const ph = h * 0.17;
  it.add(piece(block(w * 0.88, h * 0.66, 0.03 * w, r * 0.5, 4), plain('#EFE3C4', 0.5), [0, h * 0.4, d / 2]));
  it.add(piece(block(w * 0.85, h * 0.63, 0.034 * w, r * 0.45, 4), { kind: 'grille', color: tones.cloth, color2: '#5A4327', rough: 0.85, scale: 70 / w }, [0, h * 0.4, d / 2]));
  it.add(piece(block(w * 0.88, ph, 0.035 * w, r * 0.3, 4), { kind: 'metal', color: tones.panel, rough: 0.35, metal: 1 }, [0, h * 0.845, d / 2]));
  // The input: a nut, a ring, and a hole as wide as the shaft of a plug.
  const hole = [w * SOCKET.x, h * SOCKET.y] as const;
  it.add(piece(rod(0.046 * w, 0.018 * w, 6), chrome, [...hole, d / 2 + 0.024 * w], [Math.PI / 2, 0, 0]));
  it.add(piece(hoop(0.029 * w, 0.0075 * w, 28), chrome, [...hole, d / 2 + 0.034 * w]));
  it.add(piece(rod(0.026 * w, 0.004 * w, 24), plain('#08080A', 0.9), [...hole, d / 2 + 0.0335 * w], [Math.PI / 2, 0, 0]));
  const n = 6;
  for (let i = 0; i < n; i++) {
    const x = w * (-0.27 + (i / (n - 1)) * 0.46);
    const knob = group([x, h * 0.845, d / 2 + 0.017 * w]);
    knob.add(piece(pill(ph * 0.24, ph * 0.3, 0.2, 28, ph * 0.19), plain('#1B1C20', 0.35), [0, 0, 0], [Math.PI / 2, 0, 0]));
    knob.add(piece(block(ph * 0.05, ph * 0.18, ph * 0.03, 0.002), plain('#FFFFFF', 0.5), [Math.sin(i * 1.7) * ph * 0.08, Math.cos(i * 1.7) * ph * 0.09, ph * 0.3], [0, 0, -i * 1.7]));
    it.add(knob);
  }
  it.add(piece(pill(ph * 0.17, ph * 0.22, 0.9, 20), { kind: 'lamp', color: on ? '#FF3B1E' : '#5A1A12', glow: on ? 5 : 0, rough: 0.2 }, [w * 0.33, h * 0.845, d / 2 + 0.017 * w], [Math.PI / 2, 0, 0]));
  it.add(piece(block(w * 0.34, 0.03 * w, 0.075 * w, 0.014 * w, 4), plain('#3A2318', 0.6), [0, h + 0.05 * w, 0]));
  for (const s of [-1, 1]) {
    it.add(piece(block(0.035 * w, 0.06 * w, 0.085 * w, 0.01 * w), chrome, [s * w * 0.165, h + 0.025 * w, 0]));
    for (const y of [0.035, 0.965]) for (const z of [-1, 1]) it.add(piece(block(w * 0.1, h * 0.09, d * 0.16, r * 0.8, 4), { kind: 'metal', color: '#C9A15A', rough: 0.35, metal: 1 }, [s * w * 0.462, h * y, (z * d) * 0.438]));
  }
  return it;
}

/** A classic instrument plug: tip, ring, sleeve and a grip. Lies along +X with the tip at the far end. */
export function plug(k: number, grip: Look): Group {
  const it = group();
  const q = Math.PI / 2;
  const gold: Look = { kind: 'metal', color: '#E2B65A', rough: 0.2, metal: 1 };
  it.add(piece(rod(0.075 * k, 0.5 * k, 28), gold, [0.6 * k, 0, 0], [0, 0, -q]));
  it.add(piece(rod(0.077 * k, 0.03 * k, 28), plain('#111', 0.4), [0.86 * k, 0, 0], [0, 0, -q]));
  it.add(piece(pill(0.08 * k, 0.17 * k, 0.9, 28, 0.05 * k), gold, [0.875 * k, 0, 0], [0, 0, -q]));
  it.add(piece(pill(0.17 * k, 0.75 * k, 0.12, 32, 0.15 * k), chrome, [-0.4 * k, 0, 0], [0, 0, -q]));
  it.add(piece(pill(0.12 * k, 0.4 * k, 0.2, 24, 0.09 * k), grip, [-0.35 * k, 0, 0], [0, 0, q]));
  return it;
}
/** The outline of a grand piano from above: straight on the side of the low notes, curved on the other. */
const wing = (from: number, inset = 0): Shape => {
  const s = new Shape();
  const [W, i] = [1.18, inset];
  s.moveTo(from + i, W - i); s.lineTo(2.3, W - i);
  s.bezierCurveTo(2.85 - i, W - i, 3.12 - i, 0.85, 3.06 - i, 0.48);
  s.bezierCurveTo(3.0 - i, 0.06 + i, 2.5, -0.02 + i, 2.12, -0.2 + i);
  s.bezierCurveTo(1.55, -0.48 + i, 1.68, -W + i, 0.98, -W + i);
  s.lineTo(from + i, -W + i); s.closePath();
  return s;
};

/** A black grand piano. The keys are at the origin and look to -X; the tail goes to +X, and the lid opens to +Z. */
export function grand(): Group {
  const it = group();
  const black: Look = { ...plain('#0C0C0F', 0.1), coat: 1 };
  const gold: Look = { kind: 'metal', color: '#D9A648', rough: 0.3, metal: 1 };
  const flat = (shape: Shape, depth: number, look: Look, y: number, soft = 0.012) => it.add(piece(fine(slab(shape, depth, soft, 2, 16), 0.3), look, [0, y, 0], [-Q, 0, 0]));
  const rim = wing(0.06);
  rim.holes.push(wing(0.06, 0.07));
  flat(rim, 0.44, black, 1.02, 0.02);
  flat(wing(0.06, 0.03), 0.06, black, 0.84);
  flat(wing(0.2, 0.08), 0.03, gold, 1.05, 0.006);
  // Strings over the iron plate, each one until the curve that stops it.
  const edge = wing(0.2, 0.12).getPoints(24);
  for (let i = 0; i < 26; i++) {
    const y = 0.98 - i * 0.078;
    let end = 0.5;
    edge.forEach((a, k) => { const b = edge[(k + 1) % edge.length]; if ((a.y - y) * (b.y - y) < 0) end = Math.max(end, a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y)); });
    it.add(piece(rod(i < 9 ? 0.007 : 0.004, end - 0.45, 5), i < 9 ? { ...gold, color: '#B9713A' } : steel, [(end + 0.45) / 2, 1.1, -y], [0, 0, Q]));
  }
  it.add(piece(block(0.09, 0.07, 2.0, 0.01, 1), black, [0.62, 1.12, 0]));
  // The lid, held by its stick.
  const open = 0.68;
  const lid = group([0, 1.25, -1.18]);
  lid.rotation.x = -open;
  lid.add(piece(fine(slab(wing(0.5), 0.035, 0.01, 2, 16), 0.3), black, [0, 0.02, 1.18], [-Q, 0, 0]), piece(fine(block(0.46, 0.03, 2.34, 0.008, 1), 0.4), black, [0.76, 0.06, 1.18]));
  it.add(lid);
  const [foot, head] = [[1.2, 1.1], [1.25 + 2.02 * Math.sin(open), -1.18 + 2.02 * Math.cos(open)]];
  const [up, back] = [head[0] - foot[0], head[1] - foot[1]];
  it.add(piece(rod(0.022, Math.hypot(up, back), 10), black, [0.86, (foot[0] + head[0]) / 2, (foot[1] + head[1]) / 2], [Math.atan2(back, up), 0, 0]));
  // The keys, between the two blocks.
  it.add(piece(fine(block(0.46, 0.14, 2.36, 0.02, 2), 0.3), black, [-0.12, 0.9, 0]), piece(block(0.28, 0.03, 2.06, 0.006, 1), plain('#FBF6EA', 0.3, { coat: 0.6 }), [-0.13, 1.0, 0]), piece(block(0.03, 0.26, 2.1, 0.01, 1), black, [0.05, 1.12, 0], [0, 0, -0.12]), piece(block(0.02, 0.012, 2.06, 0.003, 1), plain('#8E1B14', 0.8), [0.015, 1.02, 0]));
  for (const s of [-1, 1]) it.add(piece(fine(block(0.46, 0.26, 0.13, 0.03, 3), 0.3), black, [-0.12, 1.04, s * 1.115]));
  for (let i = 0; i < 28; i++) {
    const z = -1.0 + i * 0.0735;
    it.add(piece(block(0.27, 0.004, 0.003, 0.001, 1), plain('#6B6459'), [-0.13, 1.017, z]));
    if (![2, 6].includes(i % 7)) it.add(piece(block(0.16, 0.035, 0.036, 0.005, 1), plain('#101114', 0.2, { coat: 1 }), [-0.06, 1.03, z]));
  }
  // The desk, with a page of music.
  it.add(piece(block(0.03, 0.42, 1.3, 0.012, 2), black, [0.36, 1.44, 0], [0, 0, -0.24]), piece(block(0.012, 0.36, 0.56, 0.004, 1), plain('#FFFFFF', 0.9), [0.335, 1.45, 0], [0, 0, -0.24]));
  for (const [x, z] of [[0.22, 0.98], [0.22, -0.98], [2.45, -0.5]]) it.add(piece(rod(0.062, 0.74, 20, 0.105), black, [x, 0.45, z]), piece(rod(0.115, 0.06, 20), black, [x, 0.8, z]), piece(ball(0.05, 14), gold, [x, 0.05, z]));
  // The lyre and its three pedals.
  for (const s of [-1, 1]) it.add(piece(rod(0.022, 0.66, 10), black, [0.42, 0.48, s * 0.1]));
  it.add(piece(block(0.14, 0.1, 0.4, 0.03, 2), black, [0.42, 0.16, 0]));
  for (const s of [-0.12, 0, 0.12]) it.add(piece(block(0.24, 0.025, 0.06, 0.01, 1), gold, [0.28, 0.1, s], [0, 0, 0.06]));
  return it;
}

export { chrome, steel, mirrorX };
