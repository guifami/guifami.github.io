import { type Group, Shape } from 'three';
import type { Look } from '../../src/world/look.ts';
import { word } from '../kit.ts';
import { block, fine, group, hoop, hose, outline, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { chrome, neck } from './instruments.ts';
import { plain } from './people.ts';
import type { Pins } from './strap.ts';
import { burst } from './unplugged.ts';

/**
 * The guitar of the grandfather, after the picture that Gui sent: burgundy that goes to black at the edge, a pale line all
 * around it, a cutaway, and a black head. This one has twelve strings, in six pairs, and so a longer head with twelve keys.
 */
const Q = Math.PI / 2;
const ROSE: Look = { kind: 'wood', color: '#4A2E22', color2: '#2C1912', rough: 0.45, scale: 14, axis: 'y' };
const PALE = plain('#F1E6C6', 0.35);
const DARK = plain('#111115', 0.2, { coat: 1 });

export function twelve(size = 1): Group {
  const it = group();
  const shape = outline([
    [0, -0.248], [-0.086, -0.242], [-0.16, -0.198], [-0.187, -0.125], [-0.172, -0.045], [-0.138, 0.022], [-0.126, 0.075], [-0.133, 0.132], [-0.124, 0.186], [-0.082, 0.22], [-0.036, 0.226],
    [0.033, 0.22], [0.044, 0.186], [0.064, 0.17], [0.098, 0.186], [0.128, 0.194], [0.139, 0.17], [0.131, 0.125], [0.126, 0.075], [0.138, 0.022], [0.172, -0.045], [0.187, -0.125], [0.16, -0.198], [0.086, -0.242],
  ], 190);
  it.add(piece(slab(shape, 0.084, 0.008, 3), plain('#1A0A0D', 0.16, { coat: 1 }), [0, 0, -0.035]));
  for (const z of [0.0055, -0.0735]) it.add(piece(slab(shape, 0.01, 0.004, 3), PALE, [0, 0, z], [0, 0, 0], [1.012, 1.009, 1]));
  it.add(piece(burst(fine(slab(shape, 0.012, 0.004, 3), 0.014), 0.2, 0.262, ['#D01C38', '#8E1024', '#14060A'], -0.03), plain('#FFFFFF', 0.12, { coat: 1 }), [0, 0, 0.0085], [0, 0, 0], [0.975, 0.982, 1]));
  it.add(piece(rod(0.046, 0.002, 48), plain('#120507', 0.9), [0, 0.05, 0.0146], [Q, 0, 0]));
  for (const [R, r, look] of [[0.0495, 0.0018, plain('#1B0A0C', 0.4)], [0.055, 0.0028, plain('#D9A98C', 0.4)], [0.0595, 0.0013, plain('#1B0A0C', 0.4)]] as const) it.add(piece(hoop(R, r, 64), look, [0, 0.05, 0.0145], [0, 0, 0], [1, 1, 0.4]));

  neck(it, { from: 0.1, to: 0.62, w0: 0.063, w1: 0.053, z: 0.018, board: ROSE, back: DARK, frets: 22, nut: 0.62, dots: '#F4EEDC' });
  // The bridge has a wing on each side.
  const wing = new Shape();
  wing.moveTo(-0.1, -0.094); wing.quadraticCurveTo(-0.055, -0.108, 0, -0.104); wing.quadraticCurveTo(0.055, -0.108, 0.1, -0.094); wing.quadraticCurveTo(0.082, -0.136, 0.036, -0.14); wing.lineTo(-0.036, -0.14); wing.quadraticCurveTo(-0.082, -0.136, -0.1, -0.094);
  it.add(piece(slab(wing, 0.01, 0.003, 2), ROSE, [0, 0, 0.0185]), piece(block(0.075, 0.0045, 0.009, 0.002), PALE, [0, -0.112, 0.026]), piece(block(0.055, 0.006, 0.01, 0.002), PALE, [0, 0.619, 0.026]));

  // The head, and six keys on each side.
  const head = new Shape();
  head.moveTo(-0.028, 0.616); head.lineTo(0.028, 0.616); head.lineTo(0.041, 0.65); head.lineTo(0.046, 0.866); head.bezierCurveTo(0.03, 0.876, 0.014, 0.872, 0, 0.88); head.bezierCurveTo(-0.014, 0.872, -0.03, 0.876, -0.046, 0.866); head.lineTo(-0.041, 0.65); head.closePath();
  it.add(piece(slab(head, 0.02, 0.005), DARK, [0, 0, 0.008]));
  const keys = [0, 1, 2, 3, 4, 5].map((i) => 0.66 + i * 0.0325);
  for (const y of keys) for (const s of [-1, 1]) {
    it.add(piece(pill(0.0062, 0.02, 0.3, 14), chrome, [s * 0.027, y, 0.02], [Q, 0, 0]), piece(rod(0.0032, 0.03, 8), chrome, [s * 0.052, y, 0.006], [0, 0, Q]), piece(block(0.013, 0.02, 0.013, 0.0055, 3), PALE, [s * 0.07, y, 0.006]));
  }
  const name = word('YAMAHA', 0.0125, plain('#F6F3EA', 0.4), { wdth: 112, wght: 700, depth: 0.0016, gap: 0.0022 });
  name.position.set(0, 0.856, 0.0184);
  // A small flourish of gold below the name.
  it.add(name, piece(hose([[-0.012, 0.835, 0.0188], [-0.004, 0.845, 0.0188], [0.004, 0.838, 0.0188], [-0.002, 0.828, 0.0188], [0.006, 0.822, 0.0188], [0.013, 0.832, 0.0188]], 0.0011, 30, 6), plain('#E8C98A', 0.3)));

  // Six pairs: the two strings of a pair are almost together.
  const bronze: Look = { kind: 'metal', color: '#E2B878', rough: 0.3, metal: 1 };
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const t = (i / 5) * 2 - 1;
    const [ax, bx] = [t * 0.0285 + s * 0.0019, t * 0.0225 + s * 0.0014];
    const [ay, az, by, bz] = [-0.112, 0.0315, 0.62, 0.0315];
    const r = (0.0016 - i * 0.00014) * (s > 0 ? 0.62 : 1);
    it.add(piece(rod(r, Math.hypot(bx - ax, by - ay), 6), bronze, [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2], [0, 0, -Math.atan2(bx - ax, by - ay)]));
    // From the nut to its own key.
    const [kx, ky] = [Math.sign(t) * 0.027, keys[(t < 0 ? i : 5 - i) * 2 + (s > 0 ? 1 : 0)]];
    it.add(piece(rod(r, Math.hypot(kx - bx, ky - by), 5), bronze, [(bx + kx) / 2, (by + ky) / 2, 0.0268], [0, 0, -Math.atan2(kx - bx, ky - by)]));
  }
  // The controls of the pickup, on the shoulder.
  it.add(piece(block(0.012, 0.075, 0.034, 0.004, 2), plain('#0B0C0F', 0.35), [-0.129, 0.095, -0.036], [0, 0, 0.08]));
  for (let i = 0; i < 3; i++) it.add(piece(rod(0.0055, 0.006, 12), chrome, [-0.137, 0.075 + i * 0.02, -0.036], [0, 0, Q]));
  it.userData['pins'] = [[-0.06, 0.22, -0.035], [0, -0.248, -0.035]] satisfies Pins;
  it.scale.setScalar(size);
  return it;
}
