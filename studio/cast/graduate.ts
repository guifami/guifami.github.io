import type { Group } from 'three';
import type { Look } from '../../src/world/look.ts';
import { Q, lamp, metal } from '../kit.ts';
import { type P3, type Sdf, common, dented, inflate, mesh } from '../sculpt/sdf.ts';
import { ball, block, fine, group, hoop, piece, pill, rod } from '../sculpt/shapes.ts';
import { type Figure, makePerson, plain } from './people.ts';
import { GUI } from './wardrobe.ts';

const GOWN: Look = { kind: 'cloth', color: '#17181D', color2: '#0F1014', rough: 0.86 };
const SASH: Look = { kind: 'cloth', color: '#2A4BC4', color2: '#2340AC', rough: 0.55 };
const LACE = plain('#F8F7F2', 0.85);
const GOLD = plain('#F2B632', 0.45);
const { sin, abs, hypot, atan2, max, min } = Math;

/** The square cap, in units of the head: it goes over the hair, a little to the back. */
function cap(): Group {
  const it = group([0, 1.2, -0.06]);
  it.rotation.set(-0.1, 0, 0);
  it.add(piece(rod(1.1, 0.5, 44, 1.04), GOWN, [0, 0.1, 0]));
  it.add(piece(block(2.35, 0.075, 2.35, 0.02, 2), GOWN, [0, 0.39, 0], [0, Math.PI / 4, 0]));
  it.add(piece(pill(0.1, 0.06, 0.5, 16), GOLD, [0, 0.42, 0]));
  // The cord goes from the button to the edge, and falls beside the face.
  const [ex, ez] = [1.12, 0.62];
  it.add(piece(rod(0.026, hypot(ex, ez), 8), GOLD, [ex / 2, 0.445, ez / 2], [Q, 0, -atan2(ez, ex) + Q]));
  it.add(piece(rod(0.026, 0.5, 8), GOLD, [ex, 0.2, ez]), piece(ball(0.07, 12), GOLD, [ex, -0.05, ez]), piece(rod(0.055, 0.42, 14, 0.1), GOLD, [ex, -0.29, ez]));
  return it;
}

/** The day of the degree: gown, blue sash, white lace, square cap, and the diploma in his hand. */
export function graduate(name: string): Figure {
  const black = plain('#17181D', 0.5);
  const it = makePerson({
    ...GUI.today, face: 'grin', hands: ['fist', 'open'],
    outfit: { top: GOWN, sleeves: 'long', suit: { shirt: LACE, tie: black, notch: 0.66, buttons: 0, lapels: false }, bottom: GOWN, shoes: '#15161A', sole: '#0C0D10', hat: { shape: 'none', look: GOWN } },
  });
  it.root.name = name;
  const { spine, hips, shirt, neck, arms, build: b } = it;
  // The skirt of the gown, in folds that open to the hem.
  const [top, hem] = [0.13, -b.leg + 0.17];
  const skirt: Sdf = (x, y, z) => {
    const t = min(1, max(0, (top - y) / (top - hem)));
    const [rx, rz] = [b.shoulder * 0.86 + t * 0.105, b.depth * 1.04 + t * 0.1];
    const fold = (0.004 + 0.013 * t) * sin(atan2(x / rx, z / rz) * 13 + sin(y * 6) * 0.4);
    return max((hypot(x / rx, z / rz) - 1) * min(rx, rz) - fold, y - top, hem - y) * 0.8;
  };
  hips.add(piece(mesh(skirt, { from: [-0.42, hem - 0.03, -0.36], to: [0.42, top + 0.03, 0.36] }, 0.0125), GOWN));
  // The sash goes round the waist.
  const T = b.torso;
  const area = { from: [-0.42, -0.2, -0.42] as P3, to: [0.42, 0.72, 0.48] as P3 };
  const band: Sdf = common(0.01, common(0.01, inflate(shirt, 0.02), (_x, y) => abs(y - T * 0.2) - 0.052), (x, y, z) => -shirt(x, y, z) - 0.012);
  spine.add(piece(mesh(dented(band, (_x, y) => 0.0025 * sin(y * 150)), area, 0.0095), SASH));
  // Lace on the chest, in three layers.
  let z = 0.5;
  while (shirt(0, T * 0.74, z) > 0) z -= 0.002;
  for (let i = 0; i < 3; i++) spine.add(piece(pill(0.052 + i * 0.012, 0.075, 0.5, 20, 0.03), LACE, [0, T * (0.86 - i * 0.12), z - 0.012 + i * 0.008], [0.12, 0, 0], [1, 1, 0.42]));
  // Wide sleeves.
  for (const arm of arms) {
    arm.top.add(piece(rod(b.limb * 1.5, b.arm * 0.95, 26, b.limb * 1.62), GOWN, [0, -b.arm * 0.52, 0]), piece(ball(b.limb * 1.56, 22), GOWN, [0, -0.012, 0]));
    const bell: Sdf = (x, y, w) => { const t = min(1, max(0, -y / (b.fore * 0.86))); const r = b.limb * 1.5 + t * 0.052 + 0.004 * t * sin(atan2(x, w) * 9); return max(hypot(x, w) - r, y - 0.03, -b.fore * 0.86 - y) * 0.9; };
    arm.mid.add(piece(mesh(bell, { from: [-0.18, -b.fore, -0.18], to: [0.18, 0.06, 0.18] }, 0.0095), GOWN), piece(hoop(b.limb * 1.5 + 0.049, 0.007, 36), SASH, [0, -b.fore * 0.84, 0], [Q, 0, 0]));
  }
  (neck.children[0] as Group).add(cap());
  // The diploma, rolled, with its ribbon.
  const roll = group([0, -b.hand * 1.02, b.hand * 0.42]);
  roll.add(piece(rod(0.036, 0.42, 22), plain('#FBF6E8', 0.7), [0, 0, 0], [0, 0, Q]), piece(rod(0.027, 0.426, 18), plain('#E8DFC6', 0.8), [0, 0, 0], [0, 0, Q]));
  roll.add(piece(rod(0.039, 0.03, 22), plain('#D3122A', 0.4), [0.12, 0, 0], [0, 0, Q]), ...[-1, 1].map((s) => piece(block(0.016, 0.07, 0.006, 0.002, 1), plain('#D3122A', 0.4), [0.12 + s * 0.013, -0.056, 0.026], [0, 0, s * 0.35])));
  arms[0].end.add(roll);
  return it;
}

/** A camera on its tripod, and the flash beside it. It looks to +Z. `glow` is the light of the click, a figure of its own. */
export function photographer(): { set: Group; glow: Group } {
  const set = group();
  const dark = plain('#1C1F26', 0.4);
  const steel = metal('#8D949F', 0.35);
  for (const a of [0, 2.1, 4.2]) { const leg = group([0, 1.12, 0]); leg.rotation.y = a; leg.add(piece(rod(0.02, 1.2, 10), dark, [0, -0.56, 0.23], [-0.4, 0, 0]), piece(ball(0.032, 10), dark, [0, -1.1, 0.46])); set.add(leg); }
  set.add(piece(rod(0.03, 0.3, 12), steel, [0, 1.2, 0]), piece(fine(block(0.4, 0.28, 0.17, 0.045, 4), 0.3), dark, [0, 1.48, 0]), piece(block(0.17, 0.09, 0.14, 0.03, 3), dark, [0, 1.645, 0]));
  set.add(piece(rod(0.105, 0.2, 28, 0.115), dark, [0, 1.475, 0.17], [Q, 0, 0]), piece(hoop(0.105, 0.014, 32), steel, [0, 1.475, 0.27]), piece(rod(0.09, 0.012, 26), plain('#2A3F66', 0.08, { coat: 1 }), [0, 1.475, 0.27], [Q, 0, 0]));
  set.add(piece(fine(block(0.26, 0.17, 0.01, 0.006, 1), 0.4), lamp('#9FC8FF', 1.0), [0, 1.48, -0.09]), piece(ball(0.02, 10), lamp('#FF3B30', 3, { react: 'led' }), [0.15, 1.6, -0.08]));
  // The flash: a big white umbrella on a stand.
  const soft = group([-1.05, 0, -0.1]);
  for (const a of [0.5, 2.6, 4.7]) { const leg = group([0, 0.42, 0]); leg.rotation.y = a; leg.add(piece(rod(0.015, 0.5, 8), dark, [0, -0.2, 0.15], [-0.64, 0, 0])); soft.add(leg); }
  soft.add(piece(rod(0.02, 1.8, 10), dark, [0, 1.12, 0]));
  const dish = group([0, 2.1, 0]); dish.rotation.x = 0.22;
  dish.add(piece(rod(0.12, 0.34, 28, 0.44), dark, [0, 0, 0.0], [-Q, 0, 0]), piece(rod(0.43, 0.02, 40), lamp('#FFF6E4', 0.9), [0, 0, 0.18], [Q, 0, 0]));
  soft.add(dish); set.add(soft);
  const glow = group();
  const shine = group([-1.05, 2.1, -0.1]); shine.rotation.x = 0.22;
  shine.add(piece(rod(0.44, 0.03, 40), lamp('#FFFFFF', 9), [0, 0, 0.2], [Q, 0, 0]));
  glow.add(shine, piece(block(0.15, 0.06, 0.02, 0.01, 1), lamp('#FFFFFF', 9), [0, 1.65, 0.08]));
  return { set, glow };
}
