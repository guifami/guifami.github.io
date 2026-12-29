import { type BufferGeometry, Color, type Group, Shape } from 'three';
import type { Look } from '../../src/world/look.ts';
import { block, fine, group, hoop, outline, painted, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { neck, strings, tuners } from './instruments.ts';
import { plain } from './people.ts';
import type { Pins } from './strap.ts';

/**
 * The two instruments of the brothers in the film, after the picture that Gui sent: a black acoustic bass and a guitar in
 * sunburst, both with a cutaway. And the electric bass of the band of their grandfather, of no maker.
 */
const Q = Math.PI / 2;
const DARK: Look = { kind: 'wood', color: '#3A2117', color2: '#1F110C', rough: 0.4, scale: 14, axis: 'y' };
const PALE = plain('#EFE3C4', 0.4);
const STEEL: Look = { kind: 'metal', color: '#D8D6CF', rough: 0.3, metal: 1 };
const BRONZE: Look = { kind: 'metal', color: '#D9A45C', rough: 0.35, metal: 1 };

/** Yellow in the middle, brown around it, and black at the edge. */
export function burst(g: BufferGeometry, wide: number, high: number, tones = ['#F2B23E', '#C4601F', '#1A0E0A'], middle = 0): BufferGeometry {
  const [a, b, c] = tones.map((it) => new Color().setStyle(it, ''));
  return painted(g, (x, y, _z, _i, out) => {
    const d = Math.hypot(x / wide, (y - middle) / high);
    const [t, u] = [Math.min(1, Math.max(0, (d - 0.42) / 0.3)), Math.min(1, Math.max(0, (d - 0.72) / 0.24))];
    return out.copy(a).lerp(b, t * t * (3 - 2 * t)).lerp(c, u * u * (3 - 2 * u));
  });
}

function cutaway(size: number, { bass, top, side, sun, bind }: { bass: boolean; top: Look; side: Look; sun?: boolean; bind: Look }): Group {
  const it = group();
  // One shoulder is round, and the other one is cut, so that the hand gets to the last frets.
  const shape = outline([
    [0, -0.248], [-0.088, -0.241], [-0.166, -0.192], [-0.19, -0.115], [-0.168, -0.035], [-0.128, 0.03], [-0.122, 0.078], [-0.137, 0.132], [-0.13, 0.188], [-0.084, 0.224], [-0.036, 0.23],
    [0.036, 0.222], [0.052, 0.176], [0.084, 0.142], [0.128, 0.152], [0.137, 0.126], [0.122, 0.072], [0.128, 0.03], [0.168, -0.035], [0.19, -0.115], [0.166, -0.192], [0.088, -0.241],
  ], 170);
  it.add(piece(slab(shape, 0.088, 0.008, 3), side, [0, 0, -0.037]));
  it.add(piece(slab(shape, 0.012, 0.005, 3), bind, [0, 0, 0.0055], [0, 0, 0], [1.01, 1.008, 1]));
  const face = slab(shape, 0.012, 0.004, 3);
  it.add(piece(sun ? burst(fine(face, 0.02), 0.2, 0.26, undefined, -0.02) : face, top, [0, 0, 0.0085], [0, 0, 0], [0.98, 0.985, 1]));
  it.add(piece(rod(bass ? 0.05 : 0.0475, 0.002, 48), plain('#0E0806', 0.9), [0, 0.048, 0.0146], [Q, 0, 0]));
  for (const [R, r, look] of [[0.054, 0.0024, PALE], [0.06, 0.002, plain('#20242B', 0.4)], [0.0655, 0.0024, PALE]] as const) it.add(piece(hoop(R, r, 64), look, [0, 0.048, 0.0145], [0, 0, 0], [1, 1, 0.4]));
  const to = bass ? 0.74 : 0.62;
  neck(it, { from: 0.1, to, w0: bass ? 0.06 : 0.058, w1: bass ? 0.045 : 0.048, z: 0.018, board: DARK, back: side, frets: bass ? 21 : 20, nut: to, dots: '#F4EEDC' });
  const head = new Shape();
  const h = to - 0.62;
  head.moveTo(-0.026, 0.618 + h); head.lineTo(0.026, 0.618 + h); head.lineTo(0.042, 0.665 + h); head.lineTo(0.036, 0.775 + h); head.bezierCurveTo(0.02, 0.79 + h, 0.012, 0.772 + h, 0, 0.768 + h); head.bezierCurveTo(-0.012, 0.772 + h, -0.02, 0.79 + h, -0.036, 0.775 + h); head.lineTo(-0.042, 0.665 + h); head.closePath();
  it.add(piece(slab(head, 0.02, 0.005), plain('#121316', 0.25, { coat: 1 }), [0, 0, 0.008]));
  tuners(it, (bass ? [0.68, 0.74] : [0.672, 0.706, 0.74]).flatMap((y): [number, number, number][] => [[-0.022, y + h, -1], [0.022, y + h, 1]]), 0.016, bass ? 1.05 : 0.75);
  it.add(piece(block(0.05, 0.006, 0.01, 0.002), PALE, [0, to - 0.001, 0.026]), piece(block(bass ? 0.13 : 0.112, 0.026, 0.012, 0.005), DARK, [0, -0.112, 0.018]), piece(block(0.066, 0.004, 0.008, 0.002), PALE, [0, -0.107, 0.0265]));
  // The knobs of the pickup, on the shoulder.
  for (let i = 0; i < 4; i++) it.add(piece(pill(0.0055, 0.008, 0.3, 12), plain('#0C0D10', 0.4), [-0.112 + i * 0.004, 0.176 - i * 0.017, 0.0145], [Q, 0, 0]));
  strings(it, bass ? 4 : 6, [bass ? 0.024 : 0.026, -0.107, 0.03], [bass ? 0.016 : 0.02, to - 0.002, 0.0315], bass ? 0.0024 : 0.0015, bass ? STEEL : BRONZE);
  it.userData['pins'] = [[-0.06, 0.224, -0.037], [0, -0.248, -0.037]] satisfies Pins;
  it.scale.setScalar(size);
  return it;
}
export const acousticBass = (size = 1): Group => cutaway(size, { bass: true, top: plain('#111216', 0.14, { coat: 1 }), side: plain('#15161A', 0.2, { coat: 1 }), bind: plain('#D8D2C2', 0.4) });
export const sunburst = (size = 1): Group => cutaway(size, { bass: false, sun: true, top: plain('#FFFFFF', 0.16, { coat: 1 }), side: { kind: 'wood', color: '#5A2B18', color2: '#2E140B', rough: 0.24, scale: 8, axis: 'y', coat: 0.9 }, bind: PALE });

/** The bass of the band of the sixties: a black Jazz Bass with a white guard. The waist is shifted, there are two thin pickups, three knobs on a plate of steel and four keys in line. */
export function sixties(size = 1, tones: { body: Look; guard: Look; maple: Look; board: Look; steel: Look } = {
  body: plain('#0F1013', 0.14, { coat: 1 }), guard: plain('#F4F1E8', 0.3, { coat: 0.6 }), board: DARK, steel: STEEL,
  maple: { kind: 'wood', color: '#E3BC7E', color2: '#C99A58', rough: 0.35, scale: 9, axis: 'y', coat: 0.6 },
}): Group {
  const { body, guard, maple, board, steel } = tones;
  const it = group();
  const shape = outline([
    [0.012, -0.226], [-0.07, -0.236], [-0.138, -0.212], [-0.17, -0.155], [-0.16, -0.09], [-0.124, -0.03], [-0.114, 0.03], [-0.135, 0.1], [-0.158, 0.17], [-0.152, 0.226], [-0.12, 0.236], [-0.083, 0.19], [-0.056, 0.13], [-0.03, 0.1],
    [0.032, 0.09], [0.062, 0.084], [0.09, 0.12], [0.122, 0.15], [0.146, 0.13], [0.142, 0.07], [0.118, 0.01], [0.122, -0.04], [0.156, -0.1], [0.166, -0.16], [0.134, -0.21], [0.076, -0.226],
  ], 190);
  it.add(piece(slab(shape, 0.05, 0.016, 5), body));
  // The guard goes around the neck and down to the plate of the knobs.
  const white = outline([[-0.03, 0.078], [-0.062, 0.12], [-0.104, 0.186], [-0.13, 0.19], [-0.124, 0.13], [-0.1, 0.06], [-0.088, 0.0], [-0.07, -0.042], [-0.02, -0.052], [0.03, -0.046], [0.066, -0.06], [0.1, -0.07], [0.106, -0.03], [0.092, 0.02], [0.106, 0.07], [0.12, 0.112], [0.1, 0.118], [0.066, 0.078], [0.032, 0.07]], 150);
  it.add(piece(slab(white, 0.006, 0.002, 2), guard, [0, 0, 0.0265]));
  for (const [x, y] of [[-0.114, 0.17], [-0.092, 0.05], [-0.076, -0.03], [0.09, -0.052], [0.104, 0.1], [0.0, -0.043]] as const) it.add(piece(rod(0.0028, 0.002, 10), steel, [x, y, 0.0302], [Q, 0, 0]));
  neck(it, { from: 0.04, to: 0.72, w0: 0.054, w1: 0.036, z: 0.028, board, back: maple, frets: 20, nut: 0.72, dots: '#F2E9D3' });
  const top = new Shape();
  top.moveTo(-0.019, 0.715); top.lineTo(0.019, 0.715); top.bezierCurveTo(0.05, 0.745, 0.032, 0.775, 0.034, 0.81); top.bezierCurveTo(0.036, 0.85, 0.05, 0.87, 0.052, 0.9);
  top.bezierCurveTo(0.054, 0.945, 0.012, 0.955, 0.002, 0.92); top.bezierCurveTo(-0.002, 0.905, -0.018, 0.91, -0.024, 0.9); top.lineTo(-0.032, 0.76); top.bezierCurveTo(-0.034, 0.74, -0.02, 0.735, -0.019, 0.715);
  it.add(piece(slab(top, 0.022, 0.006), maple, [0, 0, 0.012]));
  tuners(it, [0, 1, 2, 3].map((i): [number, number, number] => [-0.018 + i * 0.002, 0.765 + i * 0.038, -1]), 0.022, 1.1);
  // Two thin pickups, each pole in a pair.
  const dark = plain('#0B0C0E', 0.4);
  for (const [y, tilt] of [[-0.012, 0], [-0.116, 0]] as const) {
    it.add(piece(block(0.086, 0.022, 0.014, 0.008), dark, [0, y, 0.035], [0, 0, tilt]));
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) it.add(piece(rod(0.0024, 0.003, 8), steel, [-0.0215 + i * 0.0143 + s * 0.0032, y, 0.0425], [Q, 0, 0]));
  }
  it.add(piece(block(0.074, 0.044, 0.012, 0.003), steel, [0, -0.172, 0.031]));
  for (let i = 0; i < 4; i++) it.add(piece(rod(0.0058, 0.022, 14), steel, [-0.0215 + i * 0.0143, -0.166, 0.04]));
  // The plate, with volume, volume and tone.
  const plate = outline([[0.086, -0.075], [0.106, -0.078], [0.116, -0.1], [0.12, -0.17], [0.106, -0.188], [0.09, -0.176], [0.082, -0.13], [0.078, -0.09]], 70);
  it.add(piece(slab(plate, 0.004, 0.0015, 2), steel, [0, 0, 0.0265]));
  for (const [x, y, r] of [[0.097, -0.094, 0.0125], [0.1, -0.124, 0.0125], [0.103, -0.152, 0.0095]] as const) it.add(piece(pill(r, 0.016, 0.25, 22, r * 0.9), dark, [x, y, 0.028], [Q, 0, 0]));
  it.add(piece(rod(0.0055, 0.004, 14), steel, [0.105, -0.176, 0.029], [Q, 0, 0]));
  strings(it, 4, [0.0215, -0.172, 0.047], [0.0145, 0.72, 0.039], 0.0024, steel);
  it.userData['pins'] = [[-0.145, 0.222, 0], [0, -0.226, 0]] satisfies Pins;
  it.scale.setScalar(size);
  return it;
}
