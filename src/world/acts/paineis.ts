import { JOURNEY } from '../../app/domain/journey.ts';
import { PANEL, layPanels, tileAt } from '../../app/domain/panels.ts';
import { SKILLS } from '../../app/generated/content.ts';
import type { Shot } from '../look.ts';
import type { Act } from '../world.ts';
import { ease, lerp, mixShots, office, ramp, side, travel } from './common.ts';

const { track } = JOURNEY.find((s) => s.id === 'paineis')!;
const WALL = layPanels(SKILLS);
/** What the camera stops to look at: each panel, and the badges between two of them. */
const STOPS = [...WALL.panels.map((p) => ({ from: p.from, to: p.to, mid: (p.from + p.to) / 2 })), ...WALL.badges.map((b) => ({ from: b.x - 1.6, to: b.x + 1.6, mid: b.x + 1.5 }))].toSorted((a, b) => a.from - b.from);
/** The middle of the picture. While somebody reads a panel it stands still, and on the way to the next one it hurries. */
function middle(x: number): number {
  const i = STOPS.findLastIndex((s) => x >= s.from + 0.9);
  if (i < 0) return lerp(x, STOPS[0].mid, ramp(x, STOPS[0].from - 3.4, STOPS[0].from + 0.9));
  const [here, next] = [STOPS[i], STOPS[i + 1]];
  if (!next) return lerp(here.mid, x, ramp(x, here.to - 0.9, track.length));
  return lerp(here.mid, next.mid, ease((x - here.to + 0.9) / (next.from - here.to + 1.8)));
}

export const paineis: Act = {
  length: track.length,
  camera({ x, tall }) {
    // The card with the text is on the left, so the panel stands in the other two thirds.
    const m = middle(x) - 1.62;
    const still: Shot = { at: [m, 2.6, 11.5], look: [m, 2.6, 0], fov: 30, focus: [13, 8, 0.3] };
    return mixShots(mixShots(side(x, 0, tall), still, ramp(x, 1.6, STOPS[0].from + 0.9)), side(x, 0, tall, { height: 2.95, up: -0.1, wide: 9.6, near: 11.5, fov: 32 }), tall);
  },
  play(set, m) {
    const { x, pulse } = m;
    travel(set.rig('gui-hoje'), track, x, m, { ...office(m), z: 0.35 });
    // A frame of light around the skill that he is in front of.
    const tile = tileAt(WALL, x);
    const frame = set.rig('aro');
    frame.visible = !!tile;
    if (tile) {
      const { wide } = WALL.panels.find((p) => p.id === tile.group)!;
      const pop = 1 + 0.05 * Math.exp(-(x - tile.from) * 5) + pulse.kick * 0.006;
      frame.root.position.set(tile.x - PANEL.icon / 2 + (wide - 0.24) / 2 - 0.02, tile.y, -2.0);
      frame.root.scale.set(((wide - 0.1) / 3.2) * pop, pop, 1);
    }
    // The headings are in the language of the page.
    const language = document.documentElement.lang.slice(0, 2);
    for (const l of ['pt', 'en', 'es']) set.rig(`titulos-${l}`).visible = l === (['en', 'es'].includes(language) ? language : 'pt');
  },
};
