import { type Group, PlaneGeometry, Shape, Vector2 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { Q, lamp, metal, wood, word } from '../kit.ts';
import { ball, block, fine, group, piece, rod, slab } from '../sculpt/shapes.ts';
import { plain } from './people.ts';

export const LIME = plain('#F1E8D8', 0.92);
export const OAK = wood('#A8703E', '#7A4A26', 'x', 2);
const DARK = plain('#20242B', 0.5);

/** A plain cross of wood, with nobody on it, as in an evangelical church. */
export function cross(h: number, look: Look, k = 1): Group {
  const it = group();
  const t = 0.13 * k;
  it.add(piece(fine(block(t, h, t * 0.7, 0.014, 2), 0.4), look, [0, h / 2, 0]), piece(fine(block(h * 0.58, t, t * 0.72, 0.014, 2), 0.4), look, [0, h * 0.68, 0.001]));
  return it;
}
export const arch = (x: number, w: number, y0: number, h: number): Shape => { const s = new Shape(); s.moveTo(x - w / 2, y0); s.lineTo(x + w / 2, y0); s.lineTo(x + w / 2, y0 + h); s.absarc(x, y0 + h, w / 2, 0, Math.PI, false); s.lineTo(x - w / 2, y0); return s; };

/** The front of the church, on the street: white, with a roof in two waters, a door with an arch, and the cross on top. */
export function front(x: number, z: number): Group {
  const it = group([x, 0, z]);
  const [w, eave, peak] = [4.5, 2.75, 4.05];
  const face = new Shape([[-w / 2, 0], [w / 2, 0], [w / 2, eave], [0, peak], [-w / 2, eave]].map(([a, b]) => new Vector2(a, b)));
  face.holes.push(arch(0, 1.3, 0.24, 1.25), arch(-1.5, 0.5, 0.85, 0.75), arch(1.5, 0.5, 0.85, 0.75));
  const eye = new Shape(); eye.absarc(0, 3.28, 0.25, 0, Math.PI * 2, true); face.holes.push(eye);
  it.add(piece(fine(slab(face, 0.26, 0.012, 1, 20), 0.2), LIME));
  // What is behind the openings: warm light of who is already inside.
  it.add(piece(new PlaneGeometry(w - 0.5, 2.5), lamp('#FFDF9E', 1.25), [0, 1.3, -0.4]), piece(rod(0.42, 0.02, 26), lamp('#FFDF9E', 1.25), [0, 3.28, -0.3], [Q, 0, 0]));
  for (const s of [-1, 1]) {
    const long = Math.hypot(w / 2 + 0.3, (peak - eave) * (1 + 0.6 / w));
    it.add(piece(fine(block(long, 0.13, 0.9, 0.03, 2), 0.4), plain('#9A4B32', 0.8), [s * (w / 4 + 0.12), (eave + peak) / 2 + 0.05, 0.02], [0, 0, -s * Math.atan2(peak - eave, w / 2)]));
    it.add(piece(fine(block(0.24, eave, 0.12, 0.02, 2), 0.4), plain('#DDCDB2', 0.9), [s * (w / 2 - 0.12), eave / 2, 0.17]));
    // The two leaves of the door, open.
    const leaf = group([s * 0.66, 0.24, 0.14]); leaf.rotation.y = s * -2.0;
    leaf.add(piece(fine(block(0.62, 1.42, 0.06, 0.015, 2), 0.3), OAK, [-s * 0.31, 0.71, 0]), piece(ball(0.028, 12), metal('#D9A441', 0.3), [-s * 0.54, 0.72, 0.05]));
    it.add(leaf);
    for (const y of [1.1, 1.45]) it.add(piece(block(0.5, 0.03, 0.05, 0.006, 1), DARK, [s * 1.5, y, 0.02]));
    it.add(piece(block(0.03, 1.0, 0.05, 0.006, 1), DARK, [s * 1.5, 1.35, 0.02]));
  }
  it.add(piece(block(0.03, 0.5, 0.04, 0.006, 1), DARK, [0, 3.28, 0.02]), piece(block(0.5, 0.03, 0.04, 0.006, 1), DARK, [0, 3.28, 0.02]));
  for (let i = 0; i < 2; i++) it.add(piece(fine(block(2.2 - i * 0.4, 0.12, 0.9 - i * 0.4, 0.02, 2), 0.3), plain('#CFC6B4', 0.8), [0, 0.06 + i * 0.12, 0.5 - i * 0.2]));
  // It says what it is, and no more than that.
  const name = word('IGREJA EVANGÉLICA', 0.235, plain('#6B3F22', 0.5), { wdth: 92, depth: 0.05, gap: 0.03 }); name.position.set(0, 2.42, 0.15); it.add(name);
  const top = cross(1.05, plain('#7A4A26', 0.6)); top.position.set(0, peak + 0.02, 0.05); it.add(top);
  return it;
}
