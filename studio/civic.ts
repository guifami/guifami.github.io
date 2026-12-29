import type { Group } from 'three';
import { BRANDS, type BrandId } from '../src/app/domain/brands.ts';
import type { Look } from '../src/world/look.ts';
import { plain } from './cast/people.ts';
import { lamp, metal, word } from './kit.ts';
import { logo } from './logos.ts';
import type { P3 } from './sculpt/sdf.ts';
import { ball, block, fine, group, piece, pill, rod } from './sculpt/shapes.ts';

/** White stone, dark blue and glass: the few materials of the places where he works and studies. */
export const STONE = plain('#EEF1F3', 0.55);
export const SHADE = plain('#CDD6DF', 0.6);
export const NAVY = plain('#1E2E4A', 0.35, { coat: 0.3 });
export const GLASS: Look = { ...plain('#5F8DBD', 0.12), coat: 1 };
export const DARK_GLASS: Look = { ...plain('#2F4E78', 0.12), coat: 1 };
const WARM = lamp('#FFE3B0', 1.5);

/** A tower of glass between thin white fins. A few windows are lit, and they breathe with the tune. */
export function glassTower(w: number, h: number, d: number, at: P3, rnd: () => number, { glass = GLASS, detail = true } = {}): Group {
  const it = group(at);
  it.add(piece(fine(block(w, h, d, 0.04, 1), 1.6), glass, [0, h / 2, 0]), piece(fine(block(w + 0.16, 0.2, d + 0.16, 0.03, 1), 1.2), STONE, [0, h + 0.1, 0]));
  const bays = Math.max(2, Math.round(w / 0.62));
  for (let i = 0; i <= bays; i++) it.add(piece(fine(block(0.07, h, 0.1, 0.01, 1), 1.6), STONE, [-w / 2 + (w * i) / bays, h / 2, d / 2 + 0.03]));
  const floors = Math.floor(h / 1.05);
  for (let f = 1; f < floors; f++) it.add(piece(fine(block(w, 0.05, 0.05, 0.01, 1), 1.2), SHADE, [0, (h * f) / floors, d / 2 + 0.03]));
  if (detail) for (let i = 0; i < bays * floors * 0.16; i++) {
    const [b, f] = [Math.floor(rnd() * bays), Math.floor(rnd() * floors)];
    it.add(piece(block(w / bays - 0.1, h / floors - 0.12, 0.02, 0.005, 1), lamp('#FFE3B0', 0.95, { react: 'tune', phase: rnd() }), [-w / 2 + (w * (b + 0.5)) / bays, (h * (f + 0.5)) / floors, d / 2 + 0.012]));
  }
  return it;
}

/** A calm front of white stone, with a band of glass on the ground floor, to carry a mark and a number. */
export function facade(from: number, to: number, y: number, h: number, z: number): Group {
  const [w, d] = [to - from, 1.8];
  const it = group([(from + to) / 2, y, z]);
  it.add(piece(fine(block(w, h, d, 0.05, 2), 0.6), STONE, [0, h / 2, -d / 2]));
  it.add(piece(fine(block(w + 0.24, 0.16, d + 0.24, 0.03, 1), 0.8), NAVY, [0, h + 0.08, -d / 2]));
  it.add(piece(fine(block(w - 0.4, 0.04, 0.03, 0.01, 1), 0.8), WARM, [0, h - 0.12, 0.012]));
  return it;
}

/** The mark of a company on a wall, as big as a door of a hangar. `at` is the middle of its base. */
export function sign(id: BrandId, h: number, at: P3): Group {
  const it = group(at);
  if (id === 'itau') {
    // A white core, and the orange tile cut around the letters.
    if (BRANDS.itau.shown) it.add(piece(fine(block(h * 0.9, h * 0.5, 0.08, 0.02, 1), 0.5), lamp('#FFFFFF', 0.75), [0, h * 0.42, 0.03]));
    const tile = logo('itau', h, { ...plain('#FF7A00', 0.3), coat: 0.5 }, { depth: 0.2, skip: 1 });
    tile.position.z = 0.1;
    it.add(tile);
  } else if (id === 'bradesco') {
    const mark = logo('bradesco', h, lamp('#FFFFFF', 0.95), { depth: 0.12 });
    const w = mark.userData.width as number;
    it.add(piece(fine(block(w + h * 1.3, h * 2.1, 0.22, 0.12, 4), 0.6), { ...plain('#CC092F', 0.3), coat: 0.5 }, [0, h / 2, 0]));
    mark.position.z = 0.16;
    it.add(mark);
  }
  return it;
}

/** A delivery in one number, taller than who made it. `at` is the middle of the base. */
export function figure(text: string, size: number, at: P3, look: Look, { plinth = NAVY, gap = 0.04, wdth = 88 }: { plinth?: Look | null; gap?: number; wdth?: number } = {}): Group {
  const it = group(at);
  const number = word(text, size, look, { wdth, depth: 0.26, gap });
  const w = number.userData.width as number;
  number.position.y = plinth ? 0.2 : 0;
  it.add(number);
  if (plinth) it.add(piece(fine(block(w + 0.5, 0.2, 0.7, 0.04, 2), 0.4), plinth, [0, 0.1, 0]), piece(fine(block(w + 0.3, 0.03, 0.02, 0.005, 1), 0.5), lamp('#FFE3B0', 2.4, { react: 'kick' }), [0, 0.1, 0.355]));
  return it;
}

/** Where each delivery stands: a round base of white stone, with a ring of light. */
export function plinth(r: number, h: number, at: P3, glow = '#FFE3B0', look: Look = STONE): Group {
  return group(at, piece(fine(pill(r, h, 0.12, 44), 0.3), look), piece(fine(rod(r + 0.012, 0.035, 44), 0.4), lamp(glow, 2.2, { react: 'kick' }), [0, h * 0.42, 0]));
}

/** A small tree in a white pot. */
export function tree(at: P3, k = 1): Group {
  const it = group(at);
  it.add(piece(pill(0.26, 0.34, 0.2, 24, 0.3), STONE), piece(rod(0.035, 0.6, 8), plain('#6B4A34', 0.7), [0, 0.6, 0]));
  for (const [x, y, z, r] of [[0, 1.12, 0, 0.36], [-0.16, 0.95, 0.06, 0.25], [0.18, 0.98, -0.02, 0.26], [0.03, 1.36, 0, 0.24]] as const) it.add(piece(ball(r, 16), plain('#5C8F6B', 0.85, { soft: 0.3 }), [x, y, z]));
  it.scale.setScalar(k);
  return it;
}
export { metal };
