import { type BufferGeometry, Color, type Group, Shape } from 'three';
import type { Look } from '../../src/world/look.ts';
import { block, fine, group, hoop, outline, painted, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { neck, strings, tuners } from './instruments.ts';
import { plain } from './people.ts';
import type { Pins } from './strap.ts';

/**
 * The two instruments of the brothers in the film, after the picture that Gui sent: a black acoustic bass and a guitar in
 * sunburst, both with a cutaway.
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
