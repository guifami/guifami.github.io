import { Group, Path, Shape, ShapeGeometry, Vector2 } from 'three';
import { JOURNEY, WALL } from '../../src/app/domain/journey.ts';
import { CERTIFICATES, PANEL, layPanels } from '../../src/app/domain/panels.ts';
import { WORDS } from '../../src/app/domain/words.ts';
import { SKILLS } from '../../src/app/generated/content.ts';
import { CUTOUTS, inMetres } from '../badges.ts';
import type { Set3D } from '../build.ts';
import { plug } from '../cast/instruments.ts';
import { plain } from '../cast/people.ts';
import { GUI, dressed } from '../cast/wardrobe.ts';
import { CABLE, Q, cable, cableOn, floor, lamp, metal, roundedRect, wall, word } from '../kit.ts';
import { ICONS, iconShapes } from '../icons.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { block, fine, group, hose, piece, rod, slab } from '../sculpt/shapes.ts';

/** The light of each section: the same in the heading, in the edge of the panel and in the meters. */
const TONES: Record<string, string> = { linguagens: '#FF7A38', frameworks: '#FFD21A', aws: '#5AB0FF', outras: '#C39BFF', observabilidade: '#35D8A4', ia: '#FF86A6' };
const DARK = plain('#121724', 0.42, { coat: 0.35 });
const Z = -2.2;

/** An open wall with one panel for each section, and nothing behind them. The cable that he follows is what feeds them. */
export default (): Set3D => {
  const world = new Group();
  const { track } = JOURNEY.find((s) => s.id === 'paineis')!;
  const L = track.length;
  const { tiles, panels, badges, length } = layPanels(SKILLS);
  if (length > WALL) throw new Error(`The wall needs ${length} m`);
  world.add(floor(0, L, plain('#33436B', 0.3, { coat: 0.6 }), { cell: 0.5 }), wall(0, L, plain('#24345C', 0.95), { cell: 0.8 }));

  const heads = (['pt', 'en', 'es'] as const).map((language) => { const it = group(); it.name = `titulos-${language}`; it.userData.live = true; world.add(it); return [language, it] as const; });
  for (const { id, from, to, columns, wide } of panels) {
    const w = to - from;
    const [mid, y] = [(from + to) / 2, PANEL.low + PANEL.high / 2];
    const glow = lamp(TONES[id], 1.1);
    world.add(piece(fine(slab(roundedRect(w, PANEL.high, 0.26), 0.2, 0.05, 3, 8), 0.5), DARK, [mid, y, Z]));
    const edge = roundedRect(w, PANEL.high, 0.26);
    edge.holes.push(new Path(roundedRect(w - 0.07, PANEL.high - 0.07, 0.23).getPoints(8)));
    world.add(piece(slab(edge, 0.05, 0.012, 1, 8), glow, [mid, y, Z + 0.1]));
    // It hangs from the roof, and takes its light from the cable on the floor.
    for (const s of [-1, 1]) world.add(piece(rod(0.022, 5, 8), metal('#8C93A3', 0.4), [mid + s * (w / 2 - 0.7), PANEL.low + PANEL.high + 2.5, Z]));
    const jack = plug(0.22, plain('#FFD21A', 0.4)); jack.rotation.z = Q; jack.position.set(from + 0.62, PANEL.low - 0.2, Z);
    world.add(jack, piece(hose([[from + 0.62, PANEL.low - 0.34, Z], [from + 0.6, PANEL.low - 0.8, Z + 0.02], [from + 0.42, 0.34, Z + 0.3], [from + 0.7, 0.05, Z + 0.9], [from + 1.6, 0.05, -0.5], [from + 2.6, 0.05, 0.5]], 0.04, 60, 8), CABLE));
    for (const [language, it] of heads) {
      const text = word(WORDS[language].groups[id], 0.34, glow, { wdth: 96, wght: 850, depth: 0.04, gap: 0.02 });
      text.position.set(from + PANEL.side + text.userData.width / 2, PANEL.low + PANEL.high - 0.78, Z + 0.12);
      it.add(text);
    }
    for (let c = 1; c < columns; c++) world.add(piece(block(0.02, PANEL.row * 3 - 0.2, 0.012, 0.004, 1), plain('#313A52', 0.8), [from + PANEL.side + c * wide - 0.17, PANEL.low + 1.74, Z + 0.105]));
  }

  for (const { id, group: kind, level, x, y } of tiles) {
    const { wide } = panels.find((p) => p.id === kind)!;
    const { name, by } = SKILLS.find((s) => s.id === id)!;
    if (name.pt !== name.en || name.pt !== name.es) throw new Error(`${id} has more than one name, and the wall has room for one`);
    const icon = ICONS[id];
    const pale = icon.tile === '#FFFFFF';
    const k = PANEL.icon;
    world.add(piece(slab(roundedRect(k, k, 0.17), 0.09, 0.025, 3, 8), { ...plain(pale ? '#F6F8FB' : icon.tile, 0.45), glow: pale ? 0.2 : 0.28 }, [x, y, Z + 0.13]));
    for (const { shapes, fill } of iconShapes(icon)) if (shapes.length) {
      const it = slab(shapes, 0.03, 0, 1, 1);
      it.scale(k * (pale ? 0.72 : 0.84), k * (pale ? 0.72 : 0.84), 1);
      world.add(piece(it, { ...plain(fill, 0.5), glow: 0.22 }, [x, y, Z + 0.185]));
    }
    const small = level > 0 || !!by;
    const text = word(name.pt, 0.235, lamp('#F6F8FB', 0.7), { wdth: 88, wght: 750, depth: 0.025, gap: 0.012 });
    const room = wide - k - 0.52;
    const fit = Math.min(1, room / text.userData.width);
    text.scale.setScalar(fit);
    const left = x + k / 2 + 0.2;
    text.position.set(left + (text.userData.width * fit) / 2, y + (small ? 0.045 : -0.115 * fit), Z + 0.115);
    world.add(text);
    // How strong the signal is, as on a mixing desk.
    if (level) for (let i = 0; i < 4; i++) world.add(piece(block(0.3, 0.085, 0.03, 0.02, 1), i < level ? lamp(TONES[kind], 1.1) : plain('#39425A', 0.7), [left + 0.15 + i * 0.35, y - 0.2, Z + 0.115]));
    if (by) { const it = word(by, 0.13, lamp('#AEB8CC', 0.5), { wdth: 100, wght: 650, depth: 0.02, gap: 0.012 }); it.position.set(left + it.userData.width / 2, y - 0.25, Z + 0.115); world.add(it); }
  }
  // What marks the skill in front of him.
  const frame = group(); frame.name = 'aro'; frame.userData.live = true;
  const around = roundedRect(3.2, 0.98, 0.24);
  around.holes.push(new Path(roundedRect(3.13, 0.91, 0.21).getPoints(8)));
  frame.add(piece(slab(around, 0.05, 0.015, 2, 8), lamp('#FFFFFF', 1.6)));
  world.add(frame);

  /** The corners of the badge, in the 600 pixels of its picture. */
  const corners = [[300, 8.5], [552.5, 154], [552.5, 446], [300, 591.5], [47.5, 446], [47.5, 154]];
  const hexagon = (inset: number, size: number) => new Shape(corners.map(([x, y]) => new Vector2((x / 600 - 0.5) * (size - inset), (0.5 - y / 600) * (size - inset))));
  /** A badge cut out of a plate, with its picture in front and the two cables that hold it. */
  const hang = (at: P3, size: number, badge: string, edge: string, shapes: (inset: number) => Shape | Shape[], scale: number, [side, high] = [0.3, 0.33]) => {
    const it = group(at);
    it.rotation.x = 0.03;
    it.add(piece(slab(shapes(0), 0.12, 0.02, 2), plain(edge, 0.35, { coat: 0.6 })), piece(new ShapeGeometry(shapes(0.03), 24), { kind: 'photo', color: edge, color3: '#BCC7D8', rough: 0.6, scale, ratio: 1, photo: badge }, [0, 0, 0.0615]));
    for (const s of [-1, 1]) it.add(piece(rod(0.012, 6, 6), metal('#8C93A3', 0.4), [s * size * side, size * high + 3, -0.02]));
    world.add(it);
  };
  for (const { by, x } of badges) {
    const all = CERTIFICATES.filter((c) => c.by === by);
    all.forEach(({ badge, edge }, i) => {
      const cut = CUTOUTS[badge];
      const [size, step] = by === 'aws' ? [2.9, 3.15] : [2.7, 2.95];
      const at: P3 = [x + (i - (all.length - 1) / 2) * step, 3.3, -1.9];
      if (cut) hang(at, size, badge, edge, (inset) => inMetres(cut.shapes((inset / size) * 300), size), size, cut.hold);
      else hang(at, size, badge, edge, (inset) => hexagon(inset, size), size * 0.988);
    });
  }

  world.add(cable(cableOn(track, 0, L, 0.68)));
  world.add(dressed('gui-hoje', GUI.lead, 'backpack').root);
  const lamps: Set3D['lamps'] = [];
  for (const { from, to, id } of panels) lamps.push({ at: [(from + to) / 2, 5.6, 1.6], color: '#FFF0DC', power: 15, radius: 0.8 }, { at: [(from + to) / 2, 1.0, -1.7], color: TONES[id], power: 4, radius: 0.5 });
  for (const { x } of badges) lamps.push({ at: [x - 1.6, 5.4, 1.8], color: '#FFF0DC', power: 15, radius: 0.7 }, { at: [x + 1.8, 5.4, 1.8], color: '#FFF0DC', power: 13, radius: 0.7 });
  lamps.push({ at: [2.4, 5.2, 1.4], color: '#FFE6C8', power: 13, radius: 0.7 });
  return {
    world, lamps,
    probes: { from: [0, 0.3, -1], to: [L, 3, 1.2], step: 1.8 },
    info: {
      name: 'paineis',
      key: { from: [-5, 10, 8], to: [0, 0.4, -1.4], color: '#FFF0DE', power: 0.95, reach: 8.5, soft: 3 },
      rim: { from: [-0.5, 0.6, -1], color: '#8FB4FF', power: 1.8 },
      sky: { top: '#2A3858', horizon: '#46577E', ground: '#1E2740', power: 0.45 },
      fog: { color: '#1D2947', from: 20, to: 60 },
      exposure: 1.0, bloom: 0.14, mirror: [12, 3, 3], shots: {},
    },
  };
};
