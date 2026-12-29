import type { Look, SceneInfo } from './look.ts';

/** Families of surfaces. Each one is one material, and the colours travel in the points. */
export type Family = 'solid' | 'wood' | 'plaid' | 'tolex' | 'grille' | 'rug' | 'photo' | 'beam';

export interface Chunk {
  /** Whose it is, when it is a part of a figure. */
  rig?: string;
  family: Family;
  photo?: string;
  points: number;
  corners: number;
  /** Positions are whole numbers from -32767 to 32767: real = n / 32767 * k + o. */
  k: number;
  o: [number, number, number];
  shadow: boolean;
  /** Where each stream starts, in bytes. */
  at: Partial<Record<'position' | 'normal' | 'tint' | 'mat' | 'light' | 'own' | 'tint2' | 'tint3' | 'index', number>>;
}
export interface RigFile {
  name: string;
  /** Place of the first joint in the list of the whole set. */
  first: number;
  joints: { name: string; parent: number; matrix: number[] }[];
  data: Record<string, number>;
}
export interface SetFile {
  info: SceneInfo;
  stills: Chunk[];
  figures: Chunk[];
  rigs: RigFile[];
  probes: { from: number[]; to: number[]; count: number[]; at: number };
}

/** Colours of light are stored as roots, with one common multiplier: dark places keep their detail. */
export const LIGHT_RANGE = 8;

const zig = (v: number) => (v << 1) ^ (v >> 31);
const zag = (v: number) => (v >>> 1) ^ -(v & 1);

/** Writes each number as the difference from the one before, low bytes first and high bytes after: gzip loves it. */
export function pack16(data: Int16Array | Uint16Array, step: number): Uint8Array {
  const n = data.length;
  const out = new Uint8Array(n * 2);
  for (let i = 0; i < n; i++) {
    let d = data[i] - (i >= step ? data[i - step] : 0);
    d = (d << 16) >> 16;
    const z = zig(d) & 0xffff;
    const k = (i % step) * (n / step) + Math.floor(i / step);
    out[k] = z & 255;
    out[n + k] = z >> 8;
  }
  return out;
}
export function unpack16<T extends Int16Array | Uint16Array>(bytes: Uint8Array, out: T, step: number): T {
  const n = out.length;
  const rows = n / step;
  for (let c = 0; c < step; c++) {
    let last = 0;
    for (let r = 0; r < rows; r++) {
      const k = c * rows + r;
      last += zag(bytes[k] | (bytes[n + k] << 8));
      out[r * step + c] = last;
    }
  }
  return out;
}
export function pack8(data: Uint8Array, step: number): Uint8Array {
  const n = data.length;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[(i % step) * (n / step) + Math.floor(i / step)] = data[i] - (i >= step ? data[i - step] : 0);
  return out;
}
export function unpack8(bytes: Uint8Array, n: number, step: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(n);
  const rows = n / step;
  for (let c = 0; c < step; c++) {
    let last = 0;
    for (let r = 0; r < rows; r++) out[r * step + c] = last = (last + bytes[c * rows + r]) & 255;
  }
  return out;
}

export type { Look };
