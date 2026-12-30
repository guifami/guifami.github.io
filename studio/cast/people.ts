import { Color, Group, Matrix4, Object3D, Quaternion, Shape, Vector3 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { type Build, type Limb, type Person, bend, inRoot, strike } from '../../src/world/puppet.ts';
import {
  type P3, type Sdf, above, below, box, carve, common, dented, ellipsoid, inflate, join, melt, mesh, moved, ring, slope,
  sphere, stick, touch,
} from '../sculpt/sdf.ts';
import { block, dice, fine, group, hoop, hose, painted, piece, rod, slab } from '../sculpt/shapes.ts';
import { childHead } from './child.ts';

export type Face = 'scream' | 'grin' | 'calm' | 'wonder' | 'howl' | 'smile' | 'sing';
export type Age = 'five' | 'nine' | 'teen' | 'adult' | 'elder';

const BUILDS: Record<Age, Build> = {
  five: { leg: 0.3, thigh: 0.14, hipW: 0.07, torso: 0.29, shoulder: 0.125, depth: 0.1, arm: 0.13, fore: 0.12, limb: 0.041, head: 0.235, neck: 0.02, belly: 0.02, hand: 0.05, foot: 0.075 },
  nine: { leg: 0.49, thigh: 0.235, hipW: 0.085, torso: 0.37, shoulder: 0.16, depth: 0.112, arm: 0.195, fore: 0.185, limb: 0.047, head: 0.25, neck: 0.035, belly: 0.0, hand: 0.06, foot: 0.092 },
  teen: { leg: 0.62, thigh: 0.3, hipW: 0.092, torso: 0.45, shoulder: 0.188, depth: 0.12, arm: 0.23, fore: 0.215, limb: 0.05, head: 0.258, neck: 0.045, belly: 0, hand: 0.066, foot: 0.106 },
  adult: { leg: 0.7, thigh: 0.34, hipW: 0.1, torso: 0.5, shoulder: 0.215, depth: 0.135, arm: 0.255, fore: 0.235, limb: 0.057, head: 0.262, neck: 0.05, belly: 0, hand: 0.07, foot: 0.112 },
  elder: { leg: 0.68, thigh: 0.33, hipW: 0.112, torso: 0.52, shoulder: 0.225, depth: 0.165, arm: 0.25, fore: 0.23, limb: 0.063, head: 0.265, neck: 0.04, belly: 0.05, hand: 0.075, foot: 0.112 },
};

export interface Outfit {
  top: Look;
  sleeves: 'none' | 'short' | 'rolled' | 'long';
  collar?: boolean;
  hood?: boolean;
  /** T-shirt that shows under an open shirt. */
  under?: Look;
  /** A cardigan shows more of what is under it, and the collar comes from there. */
  cardigan?: boolean;
  /** A jumper with a short zip and a collar that stands: the zip, and the small mark on the chest. */
  quarterZip?: { teeth: Look; mark: Look };
  /** Tabs that close the chest, on a collar that stands open, and a band of the same leather on the sleeve. */
  toggles?: Look;
  /** A jacket over a shirt, with or without a tie. It opens above `notch`, a part of the height of the chest. */
  suit?: { shirt: Look; tie?: Look; stripes?: readonly string[]; wide?: number; notch: number; buttons: number; collar?: Look; lapels?: boolean; square?: Look };
  /** The small mark of a polo shirt, which only has two buttons. */
  polo?: Look;
  /** Colours of a T-shirt that was tied and dyed. */
  dye?: readonly string[];
  /** A print of big leaves, on a pale ground. */
  leaves?: readonly string[];
  /** A wide neck, that shows the collarbones. */
  low?: boolean;
  /** It falls over the hips. */
  loose?: boolean;
  braces?: Look;
  strap?: Look;
  /** A vest without sleeves, open in front, over everything else. */
  vest?: Look;
  /** A band of colour across the chest of the T-shirt. */
  stripe?: Look;
  /** Trousers with a pressed crease and almost no folds. */
  tailored?: boolean;
  bottom: Look;
  shorts?: boolean | 'knee';
  shoes: string;
  sole?: string;
  /** Boots have no laces, and trainers may have three stripes on each side. */
  boots?: boolean;
  stripes?: string;
  /** 'none' only makes room for one that is put on later. */
  hat?: { shape: 'cap' | 'army' | 'flat' | 'santa' | 'none'; look: Look; tilt?: number };
}

export interface Recipe {
  age: Age;
  /** One of the two brothers as a child, with his own face. */
  likeness?: 'gui' | 'rafa';
  face: Face;
  /** `light` is the colour of the lighter strands. */
  hair: { cut: 'left' | 'right' | 'short' | 'swept' | 'grey' | 'mop' | 'combed' | 'slick' | 'cropped' | 'long' | 'tied' | 'layered'; color: string; light?: string; brows?: string };
  /** A rectangular frame, unless it says another shape. `fleck` makes it tortoiseshell. */
  glasses?: string | { color: string; shape: 'round' | 'slim' | 'large'; fleck?: string };
  /** Changes to the body of that age, and how round the face is, from 0 to 1. */
  build?: Partial<Build>;
  full?: number;
  /** Trimmed close to the skin, from a shadow to a beard. A goatee is only around the mouth. */
  beard?: { color: string; thick: number; goatee?: boolean };
  moustache?: string;
  /** The two front teeth show more when they smile. */
  teeth?: boolean;
  /** Two small pearls, or hoops. */
  earrings?: string | { hoop: string };
  /** Eyelashes, and lips of this colour. */
  lips?: string;
  /** How wide the head is, for its height. */
  wide?: number;
  skin?: string;
  outfit: Outfit;
  hands?: [Grip, Grip];
}
export type Grip = 'fist' | 'open' | 'relaxed';

const plain = (color: string, rough = 0.55, more: Partial<Look> = {}): Look => ({ kind: 'plain', color, rough, ...more });

/** A lock of hair, or any other tapered clay roll. */
const roll = (points: P3[], radii: number[], k = 0.05): Sdf =>
  melt(k, ...points.slice(1).map((p, i) => stick(points[i], p, radii[i], radii[i + 1])));

const turnedSdf = (part: Sdf, at: P3, turn: P3): Sdf =>
  moved(part, new Object3DMatrix(at, turn).matrix);

class Object3DMatrix {
  matrix: Matrix4;
  constructor(at: P3, turn: P3) {
    const o = new Object3D();
    o.position.set(...at);
    o.rotation.set(...turn);
    o.updateMatrix();
    this.matrix = o.matrix;
  }
}

/** Head in its own units: about 2 tall, chin near 0.1, looking to +Z. */
function makeHead(recipe: Recipe): Group {
  const { face, hair, outfit } = recipe;
  const skin = plain(recipe.skin ?? '#EDB48E', 0.5, { soft: 0.35 });
  const head = group();
  const elder = recipe.age === 'elder';
  const grown = elder || recipe.age === 'adult' || recipe.age === 'teen';
  const wide = face === 'scream' || face === 'howl';
  const drop = wide ? 0.13 : face === 'sing' ? 0.06 : 0;
  const full = recipe.full ?? 0;
  const long = grown ? 0.07 : 0;
  const skull = ellipsoid([0, 1.05, -0.06], [0.9, 0.97, 0.9]);
  const jaw = ellipsoid([0, 0.6 - drop - long, 0.14], [(grown ? 0.7 : 0.66) + full * 0.16, 0.54 + drop * 0.4 + long * 0.6, 0.64]);
  const cheeks = join(sphere([0.4 + full * 0.1, 0.62 - full * 0.06, 0.42], 0.33 + full * 0.06), sphere([-0.4 - full * 0.1, 0.62 - full * 0.06, 0.42], 0.33 + full * 0.06));
  const nose = ellipsoid([0, 0.8, 0.9], grown ? [0.13, 0.12, 0.17] : [0.105, 0.085, 0.12]);
  const chin = ellipsoid([0, 0.2, 0.16], [0.62 * full, 0.3 * full, 0.5 * full]);
  let skinSdf: Sdf = melt(0.1, full ? melt(0.36, skull, jaw, cheeks, chin) : melt(0.36, skull, jaw, cheeks), nose);
  const bare = skinSdf;
  const mouth: Record<Face, Sdf | null> = {
    scream: ellipsoid([0, 0.36, 0.86], [0.3, 0.31, 0.45]),
    howl: ellipsoid([0, 0.38, 0.86], [0.34, 0.27, 0.45]),
    grin: common(0.05, ellipsoid([0, 0.55, 0.9], [0.36, 0.27, 0.42]), below(0.54)),
    wonder: ellipsoid([0, 0.46, 0.9], [0.12, 0.13, 0.3]),
    sing: ellipsoid([0, 0.42, 0.88], [0.23, 0.2, 0.42]),
    calm: null,
    smile: null,
  };
  const hole = mouth[face];
  if (hole) skinSdf = carve(0.05, skinSdf, hole);
  const ear = (s: number): Sdf =>
    carve(0.06, ellipsoid([s * 0.93, 0.83, -0.06], [0.13, 0.22, 0.15]), ellipsoid([s * 1.03, 0.85, 0.03], [0.06, 0.12, 0.08]));
  skinSdf = melt(0.05, skinSdf, ear(1), ear(-1));
  // Nobody sees the top of a head under a hat.
  if (outfit.hat) skinSdf = carve(0.05, skinSdf, turnedSdf(above(0.12), [0, 1.28, -0.08], [outfit.hat.tilt ?? 0, 0, 0]));
  const room = { from: [-1.25, -0.35, -1.2] as P3, to: [1.25, 2.3, 1.45] as P3 };
  head.add(piece(mesh(skinSdf, room, 0.032), skin));

  if (hole) {
    const inside = common(0.01, inflate(hole, 0.025), (x, y, z) => bare(x, y, z) + 0.09);
    head.add(piece(mesh(inside, room, 0.03), plain('#5A1220', 0.5)));
    // Only the back of the mouth shows: the dark shape is hollow in front.
    if (face !== 'wonder') {
      const upper = face === 'grin' ? 0.54 : face === 'sing' ? 0.605 : face === 'howl' ? 0.63 : 0.645;
      const teeth = common(0.02, common(0.02, inflate(hole, 0.012), above(upper - (recipe.teeth ? 0.125 : 0.105))), (x, y, z) => Math.max(bare(x, y, z) + 0.05, -bare(x, y, z) - 0.2));
      head.add(piece(mesh(teeth, room, 0.018), plain('#FFFDF5', 0.25)));
      if (recipe.teeth) for (const s of [-1, 1]) head.add(piece(block(0.118, 0.165, 0.09, 0.03, 4), plain('#FFFDF5', 0.22), [s * 0.0575, 0.478, touch(bare, s * 0.0575, 0.5) - 0.042], [0.04, s * 0.08, 0]));
      const base = face === 'grin' ? 0.33 : face === 'sing' ? 0.27 : face === 'howl' ? 0.17 : 0.13;
      const tongue = common(0.03, inflate(hole, -0.01), ellipsoid([0, base, 0.62], [0.24, 0.13, 0.26]));
      head.add(piece(mesh(tongue, room, 0.022), plain('#E8616B', 0.35)));
    }
  } else {
    const line: P3[] = [];
    const smile = (t: number): [number, number] => [t * 0.335, 0.445 + t * t * 0.13];
    for (let i = -5; i <= 5; i++) {
      const t = i / 5;
      const [x, y] = face === 'smile' ? recipe.lips ? smile(t) : [t * 0.29, 0.455 + t * t * 0.1 + t * 0.012] : [t * 0.23, 0.44 + t * t * 0.075];
      line.push([x, y, touch(bare, x, y) + 0.004]);
    }
    head.add(piece(hose(line, recipe.lips ? 0.0105 : face === 'smile' ? 0.026 : 0.021, 40, 8), plain(recipe.lips ? '#7C2F33' : face === 'smile' ? '#B9574E' : '#8E3B33', 0.6)));
    if (recipe.lips) {
      // Two lips that meet on that line and end at its corners. The lower one is fuller.
      const along = (up: number, thick: readonly number[]): Sdf => roll(thick.map((r, i): P3 => {
        const t = (i / (thick.length - 1)) * 2 - 1;
        const [x, on] = smile(t);
        const y = on + up * (1 - t * t);
        return [x, y, touch(bare, x, y) - r * 0.35];
      }), [...thick], 0.012);
      const both = join(along(0.022, [0.008, 0.016, 0.023, 0.026, 0.024, 0.026, 0.023, 0.016, 0.008]), along(-0.028, [0.008, 0.018, 0.027, 0.033, 0.035, 0.033, 0.027, 0.018, 0.008]));
      head.add(piece(mesh(both, { from: [-0.42, 0.32, 0.4], to: [0.42, 0.66, 1.1] }, 0.0085), plain(recipe.lips, 0.4)));
    }
  }

  if (recipe.lips && face === 'grin') {
    // The upper lip follows the line of the smile, and the lower one its curve.
    const edge = (t: number, y: number): P3 => { const x = t * 0.36; return [x, y, touch(bare, x, y + (y > 0.5 ? 0.05 : -0.04)) - 0.012]; };
    const lip = plain(recipe.lips, 0.4);
    head.add(piece(hose(Array.from({ length: 9 }, (_, i) => edge(i / 4 - 1, 0.553 + 0.014 * Math.cos((i / 4 - 1) * Math.PI * 2))), 0.024, 36, 8), lip));
    head.add(piece(hose(Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1 + i / 10); return edge(Math.cos(a) * 0.98, 0.545 + Math.sin(a) * 0.262); }), 0.026, 40, 8), lip));
  }

  // Eyes and brows rest on the face, wherever it is.
  const wideEyes = face === 'scream' || face === 'wonder';
  for (const s of [-1, 1]) {
    const [ex, ey] = [s * 0.34, 0.93];
    const ez = touch(bare, ex, ey);
    const normal = slope(bare, ex, ey, ez);
    const eye = group([ex, ey, ez]);
    eye.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), normal);
    const closed = face === 'howl';
    if (closed) {
      const arc: P3[] = [];
      for (let i = -4; i <= 4; i++) {
        const t = i / 4;
        const [x, y] = [ex + t * 0.15, ey + 0.05 - t * t * 0.1 + s * t * -0.02];
        arc.push([x, y, touch(bare, x, y) + 0.012]);
      }
      head.add(piece(hose(arc, 0.032, 30, 8), plain('#2A1712', 0.4)));
    } else {
      const r = wideEyes ? 1.12 : 1;
      eye.add(piece(mesh(ellipsoid([0, 0, 0], [0.098 * r, 0.138 * r, 0.045]), { from: [-0.2, -0.2, -0.1], to: [0.2, 0.2, 0.1] }, 0.012), plain('#1D100D', 0.08, { coat: 1 })));
      eye.add(piece(mesh(sphere([0, 0, 0], 0.036 * r), { from: [-0.08, -0.08, -0.08], to: [0.08, 0.08, 0.08] }, 0.01), plain('#FFFFFF', 0.4, { glow: 0.35 }), [0.032, 0.056, 0.033]));
      eye.add(piece(mesh(sphere([0, 0, 0], 0.016 * r), { from: [-0.08, -0.08, -0.08], to: [0.08, 0.08, 0.08] }, 0.008), plain('#FFFFFF', 0.4, { glow: 0.2 }), [-0.034, -0.05, 0.037]));
      head.add(eye);
      if (recipe.lips) for (const [i, a] of [0.5, 0.95, 1.4].entries()) {
        const [c, n] = [s * Math.cos(a), Math.sin(a)];
        const on = (k: number): P3 => { const [x, y] = [ex + c * 0.098 * k, ey + n * 0.138 * k]; return [x, y, touch(bare, x, y) + 0.02 + (k - 1) * 0.06]; };
        head.add(piece(hose([on(0.96), on(1.18), on(1.42 - i * 0.05)], 0.0125, 8, 6), plain('#1D100D', 0.4)));
      }
    }
    const lift = { scream: 0.1, wonder: 0.09, howl: 0.0, grin: 0.05, calm: 0.02, smile: 0.03, sing: 0.06 }[face];
    const slant = { scream: -0.05, wonder: 0.02, howl: -0.075, grin: 0.02, calm: 0.03, smile: 0.0, sing: -0.01 }[face];
    const brow: P3[] = [];
    for (let i = -4; i <= 4; i++) {
      const t = i / 4;
      const x = ex + t * 0.17;
      const y = ey + 0.25 + lift - t * t * 0.045 - s * t * slant;
      brow.push([x, y, touch(bare, x, y) + 0.012]);
    }
    const browColor = hair.brows ?? (hair.cut === 'grey' ? '#D9D4CC' : hair.color);
    head.add(piece(hose(brow, elder ? 0.045 : recipe.beard ? 0.043 : 0.034, 30, 8), plain(browColor, 0.7)));
    // Painted cheeks, like on a wooden toy.
    const [cx, cy] = [s * 0.53, 0.64];
    const patch = common(0.01, common(0.01, inflate(bare, 0.006), (x, y, z) => Math.hypot(x - cx, (y - cy) * 1.25) - 0.125), (_x, _y, z) => 0.2 - z);
    head.add(piece(mesh(patch, { from: [cx - 0.25, cy - 0.25, 0.1], to: [cx + 0.25, cy + 0.25, 1.2] }, 0.018), plain(elder ? '#E39A7C' : '#F09A80', 0.55, { soft: 0.35 })));
  }

  if (recipe.moustache) {
    const half = (s: number) => {
      const p = [[0.02, 0.63], [0.16, 0.62], [0.3, 0.55], [0.4, 0.45]].map(([x, y]): P3 => [s * x, y, touch(bare, s * x, y) + 0.035]);
      return roll(p, [0.075, 0.095, 0.075, 0.03], 0.06);
    };
    head.add(piece(mesh(melt(0.04, half(1), half(-1)), room, 0.022), plain(recipe.moustache, 0.8)));
  }

  if (recipe.beard) {
    // A trimmed beard is the jaw itself, a little bigger, up to a line that goes from the ear to the moustache.
    const { color: tone, thick, goatee } = recipe.beard;
    const lip = face === 'grin' ? 0.53 : 0.47;
    const jawLine: Sdf = (x, y, z) => {
      const a = Math.abs(x);
      const side = Math.max(0, Math.min(1, (0.72 - z) / 0.6));
      const line = lip + 0.135 - a * a * 0.42 + side * 0.36;
      return Math.max(y - line, -0.02 - z - (0.7 - y) * 0.1, goatee ? a - 0.27 + Math.max(0, 0.34 - y) * 0.3 : -1);
    };
    const mouthRoom = ellipsoid([0, lip - 0.03, 0.9], face === 'grin' ? [0.4, 0.2, 0.5] : [0.33, 0.095, 0.5]);
    const coat = (by: number) => dented(inflate(bare, by), (x, y, z) => 0.003 * Math.sin(x * 46 + y * 21) * Math.sin(y * 39 - z * 17));
    const hairs = common(0.02, coat(thick), carve(0.03, jawLine, mouthRoom));
    head.add(piece(mesh(common(0.004, hairs, (x, y, z) => -bare(x, y, z) - 0.03), room, 0.022), plain(tone, 0.85, { soft: 0.25 })));
  }

  if (recipe.glasses) {
    // Rectangular frames, with soft corners. No lenses: at this size they would only hide the eyes.
    const { color: tint, shape, fleck } = typeof recipe.glasses === 'string' ? { color: recipe.glasses, shape: 'square', fleck: undefined } : recipe.glasses;
    const frame = plain(tint, 0.18, { coat: 1 });
    const large = shape === 'large';
    const [soft, bar] = [shape === 'round' ? 2.1 : large ? 2.7 : 5, shape === 'slim' ? 0.017 : large ? 0.034 : 0.027];
    /** Tortoiseshell: pale marks of any shape on the dark frame. */
    const shell = (g: ReturnType<typeof hose>) => {
      if (!fleck) return g;
      const [deep, pale] = [tint, fleck].map((c) => new Color().setStyle(c, ''));
      return painted(g, (x, y, z, _i, out) => out.copy(deep).lerp(pale, Math.max(0, Math.min(1, (Math.sin(x * 19 + 1.3 * Math.sin(y * 23)) * Math.sin(y * 21 + z * 9 + 0.7) - 0.18) * 3.2))));
    };
    const front = Math.max(touch(bare, 0.34, 0.93), touch(bare, 0, 0.86) - 0.14) + 0.075;
    const [cx, cy, hw, hh] = shape === 'round' ? [0.35, 0.9, 0.225, 0.215] : shape === 'slim' ? [0.36, 0.89, 0.255, 0.155] : large ? [0.395, 0.885, 0.318, 0.258] : [0.36, 0.9, 0.275, 0.2];
    const depth = (x: number) => front - 0.42 * Math.max(0, Math.abs(x) - 0.12) ** 1.8;
    for (const s of [-1, 1]) {
      const rim: P3[] = [];
      // One step more than the whole turn, so that the ends meet inside each other.
      for (let i = 0; i <= 49; i++) {
        const a = (i / 48) * Math.PI * 2;
        const [c, n] = [Math.cos(a), Math.sin(a)];
        const k = (Math.abs(c) ** soft + Math.abs(n) ** soft) ** (-1 / soft);
        const x = s * (cx + c * k * hw * (large ? 1 - 0.05 * Math.min(1, Math.max(0, -n) * 2) : n < 0 ? 0.95 : 1));
        // The large ones go up a little at the temples.
        rim.push([x, cy + n * k * hh + (large ? 0.05 * c * Math.max(0, n) : 0), depth(x)]);
      }
      head.add(piece(shell(hose(rim, bar, 72, 8)), frame));
      const out = s * (cx + hw);
      head.add(piece(shell(hose([[out, cy + 0.13, depth(out)], [out + s * 0.1, cy + 0.13, depth(out) - 0.1], [s * 0.93, cy + 0.1, 0.3], [s * 0.99, cy + 0.06, -0.08]], bar * 0.9, 30, 8)), frame));
    }
    const inner = cx - hw;
    head.add(piece(shell(hose([[-inner, cy + 0.07, depth(inner)], [0, cy + 0.11, depth(0) + 0.01], [inner, cy + 0.07, depth(inner)]], bar, 16, 8)), frame));
  }

  if (recipe.earrings) for (const s of [-1, 1]) head.add(typeof recipe.earrings === 'string'
    ? piece(mesh(sphere([0, 0, 0], 0.055), { from: [-0.1, -0.1, -0.1], to: [0.1, 0.1, 0.1] }, 0.014), plain(recipe.earrings, 0.15, { coat: 1 }), [s * 0.97, 0.6, 0.0])
    : piece(hoop(0.075, 0.021, 28), plain(recipe.earrings.hoop, 0.18, { coat: 1 }), [s * 1.0, 0.55, 0.0], [0, Math.PI / 2 - s * 0.5, 0]));
  head.add(...makeHair(hair, outfit.hat));
  if (outfit.hat && outfit.hat.shape !== 'none') head.add(makeHat(outfit.hat));
  return head;
}

function makeHair({ cut, color, light }: Recipe['hair'], hat: Outfit['hat']) {
  const look = plain(color, cut === 'swept' ? 0.5 : cut === 'cropped' ? 0.8 : cut === 'slick' ? 0.34 : 0.42, { soft: 0.2 });
  const locks: Sdf[] = [];
  const s = cut === 'right' ? -1 : 1;
  let shell: Sdf;
  if (cut === 'grey') {
    shell = carve(0.05, ellipsoid([0, 1.0, -0.12], [0.985, 0.99, 0.95]), ellipsoid([0, 0.72, 0.95], [0.98, 1.2, 1.0]), below(0.42), ellipsoid([0, 0.2, -0.7], [0.7, 0.32, 0.5]));
  } else if (cut === 'swept') {
    // Hair of today: short on the sides, with volume on top, combed up and back from the forehead.
    shell = carve(0.06, ellipsoid([0, 1.09, -0.1], [0.985, 1.0, 1.0]), ellipsoid([0, 0.7, 0.98], [0.86, 0.86, 0.92]), below(0.5));
    const mass = melt(0.2,
      moved(ellipsoid([0, 0, 0], [0.74, 0.3, 0.62]), new Object3DMatrix([0.03, 1.78, 0.2], [0.12, 0, -0.1]).matrix),
      moved(ellipsoid([0, 0, 0], [0.5, 0.24, 0.3]), new Object3DMatrix([0.12, 1.88, 0.52], [-0.35, 0, -0.16]).matrix),
      ellipsoid([0.02, 1.66, -0.35], [0.82, 0.38, 0.6]));
    // The comb leaves its lines, which start at the forehead and fall to one side.
    const combed = (x: number, y: number, z: number) => {
      const flow = x * 0.92 + z * 0.55 + y * 0.12 + 0.05 * Math.sin(z * 5);
      return 0.03 * Math.abs(Math.sin(flow * 7.5)) ** 0.7 * Math.max(0, Math.min(1, (y - 1.35) * 3));
    };
    locks.push(dented(mass, (x, y, z) => -combed(x, y, z)));
    for (const e of [-1, 1]) locks.push(roll([[e * 0.8, 1.5, 0.4], [e * 0.89, 1.16, 0.34], [e * 0.885, 0.78, 0.27]], [0.075, 0.055, 0.03], 0.09));
  } else if (cut === 'combed') {
    // Thin hair of an older man, combed back and close to the head.
    const lines = (x: number, y: number, z: number) => 0.016 * Math.abs(Math.sin((x * 0.95 + z * 0.12) * 11)) ** 0.7 * Math.max(0, Math.min(1, (y - 1.1) * 3));
    shell = dented(carve(0.06, ellipsoid([0, 1.09, -0.12], [0.965, 0.99, 0.98]), ellipsoid([0, 0.7, 0.98], [0.85, 0.98, 0.86]), below(0.5)), (x, y, z) => -lines(x, y, z));
    for (const e of [-1, 1]) locks.push(roll([[e * 0.8, 1.4, 0.12], [e * 0.88, 1.1, 0.18], [e * 0.89, 0.8, 0.22]], [0.08, 0.07, 0.04], 0.12));
  } else if (cut === 'tied') {
    // Pulled back from a parting on one side, over the ears, to a bun.
    const lines = (x: number, y: number, z: number) => 0.017 * Math.abs(Math.sin((Math.hypot(x + 0.22, (y - 1.0) * 0.9) - z * 0.12) * 13)) ** 0.7 * Math.max(0, Math.min(1, (y - 0.7) * 3));
    const all = melt(0.07,
      carve(0.05, ellipsoid([0, 1.09, -0.1], [0.985, 1.015, 1.0]), ellipsoid([0.03, 0.66, 0.98], [0.87, 1.0, 0.86]), below(0.55)),
      roll([[-0.24, 1.93, 0.42], [0.24, 1.86, 0.6], [0.7, 1.5, 0.54], [0.9, 1.08, 0.16]], [0.08, 0.125, 0.115, 0.05], 0.1),
      roll([[-0.26, 1.93, 0.42], [-0.58, 1.72, 0.52], [-0.83, 1.38, 0.36], [-0.91, 1.05, 0.08]], [0.07, 0.1, 0.09, 0.05], 0.1),
      ellipsoid([0, 1.06, -1.2], [0.36, 0.36, 0.29]));
    return [piece(mesh(dented(all, (x, y, z) => -lines(x, y, z)), { from: [-1.3, 0, -1.65], to: [1.3, 2.4, 1.35] }, 0.03), look)];
  } else if (cut === 'slick') {
    // Combed straight back, with some height over the forehead, and long enough to touch the collar.
    const lines = (x: number, y: number, z: number) => 0.024 * Math.abs(Math.sin((x * 0.98 + z * 0.1 + 0.05 * Math.sin(z * 4)) * 10)) ** 0.7 * Math.max(0, Math.min(1, (y - 0.9) * 3));
    const mass = melt(0.16, carve(0.06, ellipsoid([0, 1.1, -0.13], [0.995, 1.04, 1.03]), ellipsoid([0, 0.74, 0.98], [0.83, 1.08, 0.86]), below(0.4)), moved(ellipsoid([0, 0, 0], [0.62, 0.2, 0.42]), new Object3DMatrix([0.02, 1.88, 0.24], [0.24, 0, -0.05]).matrix));
    shell = dented(mass, (x, y, z) => -lines(x, y, z));
    for (const e of [-1, 1]) locks.push(roll([[e * 0.8, 1.45, 0.24], [e * 0.89, 1.1, 0.24], [e * 0.89, 0.72, 0.25]], [0.09, 0.075, 0.035], 0.12));
  } else if (cut === 'cropped') {
    // Very short, and going back at the temples.
    const grain = (x: number, y: number, z: number) => 0.007 * Math.sin(x * 31 + y * 9) * Math.sin(z * 27 - y * 12);
    shell = dented(carve(0.05, ellipsoid([0, 1.075, -0.1], [0.945, 0.985, 0.955]), ellipsoid([0, 0.72, 0.98], [0.86, 0.96, 0.84]), ellipsoid([0.42, 1.62, 0.78], [0.22, 0.3, 0.36]), ellipsoid([-0.42, 1.62, 0.78], [0.22, 0.3, 0.36]), below(0.52)), grain);
    for (const e of [-1, 1]) locks.push(roll([[e * 0.82, 1.3, 0.1], [e * 0.885, 1.05, 0.17], [e * 0.89, 0.74, 0.2]], [0.06, 0.055, 0.035], 0.12));
  } else if (cut === 'long') {
    // Long and straight, parted in the middle, over the shoulders and down the back.
    const strands = (x: number, y: number, z: number) => 0.024 * Math.abs(Math.sin(Math.atan2(x, z + 0.1) * 15 + Math.sin(y * 2.4) * 0.5)) ** 0.8;
    shell = carve(0.05, ellipsoid([0, 1.09, -0.1], [1.01, 1.02, 1.02]), ellipsoid([0, 0.55, 1.0], [0.8, 1.0, 0.88]), ellipsoid([0, 1.36, 1.0], [0.3, 0.52, 0.5]), below(0.3));
    for (const e of [-1, 1]) {
      locks.push(roll([[e * 0.08, 2.0, 0.24], [e * 0.44, 1.8, 0.6], [e * 0.79, 1.36, 0.6], [e * 0.91, 0.86, 0.5]], [0.08, 0.11, 0.12, 0.11], 0.12));
      locks.push(roll([[e * 0.86, 1.4, 0.4], [e * 0.99, 0.8, 0.42], [e * 0.94, 0.1, 0.42], [e * 0.74, -0.75, 0.62]], [0.18, 0.17, 0.17, 0.06], 0.14));
      locks.push(roll([[e * 0.9, 1.4, 0.0], [e * 1.03, 0.7, 0.05], [e * 0.98, 0.0, 0.0], [e * 0.82, -0.8, -0.1]], [0.2, 0.2, 0.2, 0.08], 0.14));
    }
    for (let i = 0; i < 7; i++) { const a = Math.PI + ((i - 3) / 3) * 1.3; const [dx, dz] = [Math.sin(a), Math.cos(a)]; locks.push(roll([[dx * 0.84, 1.35, dz * 0.84 - 0.1], [dx * 0.97, 0.7, dz * 0.95 - 0.1], [dx * 0.9, -0.1, dz * 0.92 - 0.1], [dx * 0.74, -0.95, dz * 0.82 - 0.08]], [0.22, 0.22, 0.2, 0.08], 0.14)); }
    const all = melt(0.09, shell, ...locks);
    return [piece(mesh(dented(all, (x, y, z) => -strands(x, y, z)), { from: [-1.35, -1.25, -1.4], to: [1.35, 2.4, 1.35] }, 0.032), look)];
  } else if (cut === 'layered') {
    // Short and in layers, parted on one side: a fringe that crosses the forehead, the ears almost covered, and tips that turn out at the neck.
    const flow = (x: number, y: number, z: number) => Math.atan2(x - 0.2, z + 0.2) + 0.1 * Math.sin(y * 2.6 + x * 1.4);
    const strands = (x: number, y: number, z: number) => 0.016 * Math.abs(Math.sin(flow(x, y, z) * 15)) ** 0.8;
    shell = carve(0.06, ellipsoid([0, 1.1, -0.14], [0.995, 1.01, 1.01]), ellipsoid([0.09, 0.6, 0.98], [0.86, 1.0, 0.84]), below(0.42));
    locks.push(
      // The fringe, from the parting to the other temple.
      roll([[0.42, 1.94, 0.34], [0.12, 1.88, 0.68], [-0.28, 1.63, 0.86], [-0.64, 1.31, 0.72], [-0.92, 1.0, 0.36]], [0.1, 0.16, 0.17, 0.15, 0.05], 0.14),
      roll([[0.4, 1.98, 0.24], [-0.14, 1.97, 0.5], [-0.62, 1.69, 0.6], [-0.91, 1.24, 0.38], [-1.02, 0.86, 0.2]], [0.12, 0.18, 0.19, 0.15, 0.045], 0.14),
      roll([[0.36, 2.02, 0.06], [-0.38, 1.99, 0.2], [-0.85, 1.6, 0.2], [-1.0, 1.1, 0.08], [-1.05, 0.76, 0.08]], [0.12, 0.19, 0.2, 0.16, 0.045], 0.14),
      roll([[0.44, 1.94, 0.32], [0.72, 1.76, 0.5], [0.9, 1.4, 0.42], [0.96, 1.06, 0.28], [1.03, 0.86, 0.18]], [0.1, 0.13, 0.12, 0.11, 0.04], 0.14),
      roll([[0.42, 1.99, 0.08], [0.78, 1.8, 0.24], [0.97, 1.4, 0.2], [1.01, 1.04, 0.1], [1.05, 0.76, 0.08]], [0.12, 0.17, 0.17, 0.15, 0.045], 0.14));
    for (const e of [-1, 1]) locks.push(roll([[e * 0.9, 1.3, -0.26], [e * 0.99, 0.84, -0.32], [e * 0.92, 0.46, -0.32], [e * 1.0, 0.22, -0.22]], [0.21, 0.21, 0.16, 0.05], 0.14));
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + ((i - 3) / 3) * 1.12;
      const [dx, dz] = [Math.sin(a), Math.cos(a)];
      locks.push(roll([[dx * 0.86, 1.42, dz * 0.86 - 0.12], [dx * 1.0, 0.92, dz * 0.98 - 0.12], [dx * 0.9, 0.44, dz * 0.84 - 0.1], [dx * 0.98, 0.14 + (i % 2) * 0.05, dz * 0.94 - 0.1]], [0.24, 0.24, 0.18, 0.05], 0.16));
    }
    const all = mesh(dented(melt(0.13, shell, ...locks), (x, y, z) => -strands(x, y, z)), { from: [-1.35, -0.05, -1.45], to: [1.35, 2.45, 1.35] }, 0.028);
    // Many thin lighter strands, more of them in front.
    const [deep, pale] = [color, light ?? color].map((c) => new Color().setStyle(c, ''));
    return [piece(painted(all, (x, y, z, _i, out) => {
      const t = flow(x, y, z);
      const some = 0.5 + 0.3 * Math.sin(t * 15 + 0.6) + 0.22 * Math.sin(t * 34 + y * 1.7) + 0.16 * Math.sin(t * 7 + 2);
      return out.copy(deep).lerp(pale, Math.max(0, Math.min(1, some * (0.62 + 0.3 * Math.max(0, z)) - 0.14 * Math.min(1, Math.max(0, (y - 1.75) * 3.2)))));
    }), look)];
  } else if (cut === 'mop') {
    // A bowl of straight hair: over the brows, over the ears, and down to the collar.
    const strands = (x: number, y: number, z: number) => 0.022 * Math.abs(Math.sin(Math.atan2(x, z + 0.1) * 13 + Math.sin(y * 3) * 0.4)) ** 0.8 * Math.max(0, Math.min(1, (2.0 - y) * 1.6));
    shell = dented(carve(0.05, ellipsoid([0, 1.1, -0.1], [1.07, 1.05, 1.06]), ellipsoid([0, 0.5, 1.02], [0.84, 0.72, 0.84]), below(0.26)), (x, y, z) => -strands(x, y, z));
    for (let i = 0; i < 9; i++) {
      const t = (i / 8) * 2 - 1;
      const x = t * 0.78;
      const z = Math.sqrt(Math.max(0, 1 - (x / 1.05) ** 2));
      locks.push(roll([[x * 0.35, 2.0, 0.1], [x * 0.85, 1.78, 0.66 * z + 0.12], [x * 1.02, 1.44, 0.9 * z + 0.08], [x * 1.06 + 0.03, 1.13 - Math.abs(t) * 0.12 + Math.sin(i * 2.3) * 0.015, 0.93 * z + 0.08]], [0.12, 0.16, 0.15, 0.1], 0.1));
    }
    for (const e of [-1, 1]) {
      locks.push(roll([[e * 0.82, 1.6, 0.36], [e * 0.96, 1.16, 0.4], [e * 0.95, 0.66, 0.36]], [0.17, 0.14, 0.09], 0.12));
      locks.push(roll([[e * 0.86, 1.5, 0.04], [e * 1.0, 1.1, 0.12], [e * 0.98, 0.54, 0.1]], [0.19, 0.16, 0.1], 0.12));
    }
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + ((i - 3) / 3) * 1.25;
      const [dx, dz] = [Math.sin(a), Math.cos(a)];
      locks.push(roll([[dx * 0.84, 1.35, dz * 0.84 - 0.1], [dx * 0.98, 0.8, dz * 0.93 - 0.08], [dx * 0.86, 0.2, dz * 0.82 - 0.06]], [0.22, 0.2, 0.1], 0.14));
    }
  } else {
    shell = carve(0.06, ellipsoid([0, 1.1, -0.1], [1.03, 1.02, 1.02]), ellipsoid([0, 0.62, 0.98], [0.9, 0.78, 0.86]), below(cut === 'short' ? 0.55 : 0.36));
    const n = cut === 'short' ? 6 : 8;
    for (let i = 0; i < n; i++) {
      const t = (i / (n - 1)) * 2 - 1;
      const wave = Math.sin(i * 2.4) * 0.05;
      if (cut === 'short') {
        // Hair of today: parted on one side and combed over, with some volume in front.
        const z = 0.74 - i * 0.27;
        const lift = 0.1 * (1 - i / n);
        locks.push(roll([
          [-0.56, 1.66 + lift, z * 0.94], [-0.16, 1.97 + lift + wave * 0.5, z + 0.13 + lift], [0.42, 1.95 + lift, z + 0.1 + lift], [0.86, 1.62 + wave, z * 0.86 + 0.04], [0.97, 1.4, z * 0.78],
        ], [0.1, 0.185, 0.2, 0.13, 0.03], 0.08));
      } else {
        const x = t * 0.74;
        const z = Math.sqrt(Math.max(0, 1 - (x / 1.02) ** 2));
        const tip = 1.13 + Math.abs(t) * -0.1 + wave + (t * s > 0.3 ? -0.05 : 0.02);
        locks.push(roll([
          [x * 0.45 - s * 0.12, 1.98, 0.12],
          [x * 0.85 - s * 0.05, 1.74, 0.62 * z + 0.12],
          [x + s * 0.02, 1.42, 0.86 * z + 0.08],
          [x + s * 0.12, tip, 0.86 * z + 0.1],
        ], [0.13, 0.17, 0.135, 0.022], 0.07));
      }
    }
    // In front of the ears, and the back of the head.
    for (const e of [-1, 1]) {
      const low = cut === 'short' ? 0.92 : 0.66;
      locks.push(roll([[e * 0.8, 1.6, 0.34], [e * 0.89, 1.2, 0.4], [e * 0.84, low, 0.42]], [0.17, 0.12, 0.02], 0.09));
      locks.push(roll([[e * 0.84, 1.5, 0.02], [e * 0.95, 1.2, 0.1], [e * 0.93, low + 0.22, 0.2]], [0.18, 0.12, 0.025], 0.09));
    }
    for (let i = 0; i < 6; i++) {
      const a = Math.PI + ((i - 2.5) / 2.5) * 1.15;
      const [dx, dz] = [Math.sin(a), Math.cos(a)];
      locks.push(roll([[dx * 0.8, 1.35, dz * 0.8 - 0.1], [dx * 0.95, 0.8, dz * 0.9 - 0.08], [dx * 0.78, cut === 'short' ? 0.5 : 0.22, dz * 0.74 - 0.06]], [0.22, 0.2, 0.04], 0.09));
    }
  }
  let hairSdf = locks.length ? melt(cut === 'swept' || cut === 'mop' ? 0.09 : 0.045, shell, ...locks) : shell;
  if (hat) hairSdf = carve(0.03, hairSdf, turnedSdf(above(0.05), [0, 1.28, -0.08], [hat.tilt ?? 0, 0, 0]), turnedSdf(above(0.0), [0, 1.28, -0.08], [(hat.tilt ?? 0) + 0.32, 0, 0]));
  return [piece(mesh(hairSdf, { from: [-1.3, 0, -1.35], to: [1.3, 2.4, 1.35] }, 0.03), look)];
}

export function makeHat({ shape, look, tilt = 0 }: NonNullable<Outfit['hat']>): Group {
  const hat = group([0, 1.28, -0.08]);
  hat.rotation.set(tilt, 0, 0);
  const room = { from: [-1.5, -0.6, -1.5] as P3, to: [1.5, 1.6, 1.9] as P3 };
  if (shape === 'cap') {
    // Newsboy: a soft crown in eight slices, that falls over the band.
    const crown = dented(common(0.12, ellipsoid([0, 0.3, -0.04], [1.17, 0.62, 1.2]), above(0.12)), (x, y, z) => 0.022 * Math.abs(Math.sin(Math.atan2(x, z) * 4)) ** 0.4 * -1 + 0.012 * Math.sin(x * 9 + z * 5) * Math.sin(z * 7));
    const band = common(0.02, common(0.02, ellipsoid([0, 0.1, 0], [1.09, 1.2, 1.09]), above(-0.02)), below(0.24));
    hat.add(piece(mesh(melt(0.05, crown, band), room, 0.034), look));
    hat.add(piece(mesh(brim(1.02, 0.42), room, 0.03), look, [0, 0, 0], [0.3, 0, 0]));
    hat.add(piece(mesh(ellipsoid([0, 0.92, -0.04], [0.1, 0.06, 0.1]), room, 0.025), look));
  } else if (shape === 'army') {
    const crown = common(0.09, common(0.1, dented(ellipsoid([0, 0, 0], [1.1, 2.2, 1.12]), (x, y, z) => 0.016 * Math.sin(x * 8 + y * 11) * Math.sin(z * 7 - y * 5)), above(-0.02)), turnedSdf(below(0.62), [0, 0, 0], [-0.1, 0, 0]));
    hat.add(piece(mesh(crown, room, 0.034), look));
    hat.add(piece(mesh(common(0.03, common(0.03, ellipsoid([0, 0, 0], [1.135, 2.2, 1.155]), above(-0.03)), below(0.17)), room, 0.032), look));
    hat.add(piece(mesh(brim(1.0, 0.44), room, 0.03), look, [0, 0, 0], [0.3, 0, 0]));
  } else if (shape === 'flat') {
    const crown = melt(0.2, common(0.12, ellipsoid([0, 0.12, 0.08], [1.12, 0.52, 1.22]), above(-0.1)), ellipsoid([0, 0.26, 0.55], [0.8, 0.24, 0.6]));
    hat.add(piece(mesh(dented(crown, (x, _y, z) => 0.008 * Math.sin(x * 14) * Math.sin(z * 13)), room, 0.034), look));
    hat.add(piece(mesh(brim(0.98, 0.3), room, 0.03), look, [0, 0.02, 0], [0.06, 0, 0]));
  } else {
    const cone = roll([[0, 0.12, 0], [0.04, 0.6, -0.12], [0.3, 1.0, -0.3], [0.72, 0.98, -0.3]], [1.0, 0.68, 0.34, 0.12], 0.12);
    hat.add(piece(mesh(common(0.05, cone, above(0.02)), room, 0.036), look));
    hat.add(piece(mesh(dented(ring([0, 0.06, 0], 0.98, 0.17), (x, y, z) => 0.03 * Math.sin(x * 13) * Math.sin(y * 15 + 1) * Math.sin(z * 14)), room, 0.034), plain('#FBF6EA', 0.95, { soft: 0.5 })));
    hat.add(piece(mesh(dented(sphere([0.78, 0.94, -0.3], 0.2), (x, y, z) => 0.03 * Math.sin(x * 19) * Math.sin(y * 18) * Math.sin(z * 19)), room, 0.03), plain('#FBF6EA', 0.95, { soft: 0.5 })));
  }
  return hat;
}

function brim(r: number, out: number): Sdf {
  const plate = carve(0.02, ellipsoid([0, 0, r * 0.52], [r * 0.93, 0.7, r * 0.5 + out]), ellipsoid([0, 0, 0], [r * 0.99, 2, r * 0.99]));
  return (x, y, z) => {
    const h = y - 0.03 + 0.3 * Math.max(0, z - 0.75) ** 1.5 * 0.7 + 0.2 * x * x * 0.55;
    return Math.max(plate(x, y * 0.2, z), Math.abs(h) - 0.035);
  };
}

function makeHand(r: number, side: number, grip: Grip, look: Look): Group {
  // A left hand that hangs with its palm to the front has the thumb away from the body.
  const s = -side;
  const fingers: Sdf[] = [];
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.4;
    const len = [0.85, 1, 0.95, 0.75][s > 0 ? i : 3 - i];
    if (grip === 'fist') fingers.push(roll([[x, -0.95, 0.0], [x, -1.42 * len ** 0.3, 0.32], [x, -1.15, 0.78], [x, -0.72, 0.68]], [0.24, 0.23, 0.22, 0.2], 0.05));
    else if (grip === 'relaxed') fingers.push(roll([[x, -0.95, 0], [x * 1.05, -1.5 * len ** 0.5, 0.16], [x * 1.05, -1.85 * len, 0.5]], [0.23, 0.21, 0.17], 0.05));
    else fingers.push(roll([[x, -0.95, 0], [x * 1.35, -1.6 * len, 0.03], [x * 1.6, -2.15 * len, 0.1]], [0.23, 0.2, 0.17], 0.05));
  }
  const thumb = grip === 'fist'
    ? roll([[-s * 0.55, -0.45, 0.15], [-s * 0.78, -0.95, 0.5], [-s * 0.35, -1.18, 0.98]], [0.27, 0.25, 0.2], 0.06)
    : roll([[-s * 0.5, -0.4, 0.1], [-s * 1.0, -0.8, 0.3], [-s * 1.3, -1.25, 0.4]], [0.27, 0.24, 0.18], 0.06);
  const palm = melt(0.25, ellipsoid([0, -0.65, 0], [0.8, 0.62, 0.4]), stick([0, 0.15, 0], [0, -0.4, 0], 0.46, 0.5));
  const hand = group();
  hand.add(piece(mesh(melt(0.09, palm, melt(0.03, ...fingers), thumb), { from: [-1.8, -2.8, -0.8], to: [1.8, 0.8, 1.5] }, 0.07), look, [0, 0, 0], [0, 0, 0], r));
  return hand;
}

function makeShoe(r: number, color: string, sole: string, { boots, stripes }: Pick<Outfit, 'boots' | 'stripes'> = {}): Group {
  const shoe = group();
  const room = { from: [-1.3, -1.4, -1.6] as P3, to: [1.3, 1.2, 2.9] as P3 };
  const foot = (x: number, _y: number, z: number, grow: number) => {
    // Footprint: narrow at the heel, round at the toes.
    const w = 0.66 + 0.2 * Math.min(1, Math.max(0, (z + 0.6) / 2)) + grow;
    const qz = Math.max(Math.abs(z - 0.62) - (1.62 + grow - w), 0);
    return Math.hypot(x, qz) - w;
  };
  const upper: Sdf = common(0.18, (x, y, z) => foot(x, y, z, -0.03), (x, y, z) => {
    const top = 0.55 - 0.95 * Math.min(1, Math.max(0, (z - 0.25) / 1.4)) ** 0.8;
    return Math.max(y - top, -1.1 - y);
  });
  const canvas = carve(0.05, melt(0.2, upper, stick([0, 0.1, -0.15], [0, 0.6, -0.2], 0.62, 0.6)), stick([0, 0.55, -0.2], [0, 1.4, -0.2], 0.48));
  shoe.add(piece(mesh(common(0.02, canvas, (_x, _y, z) => z - 1.55), room, 0.06), plain(color, 0.8)));
  shoe.add(piece(mesh(common(0.04, inflate(upper, 0.03), (_x, _y, z) => 1.48 - z), room, 0.055), plain(sole, 0.45)));
  shoe.add(piece(mesh(common(0.08, (x, y, z) => foot(x, y, z, 0.07), (_x, y) => Math.abs(y + 1.02) - 0.2), room, 0.055), plain(sole, 0.45)));
  if (stripes) {
    // Three bands that lean, on both sides.
    const bands: Sdf = (x, y, z) => Math.max(0.3 - Math.abs(x), Math.min(...[0.02, 0.34, 0.66].map((at) => Math.abs(z - at - (y + 0.5) * 0.45) - 0.075)));
    shoe.add(piece(mesh(common(0.01, inflate(upper, 0.026), bands), room, 0.05), plain(stripes, 0.6)));
  }
  if (!boots) for (let i = 0; i < 3; i++) {
    const z = 0.5 + i * 0.32;
    const y = 0.55 - 0.95 * Math.max(0, (z - 0.25) / 1.4) ** 0.8 + 0.03;
    shoe.add(piece(rod(0.055, 0.86 - i * 0.06, 8), plain('#FFFFFF', 0.7), [0, y, z], [0.35, 0, Math.PI / 2]));
  }
  shoe.scale.setScalar(r);
  return shoe;
}

const folds = (k: number, f: number): Sdf => (x, y, z) => k * Math.sin(y * f + Math.sin(x * f * 0.6) * 1.2 + z * f * 0.5) * (0.6 + 0.4 * Math.sin(z * f * 0.7 + x * f));

/** Distance to the edge of a flat shape, seen from the front. */
function patch(points: readonly (readonly [number, number])[]): (x: number, y: number) => number {
  return (x, y) => {
    let [least, odd] = [Infinity, false];
    points.forEach(([ax, ay], i) => {
      const [bx, by] = points[(i + 1) % points.length];
      const [dx, dy] = [bx - ax, by - ay];
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      least = Math.min(least, Math.hypot(x - ax - dx * t, y - ay - dy * t));
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
    });
    return odd ? -least : least;
  };
}

/** The small mark on the chest: somebody on a horse, with a mallet up. One unit wide. */
function rider(look: Look): Group {
  const flat = (points: [number, number][], from: number, to = from): Sdf => roll(points.map(([x, y]): P3 => [x, y, 0]), points.map((_, i) => from + ((to - from) * i) / (points.length - 1)), 0.015);
  const shape = melt(0.025,
    flat([[-0.2, -0.04], [0.16, -0.01]], 0.105, 0.1),
    flat([[0.17, 0.0], [0.3, 0.17], [0.42, 0.11]], 0.075, 0.035),
    flat([[0.16, -0.06], [0.36, -0.16], [0.3, -0.31]], 0.05, 0.02), flat([[0.1, -0.08], [0.18, -0.27], [0.06, -0.38]], 0.05, 0.02),
    flat([[-0.24, -0.06], [-0.32, -0.25], [-0.25, -0.41]], 0.06, 0.02), flat([[-0.2, -0.08], [-0.2, -0.28], [-0.36, -0.4]], 0.055, 0.02),
    flat([[-0.28, 0.0], [-0.44, -0.06], [-0.48, -0.2]], 0.035, 0.015),
    flat([[-0.04, 0.08], [0.04, 0.27]], 0.075, 0.06), flat([[0.08, 0.39], [0.09, 0.4]], 0.06), flat([[0.0, 0.05], [0.09, -0.11]], 0.04, 0.03),
    flat([[0.02, 0.27], [-0.1, 0.34], [-0.2, 0.52]], 0.03, 0.018), flat([[-0.26, 0.54], [-0.14, 0.58]], 0.028));
  return group([0, 0, 0], piece(mesh(common(0.02, shape, (_x, _y, z) => Math.abs(z) - 0.05), { from: [-0.6, -0.55, -0.1], to: [0.6, 0.7, 0.1] }, 0.026), look));
}

/** Spirals of colour, from the knots of a T-shirt that was tied before the dye. */
function dyed(g: ReturnType<typeof mesh>, colors: readonly string[]): ReturnType<typeof mesh> {
  const list = colors.map((c) => new Color().setStyle(c, ''));
  return painted(g, (x, y, z, _i, out) => {
    const [dx, dy] = [x + (z < 0 ? -0.05 : 0.04), y - 0.24];
    const t = (((Math.atan2(dy, dx) / Math.PI) * 2 + Math.hypot(dx, dy) * 17) / 4) * list.length;
    const i = Math.floor(t);
    const at = (k: number) => list[((k % list.length) + list.length) % list.length];
    const soft = Math.min(1, Math.max(0, (t - i - 0.3) / 0.5));
    return out.copy(at(i)).lerp(at(i + 1), soft);
  }) as ReturnType<typeof mesh>;
}

/** Big leaves, one over the other, each with its veins. `radius` unrolls what is around a body or an arm. */
function leafy(g: ReturnType<typeof mesh>, colors: readonly string[], radius: number, seed: number): ReturnType<typeof mesh> {
  const roll = dice(seed);
  const [ground, ...list] = colors.map((c) => new Color().setStyle(c, ''));
  const half = Math.PI * radius;
  const leaves = Array.from({ length: Math.ceil(half * 70) }, (_, i) => ({ u: (roll() * 2 - 1) * half, v: roll() * 0.95 - 0.42, turn: roll() * Math.PI * 2, long: 0.25 + roll() * 0.1, tone: list[i % list.length] }));
  return painted(fine(g, 0.0055), (x, y, z, _i, out) => {
    const [u, v] = [Math.atan2(x, z) * radius, y];
    out.copy(ground);
    for (const it of leaves) {
      const du = ((((u - it.u + half) % (2 * half)) + 2 * half) % (2 * half)) - half;
      const [a, c] = [(du * Math.cos(it.turn) + (v - it.v) * Math.sin(it.turn)) / it.long, Math.abs((v - it.v) * Math.cos(it.turn) - du * Math.sin(it.turn)) / it.long];
      if (Math.abs(a) > 0.5 || c > 0.3 * Math.cos(a * Math.PI) ** 0.7) continue;
      const vein = (((a * 1.1 + c * 1.5) * 4.2) % 1 + 1) % 1;
      out.copy(c < 0.025 || vein < 0.24 ? ground : it.tone);
    }
    return out;
  }) as ReturnType<typeof mesh>;
}

/** A person with the shape of the shirt, without its folds, over which straps can go. */
export interface Figure extends Person { shirt: Sdf }

export function makePerson(recipe: Recipe): Figure {
  const b = { ...BUILDS[recipe.age], ...recipe.build };
  const { outfit } = recipe;
  const skin = plain(recipe.skin ?? '#EDB48E', 0.5, { soft: 0.35 });
  const T = b.torso;
  const root = group();
  root.userData.live = true;
  root.userData.data = b;
  const hips = group([0, b.leg, 0]);
  const spine = group([0, 0.02, 0]);
  root.add(hips);
  hips.add(spine);

  const pelvis = melt(0.06, ellipsoid([0, 0.0, 0], [b.hipW * 1.75, T * 0.23, b.depth * 1.02]), ellipsoid([b.hipW, -0.045, 0], [b.limb * 1.7, 0.08, b.limb * 1.75]), ellipsoid([-b.hipW, -0.045, 0], [b.limb * 1.7, 0.08, b.limb * 1.75]));
  const area = { from: [-0.42, -0.25, -0.36] as P3, to: [0.42, 0.75, 0.42] as P3 };
  hips.add(piece(mesh(pelvis, area, 0.012), outfit.bottom));

  const { quarterZip: zip, toggles, suit } = outfit;
  const under = suit?.shirt ?? outfit.under;
  const stands = !!(zip || toggles);
  /** Where the zip stops, and how fast the two sides part above it. */
  const [notch, part] = [T * (suit?.notch ?? (zip ? 0.7 : 0.77)), suit || zip ? 0.3 : 0.42];
  const trunk = melt(0.09,
    ellipsoid([0, T * 0.12, b.belly * 0.5], [b.shoulder * 0.82, T * 0.3, b.depth + b.belly]),
    ellipsoid([0, T * 0.6, 0], [b.shoulder * 0.9, T * 0.36, b.depth * 1.02]),
    stick([-b.shoulder * 0.72, T * 0.82, 0], [b.shoulder * 0.72, T * 0.82, 0], b.limb * 1.12));
  const body = suit ? melt(0.05, trunk, ellipsoid([0, -0.02, b.belly * 0.4], [b.shoulder * 0.84, T * 0.4, b.depth * 1.06 + b.belly * 0.8]))
    : outfit.loose ? melt(0.07, trunk, stick([0, T * 0.34, b.belly * 0.5], [0, -0.02, b.belly * 0.45], b.depth * 1.0, b.depth * 1.03), ellipsoid([0, T * 0.1, b.belly * 0.4], [b.shoulder * 0.98, T * 0.5, b.depth * 1.04 + b.belly * 0.6])) : trunk;
  const hem = suit ? -0.115 : outfit.loose ? -0.1 : -0.045;
  // Ribs go up the jumper, as in a cable knit, and the hem holds it a little tighter.
  const ribs: Sdf = (x, y, z) => 0.0042 * Math.abs(Math.cos(Math.atan2(x, z) * 13)) - (y < hem + 0.055 ? 0.006 : 0);
  const shirt = dented(inflate(body, zip ? 0.02 : 0.014), zip ? ribs : folds(0.0032, 34));
  const open: Sdf = (x, y, z) => (z < 0 ? 1 : Math.abs(x) - (outfit.cardigan ? 0.045 : 0.03) - (T * 0.95 - y) * (outfit.cardigan ? 0.06 : outfit.sleeves === 'long' ? 0.2 : 0.12));
  const chest: Sdf = (x, y, z) => (z < 0 ? 1 : Math.abs(x) - 0.004 - (y - notch) * part);
  let top = common(0.018, shirt, above(hem));
  if (under) {
    top = carve(stands || suit ? 0.006 : 0.012, top, stands || suit ? chest : open);
    spine.add(piece(mesh(common(0.01, inflate(body, 0.002), above(suit ? 0 : hem - 0.01)), area, 0.012), under));
  }
  // A round neck has its band knitted in; the other ones are cut wide, for the collar that goes there.
  const round = !outfit.collar && !suit && !outfit.hood && !stands;
  if (outfit.low) {
    // The shoulders show, and the cloth starts below them.
    top = carve(0.012, top, ellipsoid([0, T * 1.03, b.depth * 0.3], [b.shoulder * 0.74, T * 0.23, b.depth * 1.45]));
    spine.add(piece(mesh(common(0.01, inflate(body, 0.004), above(T * 0.62)), area, 0.012), skin));
  }
  const cut = mesh(round && !outfit.low
    ? melt(0.012, carve(0.008, top, common(0.01, stick([0, T * 0.86, 0.008], [0, T * 1.3, 0.012], b.head * 0.375), above(T * 0.95))), ring([0, T * 0.955, 0.006], b.head * 0.375, 0.0165))
    : carve(0.02, top, stick([0, T * 0.86, 0.02], [0, T * 1.3, 0.03], b.head * 0.36)), area, round ? 0.008 : 0.0095);
  spine.add(piece(outfit.dye ? dyed(cut, outfit.dye) : outfit.leaves ? leafy(cut, outfit.leaves, b.shoulder * 0.8, 5) : cut, outfit.top));
  spine.add(piece(mesh(stick([0, T * 0.6, 0], [0, T + b.neck + 0.04, 0.005], b.head * 0.37, b.head * 0.33), area, 0.014), skin));
  if (stands) {
    // The collar stands around the neck, wider at the top, and opens with the notch.
    const [R, high] = [b.head * (zip ? 0.41 : 0.43), zip ? 0.036 : 0.05];
    const collar: Sdf = (x, y, z) => Math.max(Math.abs(Math.hypot(x, z * 1.04) - R - y * (zip ? 0.12 : 0.55)) - 0.009, Math.abs(y) - high, z > 0 ? 0.034 + (y + high) * (zip ? 0.42 : 0.9) - Math.abs(x) : -1);
    spine.add(piece(mesh((x, y, z) => collar(x, y, z) - 0.005, { from: [-0.22, -0.1, -0.22], to: [0.22, 0.12, 0.22] }, 0.0075), outfit.top, [0, T * 0.95 + high * 0.4, 0.004], [0.1, 0, 0]));
  }
  if (zip) {
    const line = (from: number, to: number, x: (y: number) => number): P3[] => Array.from({ length: 7 }, (_, i) => { const y = from + ((to - from) * i) / 6; return [x(y), y, touch(shirt, x(y), y, 0.5) + 0.0015]; });
    spine.add(piece(hose(line(T * 0.5, notch, () => 0), 0.0052, 18, 7), zip.teeth));
    for (const s of [-1, 1]) spine.add(piece(hose(line(notch, T * 0.86, (y) => s * (0.004 + (y - notch) * part)), 0.0045, 14, 7), zip.teeth));
    spine.add(piece(block(0.012, 0.03, 0.006, 0.003, 2), zip.teeth, [0, notch - 0.016, touch(shirt, 0, notch - 0.016, 0.5) + 0.008], [0.12, 0, 0]));
    const at = [b.shoulder * 0.4, T * 0.63] as const;
    const mark = rider(zip.mark);
    mark.scale.setScalar(0.058);
    mark.position.set(...at, touch(shirt, ...at, 0.5) + 0.002);
    mark.rotation.y = Math.atan2(touch(shirt, at[0] - 0.02, at[1], 0.5) - touch(shirt, at[0] + 0.02, at[1], 0.5), 0.04);
    spine.add(mark);
  }
  if (toggles) {
    for (let i = 0; i < 3; i++) {
      const y = T * (0.72 - i * 0.17);
      const z = touch(shirt, 0, y, 0.5);
      const tab = group([-0.012, y, z + 0.004]);
      tab.add(piece(block(0.082, 0.021, 0.009, 0.004, 3), toggles), piece(rod(0.0075, 0.012, 10), plain('#C9A15A', 0.35), [0.027, 0, 0.001], [Math.PI / 2, 0, 0]), piece(rod(0.0075, 0.012, 10), plain('#C9A15A', 0.35), [-0.027, 0, 0.001], [Math.PI / 2, 0, 0]));
      spine.add(tab);
    }
  }
  if (outfit.cardigan && outfit.under) {
    // The long points of the shirt collar lie on the cardigan.
    for (const s of [-1, 1]) {
      const point = new Shape();
      point.moveTo(0, 0.012); point.lineTo(s * 0.062, 0.03); point.lineTo(s * 0.088, -0.012); point.lineTo(s * 0.05, -0.088); point.closePath();
      const y = T * 0.88;
      spine.add(piece(slab(point, 0.009, 0.004, 3), outfit.under, [s * 0.012, y, touch(shirt, s * 0.05, y - 0.03, 0.5) + 0.007], [-0.32, s * 0.24, 0]));
    }
  }
  if (outfit.collar || suit) {
    const look = suit ? suit.shirt : outfit.cardigan && outfit.under ? outfit.under : outfit.top;
    for (const s of [-1, 1]) {
      const wing = common(0.008, ring([0, 0, 0], b.head * 0.4, 0.03, 0.95), (x, y, z) => Math.max(-x * s - 0.0 + (z > 0 ? 0.012 : -0.5), Math.abs(y + 0.3 * Math.max(0, z)) - 0.03));
      spine.add(piece(mesh(wing, { from: [-0.2, -0.12, -0.2], to: [0.2, 0.1, 0.2] }, 0.009), look, [0, T * 0.925, 0.012], [0.16, 0, 0]));
    }
    if (!suit && (!outfit.under || outfit.cardigan))
      for (let i = 0; i < (outfit.polo ? 2 : 4); i++) {
        const y = T * (outfit.polo ? 0.8 - i * 0.12 : 0.74 - i * 0.2);
        const z = touch(outfit.cardigan ? inflate(body, 0.002) : shirt, 0, y, 0.5);
        spine.add(piece(rod(0.0095, 0.007, 12), plain(outfit.cardigan ? '#8F949C' : '#F6F0E2', 0.3), [0, y, z + 0.002], [Math.PI / 2, 0, 0]));
      }
  }
  if (outfit.hood) {
    const hood = melt(0.05, ring([0, T * 0.93, -0.01], b.head * 0.46, 0.04, 1.05), ellipsoid([0, T * 0.86, -b.depth * 1.15], [0.12, 0.085, 0.06]));
    spine.add(piece(mesh(hood, area, 0.012), outfit.top));
    const z = touch(shirt, 0, T * 0.2, 0.5);
    spine.add(piece(mesh(common(0.012, inflate(shirt, 0.012), box([0, T * 0.17, z], [0.1, 0.062, 0.09], 0.03)), area, 0.009), outfit.top));
    for (const s of [-1, 1]) {
      const pts: P3[] = [0.86, 0.76, 0.64, 0.52].map((k, i) => [s * (0.038 + i * 0.004), T * k, touch(shirt, s * 0.04, T * k, 0.5) + (i ? 0.006 : 0.02)]);
      spine.add(piece(hose(pts, 0.006, 20, 8), plain('#FFFFFF', 0.7)));
    }
  }
  // Braces and straps are bands cut from the shirt itself, a little bigger.
  const band = (where: Sdf, out: number, look: Look, fine = 0.0075) =>
    spine.add(piece(mesh(common(0.006, common(0.004, inflate(shirt, out), where), (x, y, z) => -shirt(x, y, z) - 0.006), area, fine), look));
  /** Something flat on the front of the clothes. */
  const front = (points: readonly (readonly [number, number])[], side = 0): Sdf => { const inside = patch(points); return (x, y, z) => Math.max(inside(side ? x * side : x, y), -z); };
  if (suit) {
    const gap = (y: number) => 0.004 + (y - notch) * part;
    for (const s of [-1, 1]) {
      if (suit.lapels) band(front([[0.002, notch], [gap(T * 0.9) - 0.004, T * 0.92], [gap(T * 0.9) + 0.05, T * 0.93], [gap(T * 0.76) + 0.052, T * 0.79], [gap(T * 0.74) + 0.062, T * 0.82], [gap(T * 0.6) + 0.05, T * 0.68]], s), 0.0125, outfit.top, 0.0065);
      if (suit.collar) band(front([[gap(T * 0.7) - 0.004, T * 0.68], [gap(T * 0.98) - 0.012, T * 0.99], [gap(T * 0.98) + 0.055, T * 0.99], [gap(T * 0.84) + 0.05, T * 0.82]], s), 0.009, suit.collar, 0.0065);
    }
    if (suit.collar) spine.add(piece(mesh(common(0.008, ring([0, 0, 0], b.head * 0.45, 0.034, 0.95), (x, y, z) => Math.max(z - 0.05, Math.abs(y + 0.3 * Math.max(0, z)) - 0.034)), { from: [-0.2, -0.12, -0.2], to: [0.2, 0.1, 0.2] }, 0.009), suit.collar, [0, T * 0.93, 0.004], [0.16, 0, 0]));
    if (suit.tie) {
      // The tie lies on the shirt, inside the jacket.
      const w = suit.wide ?? 0.012;
      const on = inflate(body, 0.002);
      const blade = mesh(common(0.005, common(0.004, inflate(on, 0.0085), (x, y, z) => Math.max(Math.abs(x) - w - (T * 0.9 - y) * w * 1.3, notch - 0.03 - y, y - T * 0.89, -z)), (x, y, z) => -on(x, y, z) - 0.006), area, 0.006);
      const { stripes } = suit;
      spine.add(piece(stripes ? painted(blade, (x, y, _z, _i, out) => out.setStyle(stripes[((Math.floor((y + x * 1.2) / 0.016) % stripes.length) + stripes.length) % stripes.length], '')) : blade, suit.tie));
      const knot = T * 0.89;
      spine.add(piece(mesh(ellipsoid([0, 0, 0], [w * 1.35, 0.021, 0.015]), { from: [-0.05, -0.04, -0.03], to: [0.05, 0.04, 0.03] }, 0.006), stripes ? plain(stripes[0], 0.6) : suit.tie, [0, knot, touch(on, 0, knot, 0.5) + 0.006]));
    }
    const dark = plain('#1C1C20', 0.35);
    for (let i = 0; i < suit.buttons; i++) { const y = notch - 0.014 - i * T * 0.17; spine.add(piece(rod(0.0105, 0.008, 12), dark, [-0.004, y, touch(shirt, -0.004, y, 0.5) + 0.003], [Math.PI / 2, 0, 0])); }
    const seam: P3[] = Array.from({ length: 9 }, (_, i) => { const y = hem + 0.012 + ((notch - hem - 0.012) * i) / 8; return [0.012, y, touch(shirt, 0.012, y, 0.5) + 0.0006]; });
    spine.add(piece(hose(seam, 0.0022, 24, 5), plain('#4A4C52', 0.8)));
    if (suit.square) band(front([[b.shoulder * 0.34, T * 0.6], [b.shoulder * 0.56, T * 0.615], [b.shoulder * 0.54, T * 0.665], [b.shoulder * 0.46, T * 0.69], [b.shoulder * 0.42, T * 0.655], [b.shoulder * 0.36, T * 0.67]]), 0.011, suit.square, 0.006);
  }
  if (outfit.polo) { const [mx, my] = [b.shoulder * 0.46, T * 0.68]; band(front([[mx - 0.017, my], [mx - 0.006, my + 0.011], [mx + 0.008, my + 0.007], [mx + 0.019, my + 0.012], [mx + 0.014, my - 0.006], [mx + 0.002, my - 0.012]]), 0.005, outfit.polo, 0.005); }
  if (outfit.braces)
    for (const s of [-1, 1]) band((x, y) => Math.max(Math.abs(x - s * b.shoulder * (0.42 + y * 0.12)) - 0.016, -0.03 - y), 0.01, outfit.braces);
  if (outfit.stripe) {
    const on = inflate(body, outfit.under ? 0.0055 : 0.0185);
    spine.add(piece(mesh(common(0.004, common(0.003, on, (x, y) => Math.max(Math.abs(y - T * 0.58) - T * 0.075, Math.abs(x) - (outfit.under ? 0.075 : b.shoulder * 0.74))), (x, y, z) => -on(x, y, z) - 0.006), area, 0.007), outfit.stripe));
  }
  if (outfit.vest) {
    const [lip, arm] = [b.shoulder * 0.2, b.shoulder * 0.86];
    const cut: Sdf = (x, y, z) => Math.max(z > 0 ? lip + Math.max(0, T * 0.6 - y) * 0.1 + Math.max(0, y - T * 0.72) * 0.12 - Math.abs(x) : -1, Math.abs(x) - arm + Math.max(0, y - T * 0.42) * 0.12, -0.025 - y);
    spine.add(piece(mesh(common(0.008, common(0.006, dented(inflate(body, 0.026), folds(0.0028, 30)), cut), (x, y, z) => -body(x, y, z) - 0.004), area, 0.0085), outfit.vest));
  }
  if (outfit.strap) band((x, y, z) => Math.abs((x + (y - T * 0.5) * (z > 0 ? 0.92 : 0.8)) * 0.72) - 0.024, 0.016, outfit.strap);

  const neck = group([0, T + b.neck, 0.005]);
  spine.add(neck);
  const head = recipe.likeness ? childHead(recipe) : makeHead(recipe);
  head.scale.set(b.head * (recipe.wide ?? 1), b.head, b.head);
  head.position.set(0, -b.head * 0.14, 0.01);
  neck.add(head);

  const span = { from: [-0.16, -0.5, -0.16] as P3, to: [0.16, 0.14, 0.16] as P3 };
  const arms = [1, -1].map((s, i): Limb => {
    const [top_, mid, end] = [group([s * b.shoulder * 0.93, T * 0.8, 0]), group([0, -b.arm, 0]), group([0, -b.fore, 0])];
    const cover = outfit.sleeves === 'short' ? 0.62 : 1;
    const l = b.limb;
    const knit: Sdf | null = zip ? (x, _y, z) => 0.003 * Math.abs(Math.cos(Math.atan2(x, z) * 5)) - 0.002 : null;
    if (toggles && s === 1) top_.add(piece(mesh(ring([0, -b.arm * 0.62, 0], l * 1.13, 0.0095, 1), span, 0.007), toggles));
    top_.add(piece(mesh(stick([0, 0, 0], [0, -b.arm, 0], l * 0.86, l * 0.78), span, 0.0105), skin));
    if (outfit.sleeves !== 'none') {
    const sleeve = outfit.sleeves === 'short'
      ? carve(0.008, dented(stick([0, 0, 0], [0, -b.arm * 0.8, 0], l * 1.2, l * 1.36), folds(0.003, 40)), below(-b.arm * cover), stick([0, -b.arm * 0.5, 0], [0, -b.arm * 1.2, 0], l * 0.98, l * 1.06))
      : dented(stick([0, 0, 0], [0, -b.arm, 0], l * 1.18, l * 1.06), knit ?? folds(0.0045, 46));
    const cloth = mesh(sleeve, span, 0.0085);
    top_.add(piece(outfit.leaves ? leafy(cloth, outfit.leaves, 0.075, 11 + i) : cloth, outfit.top));
    }
    mid.add(piece(mesh(stick([0, 0, 0], [0, -b.fore, 0], l * 0.8, l * 0.62), span, 0.0105), skin));
    if (outfit.sleeves === 'rolled') {
      const cuff = dented(common(0.014, stick([0, 0.01, 0], [0, -b.fore * 0.6, 0], l * 1.1, l * 1.16), (_x, y) => Math.max(y - 0.02, -b.fore * 0.3 - y)), folds(0.0035, 60));
      mid.add(piece(mesh(melt(0.006, cuff, ring([0, -b.fore * 0.27, 0], l * 1.02, l * 0.26)), span, 0.0085), outfit.top));
    } else if (outfit.sleeves === 'long') {
      mid.add(piece(mesh(dented(stick([0, 0, 0], [0, -b.fore * 0.86, 0], l * 1.06, l * 0.92), knit ?? folds(0.0042, 50)), span, 0.0085), outfit.top));
      mid.add(piece(mesh(ring([0, -b.fore * 0.95, 0], l * 0.66, l * 0.3), span, 0.0085), suit ? suit.shirt : outfit.top));
    }
    end.add(makeHand(b.hand, s, recipe.hands?.[i] ?? 'relaxed', skin));
    top_.add(mid);
    mid.add(end);
    spine.add(top_);
    return { top: top_, mid, end, lengths: [b.arm, b.fore] };
  }) as [Limb, Limb];

  const shinL = b.leg - b.thigh - b.foot * 1.22;
  const legs = [1, -1].map((s): Limb => {
    const [top_, mid, end] = [group([s * b.hipW, -0.03, 0]), group([0, -b.thigh + 0.03, 0]), group([0, -shinL, 0])];
    const l = b.limb * 1.42;
    const reach = { from: [-0.17, -0.55, -0.17] as P3, to: [0.17, 0.17, 0.17] as P3 };
    // The iron leaves one line at the front of each leg.
    const crease: Sdf | null = outfit.tailored ? (x, y, z) => -0.0075 * (z > 0 ? Math.exp(-((x / 0.014) ** 2)) : 0) + 0.0012 * Math.sin(y * 30) : null;
    if (outfit.shorts) {
      // Shorts stop at the middle of the thigh, or at the knee, with a turned hem.
      const end_ = -b.thigh * (outfit.shorts === 'knee' ? 0.84 : 0.5);
      top_.add(piece(mesh(stick([0, -0.05, 0], [0, -b.thigh + 0.03, 0], l * 0.8, l * 0.68), reach, 0.0105), skin), piece(mesh(melt(0.004, common(0.008, dented(stick([0, 0, 0], [0, -b.thigh, 0], l * 1.08, l * 1.12), folds(0.003, 34)), above(end_)), ring([0, end_, 0], l * 0.98, l * 0.16)), reach, 0.0095), outfit.bottom));
      mid.add(piece(mesh(melt(0.03, stick([0, 0, 0], [0, -shinL, 0], l * 0.67, l * 0.44), ellipsoid([0, -shinL * 0.3, -l * 0.16], [l * 0.62, shinL * 0.26, l * 0.6])), reach, 0.0105), skin));
    } else {
    top_.add(piece(mesh(dented(stick([0, 0, 0], [0, -b.thigh + 0.03, 0], l * 1.08, l * 0.95), crease ?? folds(0.0045, 34)), reach, 0.0105), outfit.bottom));
    const leg = common(0.012, dented(stick([0, 0, 0], [0, -shinL * 1.05, 0], l * 0.95, l * 0.98), crease ?? folds(0.006, 48)), above(-shinL * 0.97));
    mid.add(piece(mesh(melt(0.012, leg, ring([0, -shinL * 0.95, 0], l * 0.86, l * 0.2)), reach, 0.0095), outfit.bottom));
    }
    end.add(piece(rod(l * 0.62, 0.08, 20), plain(outfit.boots ? outfit.shoes : '#F4F1E8', 0.9), [0, 0.0, 0]));
    end.add(makeShoe(b.foot, outfit.shoes, outfit.sole ?? '#F7F5EE', outfit));
    top_.add(mid);
    mid.add(end);
    hips.add(top_);
    return { top: top_, mid, end, lengths: [b.thigh - 0.03, shinL] };
  }) as [Limb, Limb];
  const names = ['Left', 'Right'];
  Object.assign(root, { name: 'person' });
  for (const [joint, name] of [[hips, 'hips'], [spine, 'spine'], [neck, 'neck'], ...arms.flatMap((l, i) => [[l.top, `arm${names[i]}`], [l.mid, `fore${names[i]}`], [l.end, `hand${names[i]}`]]), ...legs.flatMap((l, i) => [[l.top, `thigh${names[i]}`], [l.mid, `shin${names[i]}`], [l.end, `foot${names[i]}`]])] as [Group, string][]) {
    joint.name = name;
    joint.userData.joint = true;
  }
  return { root, hips, spine, neck, arms, legs, build: b, shirt: inflate(body, outfit.vest ? 0.029 : zip ? 0.021 : 0.016) };
}

export { plain, roll, block, strike };
export type { Person };

/**
 * Closes a hand around a bar, such as the neck of a guitar. `at`, `axis` and `palm` are in the space of
 * the whole figure, and `palm` is the direction to which the palm looks.
 */
export function hold(person: Person, i: 0 | 1, { at, axis, palm, bend: toward, flat = false }: { at: Vector3; axis: Vector3; palm: P3; bend: P3; flat?: boolean }): void {
  const { root, arms, build } = person;
  root.updateMatrixWorld(true);
  const shoulder = root.worldToLocal(arms[i].top.getWorldPosition(new Vector3()));
  let x = axis.clone().normalize();
  const z = new Vector3(...palm);
  z.addScaledVector(x, -z.dot(x)).normalize();
  let y = new Vector3().crossVectors(z, x);
  if (y.dot(shoulder.clone().sub(at)) < 0) {
    x = x.negate();
    y = y.negate();
  }
  const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
  const wrist = at.clone().sub(new Vector3(0, flat ? -1.1 : -1.0, flat ? 0.25 : 0.42).multiplyScalar(build.hand).applyQuaternion(q));
  bend(root, arms[i], { to: wrist.toArray() as P3, bend: toward });
  const parent = inRoot(root, arms[i].mid);
  arms[i].end.quaternion.copy(parent.invert().multiply(q));
}

/** A place on an instrument that hangs from the figure: where it is, and where its neck and face point. */
export function spot(instrument: Object3D, x: number, y: number, z: number): { at: Vector3; axis: Vector3; face: P3 } {
  instrument.updateMatrix();
  const m = instrument.matrix;
  return {
    at: new Vector3(x, y, z).applyMatrix4(m),
    axis: new Vector3(0, 1, 0).transformDirection(m),
    face: new Vector3(0, 0, 1).transformDirection(m).toArray() as P3,
  };
}
