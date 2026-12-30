/** What a surface is made of. The studio writes it, and the page turns it into a material. */
export interface Look {
  kind: 'plain' | 'wood' | 'plaid' | 'cloth' | 'metal' | 'tolex' | 'grille' | 'lamp' | 'photo' | 'sky' | 'rug' | 'cloud' | 'beam';
  /** Main colour, then the ones that the pattern needs. */
  color: string;
  color2?: string;
  color3?: string;
  rough?: number;
  metal?: number;
  /** Varnish on top, from 0 to 1. */
  coat?: number;
  /** Light that it gives off, on top of its colour. */
  glow?: number;
  /** Size of the pattern. */
  scale?: number;
  /** Axis along which wood grain runs. */
  axis?: 'x' | 'y' | 'z';
  /** Lit by the key light only as a soft wrap, for thin or fluffy things. */
  soft?: number;
  photo?: string;
  /** Height of the photo for each unit of its width. */
  ratio?: number;
  /** How it answers to the music. The phase tells neighbours apart. */
  react?: 'led' | 'kick' | 'tune' | 'hop' | 'faulty' | 'chase';
  phase?: number;
}

export const REACTIONS = ['none', 'led', 'kick', 'tune', 'hop', 'faulty', 'chase'] as const;
/** Up to 64 phases for each reaction, in one small number. */
export const reaction = ({ react, phase = 0 }: Look): number => (react ? REACTIONS.indexOf(react) + 8 * (Math.floor(phase * 64) & 63) : 0);

export const PALETTE = {
  gui: '#FF5A1F',
  rafa: '#2E9E4F',
  sky: '#6AC3FF',
  letters: '#4D6FD9',
  cable: '#FFD21A',
  graphite: '#20242B',
  white: '#F3F5F2',
  red: '#E32517',
  amber: '#DD8C32',
} as const;

/** One lamp of a scene. */
export interface Lamp {
  at: [number, number, number];
  color: string;
  power: number;
  radius: number;
}

export interface Key {
  /** Where the light comes from and where it points. */
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  power: number;
  /** Half the size of the area that gets shadows. */
  reach: number;
  soft: number;
  /** How much softer the shadows get with each metre between who throws them and where they fall. For a set whose shadows come from its origin. */
  spread?: number;
}

/** Where the camera stands when the figure is at the origin. */
export interface Shot {
  at: [number, number, number];
  look: [number, number, number];
  fov: number;
  /** Distance to what is sharp, how far the sharp area goes, and how big the blur is. */
  focus: [number, number, number];
}

export interface SceneInfo {
  name: string;
  key: Key;
  /** Direct light that reaches only the live figures, from behind, to cut them out. */
  rim?: { from: [number, number, number]; color: string; power: number };
  sky: { top: string; horizon: string; ground: string; power: number; /** Brightness for the eye, when it is not the one that lights the scene. */ seen?: number };
  fog?: { color: string; from: number; to: number; high?: string };
  shots: Record<string, Shot>;
  exposure: number;
  bloom: number;
  /** How much of each kind of sky: sunset, morning or stars. */
  mood?: { sunset?: number; morning?: number; stars?: number };
  /** Where the reflections are taken from. */
  mirror: [number, number, number];
}

const mixHex = (a: string, b: string, t: number): string => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
/** The light half way between two moments of the same place. */
export function mixInfo(a: SceneInfo, b: Partial<SceneInfo>, t: number): SceneInfo {
  const walk = (x: any, y: any): any => {
    if (y === undefined) return x;
    if (typeof x === 'number') return x + (y - x) * t;
    if (typeof x === 'string') return x[0] === '#' ? mixHex(x, y, t) : x;
    if (Array.isArray(x)) return x.map((v, i) => walk(v, y[i]));
    if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v, y[k])]));
    return x ?? y;
  };
  return t <= 0 ? a : walk(a, b);
}
