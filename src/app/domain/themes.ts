import type { BrandId } from './brands.ts';
import type { PhaseId } from './journey.ts';

/**
 * The colours of the cards of each phase, taken from its scenery: the paper and its ink, the doors, the box of a number,
 * and the sign at the entrance.
 */
export interface Theme {
  paper: string; ink: string; soft: string;
  door: string; doorInk: string; doorOn: string;
  box: string; mark: string;
  board: string; boardInk: string; beam: string;
  /** The hole of the paper, where the board is too light to be seen through it. */
  hole?: string;
}
const BLUE: Theme = { paper: '#f4f8f9', ink: '#10293a', soft: '#4d5560', door: '#10293a', doorInk: '#f4f8f9', doorOn: '#17405a', box: '#dff3f1', mark: '#0b6b64', board: '#0b2536', boardInk: '#f4f8f9', beam: '#5fe0d2' };
export const THEMES: Readonly<Record<PhaseId, Theme>> = {
  titulo: BLUE,
  // The garden and the warm rooms of the house.
  violao: { paper: '#fbf3e0', ink: '#24382f', soft: '#56614f', door: '#1f5c48', doorInk: '#fbf3e0', doorOn: '#2a7159', box: '#dcebd3', mark: '#1f5c48', board: '#1f5c48', boardInk: '#fdf6e4', beam: '#ffc857' },
  // The night of the studios, and the gold of the lights.
  noar: { paper: '#fff4df', ink: '#1a1f4b', soft: '#55577a', door: '#1f2670', doorInk: '#fff4df', doorOn: '#303a94', box: '#ffe2ab', mark: '#8a4300', board: '#171c55', boardInk: '#fff4df', beam: '#ffb43d' },
  // The orange hills.
  conversor: { paper: '#fff0d9', ink: '#45190a', soft: '#77492f', door: '#a8340c', doorInk: '#fff6e8', doorOn: '#c04414', box: '#ffd9a8', mark: '#96300a', board: '#5c1c09', boardInk: '#fff0d9', beam: '#ffc04a' },
  // Cream walls, dark blue glass and the orange of the letters.
  cidade: { paper: '#fff6e9', ink: '#16294a', soft: '#53607a', door: '#16294a', doorInk: '#fff6e9', doorOn: '#24406f', box: '#ffe3c8', mark: '#b43c06', board: '#16294a', boardInk: '#fff6e9', beam: '#ff7f32' },
  habilidades: { paper: '#f3f5fd', ink: '#141f44', soft: '#50587a', door: '#141f44', doorInk: '#f3f5fd', doorOn: '#26366d', box: '#ffe1d3', mark: '#a93c10', board: '#111b40', boardInk: '#f3f5fd', beam: '#ff8f5e' },
  // The office: white, light wood and the red of the wall. The sign is the wood.
  pix: { paper: '#fffaf4', ink: '#2b2430', soft: '#625866', door: '#a30f33', doorInk: '#fffaf4', doorOn: '#c01a42', box: '#fde4e2', mark: '#a30f33', board: '#f2dfca', boardInk: '#3b1a22', beam: '#cc092f', hole: '#7d0c28' },
  // White stone and the blue of the first gate. The sign is the stone in the shade.
  formacao: { paper: '#f7f9fd', ink: '#1a2550', soft: '#515c82', door: '#24357f', doorInk: '#f7f9fd', doorOn: '#33479f', box: '#e0e8fb', mark: '#24357f', board: '#dce6f7', boardInk: '#1a2550', beam: '#3d5bbf', hole: '#24357f' },
  // Old paper, walnut, petrol and brass.
  loja: { paper: '#f8ecd4', ink: '#3a2413', soft: '#6a4e35', door: '#17505d', doorInk: '#fff6e4', doorOn: '#1f6675', box: '#ecd9b4', mark: '#7a3d12', board: '#16434f', boardInk: '#fbf0da', beam: '#e6b85c' },
  piano: { paper: '#fcf1de', ink: '#3d2716', soft: '#6d523b', door: '#6b3f1f', doorInk: '#fff6e6', doorOn: '#83512c', box: '#f2ddba', mark: '#7a4314', board: '#553218', boardInk: '#fdf2df', beam: '#f0c987' },
  show: { paper: '#fff3e2', ink: '#2c1410', soft: '#6b4a40', door: '#a23a10', doorInk: '#fff6ea', doorOn: '#bb4a1b', box: '#ffdcb3', mark: '#96330c', board: '#2c1410', boardInk: '#fff3e2', beam: '#ff9a3c' },
};
/** The number of a delivery is in the colour of the house where it was made, dark enough to be read on every box. */
export const MARKS: Readonly<Partial<Record<BrandId, string>>> = { itau: '#b03a05', bradesco: '#a80a2c' };
const NAMES = { paper: 'paper-card', ink: 'ink', soft: 'soft', door: 'door', doorInk: 'door-ink', doorOn: 'door-on', box: 'box', mark: 'mark', board: 'board', boardInk: 'board-ink', beam: 'beam', hole: 'hole' } as const;
export const styleOf = (phase: PhaseId): Record<string, string> => Object.fromEntries(Object.entries(THEMES[phase]).map(([k, v]) => [`--${NAMES[k as keyof Theme]}`, v as string]));

const light = (hex: string): number => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
/** How well one colour is read on the other, as WCAG counts it. */
export const contrast = (a: string, b: string): number => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
