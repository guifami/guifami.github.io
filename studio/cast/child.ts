import { Color, type Group, Matrix4, Quaternion, Vector3 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { type P3, type Sdf, above, below, carve, common, dented, ellipsoid, inflate, join, melt, mesh, moved, slope, sphere, touch } from '../sculpt/sdf.ts';
import { group, hose, painted, piece } from '../sculpt/shapes.ts';
import { type Recipe, makeHat, plain, roll } from './people.ts';

/**
 * The heads of the two brothers when they were children, closer to how they were: straight dark brown hair, long
 * enough for the ears, a fringe to one side, thick straight brows, brown almond eyes, full cheeks and a small smile.
 * They were made by looking at public pictures of the time. They are still dolls: nothing here is a photograph.
 */
const { abs, exp, hypot, max, min, sin, sqrt } = Math;
const clamp = (v: number): number => min(1, max(0, v));
const mixed = (a: string, b: string): ((t: number, out: Color) => Color) => { const [p, q] = [a, b].map((c) => new Color().setStyle(c, '')); return (t, out) => out.copy(p).lerp(q, clamp(t)); };

/** Head in the same units as the others: about 2 tall, chin near 0.1, looking to +Z. */
export function childHead(recipe: Recipe): Group {
  const { face, hair, outfit, likeness } = recipe;
  const who = likeness ?? 'gui';
  const s = who === 'rafa' ? -1 : 1;
  const tone = recipe.skin ?? '#EBB391';
  const head = group();
  const cry = face === 'scream' || face === 'howl';
  const drop = cry ? 0.13 : face === 'sing' ? 0.05 : 0;
  // Gui has the rounder face, and Rafa the longer one.
  const round = who === 'gui' ? 1 : 0;
  const skull = ellipsoid([0, 1.06, -0.06], [0.9, 0.96, 0.9]);
  const jaw = ellipsoid([0, 0.6 - drop - (1 - round) * 0.03, 0.12], [0.665 + round * 0.035, 0.53 + drop * 0.4, 0.65]);
  const cheeks = join(...[1, -1].map((k) => sphere([k * (0.39 + round * 0.02), 0.57, 0.46], 0.3 + round * 0.015)));
  const chin = ellipsoid([0, 0.17 - drop, 0.56], [0.2, 0.13, 0.2]);
  const nose = melt(0.07, ellipsoid([0, 0.75, 0.93], [0.1, 0.082, 0.115]), ellipsoid([0.085, 0.735, 0.87], [0.062, 0.055, 0.08]), ellipsoid([-0.085, 0.735, 0.87], [0.062, 0.055, 0.08]), roll([[0, 0.96, 0.82], [0, 0.8, 0.92]], [0.05, 0.075]));
  const bare: Sdf = melt(0.09, melt(0.3, skull, jaw, cheeks, chin), nose);
  let skin = bare;

  // The mouth: a short arch, open just enough for the edge of the teeth, and a round one to sing.
  const half = 0.212;
  const upper = (x: number): number => 0.437 + 1.15 * x * x;
  const smile: Sdf = (x, y, z) => {
    const d = max((y - upper(x)) * 0.88, (upper(x) - 0.088 * max(0, 1 - (x / half) ** 2) ** 0.7 - y) * 0.88);
    const past = abs(x) - half;
    return max(past > 0 ? hypot(past, d) : d, 0.4 - z);
  };
  const hole: Sdf = face === 'grin' ? smile
    : face === 'sing' ? ellipsoid([0, 0.42, 0.88], [0.175, 0.145, 0.42]) : face === 'howl' ? ellipsoid([0, 0.38, 0.86], [0.34, 0.26, 0.45]) : ellipsoid([0, 0.36, 0.86], [0.29, 0.3, 0.45]);
  skin = carve(0.035, skin, hole);

  // The eyes sit in the face, with lids around them, and both look ahead.
  const open = face === 'scream' ? 1.2 : face === 'sing' ? 1 : 0.92;
  const [w, hu, hl] = [0.172, 0.122 * open, 0.084 * open];
  const [Ru, Rl] = [hu, hl].map((h) => (w * w + h * h) / (2 * h));
  const lens = (x: number, y: number): number => max(hypot(x, y + Ru - hu) - Ru, hypot(x, y - Rl + hl) - Rl);
  const eyes = [1, -1].map((k) => {
    const [ex, ey] = [k * 0.335, 0.92];
    const ez = touch(bare, ex, ey);
    const turn = new Quaternion().slerp(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), slope(bare, ex, ey, ez)), 0.5);
    // The outer corner is a little higher.
    turn.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), k * 0.07));
    const m = new Matrix4().compose(new Vector3(ex, ey, ez), turn, new Vector3(1, 1, 1));
    return { k, ex, ey, ez, turn, m };
  });
  const shut = face === 'howl';
  if (!shut) for (const { m } of eyes) skin = carve(0.022, skin, moved((x, y, z) => max(lens(x, y), abs(z) - 0.12), m));
  const ear = (k: number): Sdf => carve(0.06, ellipsoid([k * 0.93, 0.82, -0.06], [0.12, 0.21, 0.14]), ellipsoid([k * 1.03, 0.84, 0.03], [0.06, 0.12, 0.08]));
  skin = melt(0.05, skin, ear(1), ear(-1));
  const lidded = (it: Sdf, by: number, extra = 0): Sdf => outfit.hat ? carve(0.05, it, moved(above(by), new Matrix4().makeRotationX((outfit.hat.tilt ?? 0) + extra).setPosition(0, 1.28, -0.08))) : it;
  skin = lidded(skin, 0.12);
  const room = { from: [-1.15, -0.3, -1.12] as P3, to: [1.15, 2.2, 1.2] as P3 };
  // Warm cheeks and nose, as after running, that fade into the skin.
  const [base, warm] = [new Color().setStyle(tone, ''), new Color().setStyle('#DE8468', '')];
  const flush = (x: number, y: number, z: number) => (z < 0 ? 0 : 0.42 * exp(-(((abs(x) - 0.5) / 0.2) ** 2) - ((y - 0.6) / 0.16) ** 2) + 0.34 * exp(-((x / 0.13) ** 2) - ((y - 0.74) / 0.09) ** 2)) + 0.4 * clamp((abs(x) - 0.92) * 9);
  head.add(piece(painted(mesh(skin, room, 0.025), (x, y, z, _i, out) => out.copy(base).lerp(warm, clamp(flush(x, y, z)))), plain(tone, 0.5, { soft: 0.4 })));

  // Lips: hardly more than the edge of the skin, and almost of its colour. Then the dark inside, teeth and tongue.
  const lips = common(0.012, common(0.012, inflate(bare, 0.012), inflate(hole, face === 'grin' ? 0.024 : 0.03)), (x, y, z) => max(-hole(x, y, z) + 0.002, -bare(x, y, z) - 0.05));
  const near = { from: [-0.5, -0.05, 0.4] as P3, to: [0.5, 0.85, 1.15] as P3 };
  head.add(piece(mesh(lips, near, 0.0105), plain(`#${base.clone().lerp(new Color().setStyle('#C98570', ''), 0.5).getHexString('')}`, 0.55, { soft: 0.4 })));
  head.add(piece(mesh(common(0.01, inflate(hole, 0.02), (x, y, z) => bare(x, y, z) + 0.1), near, 0.026), plain('#54101C', 0.5)));
  const row = face === 'grin' ? (x: number) => upper(x) - 0.062 : face === 'sing' ? () => 0.505 : face === 'howl' ? () => 0.53 : () => 0.55;
  // A thin line between one tooth and the next.
  const teeth = common(0.012, common(0.012, inflate(hole, 0.01), (x, y) => row(x) - y), (x, y, z) => max(bare(x, y, z) + 0.05 + 0.008 * clamp(1 - abs(((x / 0.082 + 40.5) % 1) - 0.5) * 9), -bare(x, y, z) - 0.17));
  head.add(piece(mesh(teeth, near, 0.0135), plain('#FBF7EC', 0.25, { coat: 0.4 })));
  if (face !== 'grin') { const low = face === 'sing' ? 0.3 : face === 'howl' ? 0.16 : 0.12; head.add(piece(mesh(common(0.03, inflate(hole, -0.01), ellipsoid([0, low, 0.62], [0.22, 0.12, 0.26])), near, 0.022), plain('#DD6069', 0.35))); }

  const [iris, rim] = [mixed('#6A3F22', '#3A1F12'), new Color().setStyle('#1E100B', '')];
  for (const { k, ex, ey, ez, turn, m } of eyes) {
    const onFace = (x: number, y: number, by: number): P3 => { const p = new Vector3(x, y, 0).applyMatrix4(m); return [p.x, p.y, touch(bare, p.x, p.y) + by]; };
    const arc = (R: number, h: number, way: 1 | -1, by: number, reach = 1) => Array.from({ length: 11 }, (_, i): P3 => { const x = w * reach * (i / 5 - 1); return onFace(x, way * (sqrt(max(0, R * R - x * x)) - R + h), by); });
    if (shut) {
      head.add(piece(hose(Array.from({ length: 9 }, (_, i): P3 => { const t = i / 4 - 1; return onFace(t * 0.15, 0.05 - t * t * 0.1 - t * k * 0.02, 0.012); }), 0.03, 30, 8), plain('#23130E', 0.45)));
    } else {
      const ball = group([ex, ey, ez]);
      ball.quaternion.copy(turn);
      const r = 0.222;
      const ahead = new Vector3(0, -0.01, 1).normalize().applyQuaternion(turn.clone().invert());
      const [cz, at] = [-r + 0.004, ahead.multiplyScalar(r)];
      const white = mesh(sphere([0, 0, cz], r), { from: [-0.205, -0.165, -0.14], to: [0.205, 0.165, 0.03] }, 0.0068);
      ball.add(piece(painted(white, (x, y, z, _i, out) => {
        const d = hypot(x - at.x, y - at.y, z - cz - at.z);
        if (d < 0.047) return out.setStyle('#0A0605', '');
        if (d < 0.116) return iris((y - at.y) / 0.12 + 0.5, out).lerp(rim, clamp((d - 0.09) / 0.02));
        return out.setStyle('#F7F1EA', '').lerp(warm, clamp((abs(x) - 0.125) * 3.2));
      }), plain('#F7F1EA', 0.1, { coat: 1 })));
      const shine = (dx: number, dy: number, by: number) => ball.add(piece(mesh(sphere([0, 0, 0], by), { from: [-0.05, -0.05, -0.05], to: [0.05, 0.05, 0.05] }, 0.0085), plain('#FFFFFF', 0.4, { glow: 0.45 }), [at.x + dx, at.y + dy, cz + at.z - 0.004]));
      shine(0.032, 0.04, 0.0215); shine(-0.03, -0.034, 0.0105);
      head.add(ball);
      // The line of the lashes above, a softer one below, and the fold of the lid.
      head.add(piece(hose(arc(Ru, hu, 1, 0.006, 1.03), 0.0165, 26, 7), plain('#22130E', 0.5)), piece(hose(arc(Rl, hl, -1, 0.0, 0.94), 0.007, 22, 6), plain('#8A5240', 0.6)));
      head.add(piece(hose(arc(Ru, hu + 0.042, 1, -0.002, 0.95), 0.008, 24, 6), plain('#C98468', 0.6)));
    }
    // Thick brows, almost straight, made of hair that lies to the side.
    const lift = { scream: 0.085, howl: -0.01, sing: 0.045, grin: 0.03 }[face as string] ?? 0.02;
    const slant = { scream: 0.16, howl: 0.24, sing: 0.12, grin: 0.09 }[face as string] ?? 0.08;
    const line = (x: number) => ey + 0.235 + lift - (x - 0.31) ** 2 * 1.2 - (x - 0.2) * slant;
    const wide = (x: number) => 0.034 * clamp((x - 0.08) / 0.12) ** 0.6 * (1 - 0.62 * clamp((x - 0.34) / 0.27));
    const brow: Sdf = (x, y, z) => { const a = x * k; return max(bare(x, y, z) - 0.024 + 0.005 * sin(a * 62 + y * 95), abs(y - line(a)) - wide(a), 0.115 - a, a - 0.6, -bare(x, y, z) - 0.05); };
    head.add(piece(mesh(brow, { from: [k > 0 ? 0.08 : -0.64, 0.95, 0.3], to: [k > 0 ? 0.64 : -0.08, 1.4, 1.1] }, 0.0125), plain(hair.brows ?? '#2B1911', 0.8)));
  }

  head.add(childHair(hair.color, s, lidded));
  if (outfit.hat) head.add(makeHat(outfit.hat));
  return head;
}

/** Straight hair in layers: it starts at the crown, covers the top of the ears, and the fringe goes to one side. */
function childHair(color: string, s: number, lidded: (it: Sdf, by: number, extra?: number) => Sdf) {
  const locks: Sdf[] = [];
  const shell = carve(0.06, ellipsoid([0, 1.1, -0.1], [1.035, 1.035, 1.045]), ellipsoid([0, 0.55, 1.02], [0.87, 0.76, 0.88]), below(0.4));
  const crown: P3 = [-s * 0.32, 1.98, -0.05];
  const on = (x: number, grow = 0): number => sqrt(max(0, 1 - (x / 1.04) ** 2)) * (0.95 + grow);
  // The fringe, from the parting to the other side. The tips get longer and thinner.
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const x = -s * 0.52 + s * t * 1.32;
    const jitter = sin(i * 2.7) * 0.03;
    locks.push(roll([crown, [x * 0.62 - s * 0.16, 1.86, 0.52 * on(x * 0.7)], [x * 0.92 - s * 0.05, 1.5, 0.86 * on(x * 0.92)], [x * 0.96 + s * 0.2, 1.2 - t * 0.13 + jitter, on(x * 0.96 + s * 0.16, 0.05) + 0.01]], [0.1, 0.15, 0.125, 0.022], 0.07));
  }
  // What falls on the short side of the parting.
  for (const [x, low] of [[0.62, 1.2], [0.8, 1.02]] as const) locks.push(roll([crown, [-s * x * 0.95, 1.74, 0.36], [-s * (x + 0.08), 1.42, 0.62 * on(x)], [-s * (x + 0.13), low, 0.72 * on(x)]], [0.1, 0.14, 0.12, 0.03], 0.07));
  for (const e of [-1, 1]) {
    locks.push(roll([[e * 0.7, 1.64, 0.24], [e * 0.93, 1.2, 0.36], [e * 0.935, 0.78, 0.34]], [0.16, 0.13, 0.025], 0.1));
    locks.push(roll([[e * 0.76, 1.55, 0.02], [e * 0.96, 1.1, 0.12], [e * 0.98, 0.66, 0.13]], [0.17, 0.14, 0.03], 0.1));
    locks.push(roll([[e * 0.74, 1.5, -0.28], [e * 0.93, 1.0, -0.2], [e * 0.93, 0.5, -0.12]], [0.19, 0.15, 0.035], 0.1));
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + ((i - 4) / 4) * 1.2;
    const [dx, dz] = [sin(a), Math.cos(a)];
    locks.push(roll([[dx * 0.8, 1.35, dz * 0.82 - 0.1], [dx * 0.97, 0.8, dz * 0.93 - 0.08], [dx * 0.84, 0.3 + (i % 2) * 0.045, dz * 0.8 - 0.06]], [0.22, 0.18, 0.075], 0.1));
  }
  // Strands go down from the crown, and turn with the fringe.
  const strands = (x: number, y: number, z: number): number => {
    const sweep = s * 0.8 * clamp((y - 1.0) / 1.0) * clamp(z + 0.4);
    return Math.atan2(x + sweep, z + 0.12) * 25 + sin(y * 3.4 + x * 2) * 0.6;
  };
  const cut = melt(0.075, shell, ...locks);
  let all: Sdf = dented(cut, (x, y, z) => -0.0065 * sin(strands(x, y, z)) - 0.005 * sin(strands(x, y, z) * 0.37 + 1));
  all = lidded(lidded(all, 0.05), 0, 0.32);
  const [deep, light] = [new Color().setStyle(color, '').multiplyScalar(0.74), new Color().setStyle(color, '').lerp(new Color().setStyle('#8A5A36', ''), 0.26)];
  const g = mesh(all, { from: [-1.3, 0, -1.35], to: [1.3, 2.4, 1.35] }, 0.0265);
  const look: Look = plain(color, 0.56, { soft: 0.2 });
  return piece(painted(g, (x, y, z, _i, out) => out.copy(deep).lerp(light, clamp(0.45 + 0.3 * sin(strands(x, y, z) + 0.6) + 0.2 * sin(strands(x, y, z) * 0.43) + (y - 1.3) * 0.25))), look);
}
