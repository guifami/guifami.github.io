import { type Group, Shape } from 'three';
import type { Look } from '../src/world/look.ts';
import { plug } from './cast/instruments.ts';
import { plain } from './cast/people.ts';
import { Q, lamp, metal } from './kit.ts';
import { NAME } from './lettering.ts';
import { sign } from './scenes/titulo.ts';
import { ball, block, fine, group, hoop, hose, painted, piece, pill, rod, slab, star, turned } from './sculpt/shapes.ts';
import type { P3 } from './sculpt/sdf.ts';

const cut = (points: [number, number][]): Shape => { const s = new Shape(); points.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return s; };
const flame = (k: number): Shape => { const s = new Shape(); s.moveTo(-0.16 * k, 0); s.bezierCurveTo(-0.34 * k, 0.25 * k, -0.06 * k, 0.34 * k, -0.1 * k, 0.66 * k); s.bezierCurveTo(0.12 * k, 0.5 * k, 0.1 * k, 0.4 * k, 0.12 * k, 0.32 * k); s.bezierCurveTo(0.3 * k, 0.2 * k, 0.22 * k, 0.04 * k, 0.1 * k, 0); s.closePath(); return s; };
const AQUA_CABLE = plain('#27A89D', 0.36, { coat: 0.5 });
const [NAVY, DEEP, WHITE, STEEL]: Look[] = [plain('#12304A', 0.4), plain('#0C2536', 0.5), plain('#F1F6F8', 0.45), metal('#C9D6DC', 0.22)];

const GOLD: Look = plain('#F4B93A', 0.25, { coat: 1 });
const [CREAM, BRASS]: Look[] = [plain('#F6EFDF', 0.7), metal('#D9A848', 0.26)];

const leafShape = (k: number): Shape => { const s = new Shape(); s.moveTo(0, -k); s.bezierCurveTo(-k * 1.1, -k * 0.3, -k * 0.7, k * 0.7, 0, k * 1.1); s.bezierCurveTo(k * 0.7, k * 0.7, k * 1.1, -k * 0.3, 0, -k); return s; };
const dropShape = (k: number): Shape => { const s = new Shape(); s.moveTo(0, k * 1.2); s.bezierCurveTo(-k * 0.3, k * 0.5, -k * 0.9, k * 0.1, -k * 0.85, -k * 0.35); s.bezierCurveTo(-k * 0.8, -k * 1.15, k * 0.8, -k * 1.15, k * 0.85, -k * 0.35); s.bezierCurveTo(k * 0.9, k * 0.1, k * 0.3, k * 0.5, 0, k * 1.2); return s; };

/** One object for each project, and nothing around it. All of them are about 2.3 wide and 1.9 high, and stand on their zero. */
export const EXHIBITS: Record<string, () => Group> = {
  // This site: the cover, as a model. The name, the plug, the towers, and the only window with a warm light.
  portfolio: () => {
    const it = group();
    const k = 2.62 / NAME.width;
    const left = -1.52;
    it.add(piece(fine(block(3.36, 0.08, 1.35, 0.03, 2), 0.3), DEEP, [0, 0.04, -0.05]));
    const { body, lights } = sign(k, { depth: 0.07 });
    const name = group([left, 0.2, 0.32], body, ...lights.letters, lights.beam);
    it.add(name, piece(fine(block(NAME.second * k + 0.16, 0.12, 0.26, 0.02, 2), 0.3), NAVY, [left + (NAME.second * k) / 2, 0.14, 0.34]));
    const beam = 0.2 + (NAME.beam.y + NAME.beam.h / 2) * k;
    const post = left + 2.62 + 0.19;
    it.add(piece(fine(block(0.24, beam, 0.2, 0.02, 2), 0.3), NAVY, [post, 0.08 + beam / 2 - 0.02, 0.34]), piece(hoop(0.082, 0.009, 36), lamp('#5FE0D2', 3, { react: 'kick' }), [post, 0.3, 0.445]));
    // The cable is plugged: everything is on.
    const jack = group([post, 0.3, 0.56], plug(0.1, plain('#27A89D', 0.4))); jack.rotation.y = Q;
    it.add(jack, piece(hose([[post, 0.3, 0.62], [post + 0.02, 0.22, 0.74], [post + 0.14, 0.11, 0.66], [post + 0.2, 0.1, 0.3], [post + 0.21, 0.1, -0.4]], 0.02, 40, 8), AQUA_CABLE));
    for (const [x, z, w, h] of [[-1.3, -0.42, 0.36, 1.66], [-0.84, -0.5, 0.38, 2.1], [-0.36, -0.4, 0.34, 1.4], [0.98, -0.46, 0.36, 1.9], [1.42, -0.38, 0.3, 1.45]]) {
      it.add(piece(fine(block(w, h, 0.32, 0.015, 1), 0.3), plain('#153A53', 0.3, { coat: 0.5 }), [x, 0.08 + h / 2, z]));
      const cols = Math.round(w / 0.075) - 1;
      // Nothing shines behind the letters.
      for (let r = 7; r * 0.12 < h - 0.2; r++) for (let c = 0; c < cols; c++) if (Math.abs(Math.sin(r * 12.9 + c * 78.2 + x * 37)) > 0.52) it.add(piece(block(0.048, 0.055, 0.012, 0.004, 1), lamp((r * 3 + c) % 5 ? '#DDF4FF' : '#7FE3DA', 1.4), [x + (c - (cols - 1) / 2) * 0.072, 0.2 + r * 0.12, z + 0.162]));
    }
    const house = group([0.3, 0.08, -0.2]);
    house.add(piece(slab(cut([[-0.24, 0], [0.24, 0], [0.24, 0.3], [0, 0.48], [-0.24, 0.3]]), 0.3, 0.01, 1), plain('#3A6A84', 0.6), [0, 0, -0.15]), piece(block(0.13, 0.13, 0.012, 0.004, 1), lamp('#FFC98A', 2), [0, 0.17, 0.158]));
    for (const s of [-1, 1]) house.add(piece(block(0.36, 0.03, 0.38, 0.008, 1), DEEP, [s * 0.135, 0.405, 0], [0, 0, -s * 0.644]));
    it.add(house);
    return it;
  },
  // An online shop, and the fire that somebody started on its roof.
  'quebre-minha-producao': () => {
    const it = group();
    it.add(piece(fine(block(1.9, 1.12, 0.8, 0.05, 3), 0.25), WHITE, [0, 0.56, -0.2]), piece(block(0.92, 0.6, 0.03, 0.02, 2), lamp('#BFE9FF', 0.9), [-0.36, 0.52, 0.2]), piece(block(0.42, 0.78, 0.03, 0.02, 2), NAVY, [0.56, 0.39, 0.2]), piece(ball(0.026, 12), STEEL, [0.42, 0.4, 0.23]));
    for (let i = 0; i < 8; i++) it.add(piece(block(0.252, 0.05, 0.46, 0.02, 2), i % 2 ? WHITE : plain('#E5483A', 0.5), [-0.882 + i * 0.252, 0.98, 0.36], [0.42, 0, 0]));
    for (const [x, z, k, c, p] of [[-0.42, -0.16, 1.15, '#FF7A2A', 0], [0.02, -0.24, 1.6, '#FF6A1F', 0.3], [0.46, -0.14, 1.0, '#FFB03A', 0.6]] as const) it.add(piece(slab(flame(k), 0.06, 0.02, 2, 10), lamp(c, 2.4, { react: 'led', phase: p }), [x, 1.08, z]));
    return it;
  },
  // A video card. One of its eight memories was pulled out.
  'desmonte-uma-ia': () => {
    const it = group();
    it.add(piece(fine(block(2.3, 1.3, 0.07, 0.04, 3), 0.25), plain('#17705F', 0.4), [0, 0.98, -0.1]), piece(block(2.0, 0.1, 0.5, 0.02, 2), NAVY, [0, 0.05, -0.1]));
    for (const s of [-1, 1]) it.add(piece(rod(0.03, 0.3, 12), STEEL, [s * 0.8, 0.2, -0.1]));
    it.add(piece(block(0.66, 0.66, 0.09, 0.02, 2), STEEL, [0, 0.98, -0.02]), piece(block(0.44, 0.44, 0.04, 0.01, 1), DEEP, [0, 0.98, 0.04]), piece(block(0.13, 0.13, 0.03, 0.01, 1), lamp('#5FE0D2', 4, { react: 'kick' }), [0, 0.98, 0.07]));
    for (let i = 0; i < 8; i++) {
      const [x, y] = [(i % 4 < 2 ? -1 : 1) * (i % 2 ? 0.86 : 0.54), i < 4 ? 1.26 : 0.7];
      const out = i === 3;
      it.add(piece(block(0.24, 0.32, 0.07, 0.015, 1), DEEP, [x + (out ? 0.16 : 0), y + (out ? 0.5 : 0), out ? 0.14 : -0.03], [0, 0, out ? -0.35 : 0]));
      if (out) it.add(piece(block(0.24, 0.32, 0.01, 0.004, 1), plain('#0F5447', 0.6), [x, y, -0.062])); else it.add(piece(ball(0.02, 8), lamp('#7CFFB0', 5, { react: 'led', phase: i / 8 }), [x + 0.07, y + 0.11, 0.012]));
    }
    return it;
  },
  // The door of the vault, and the full moon behind it.
  'banco-plenilunio': () => {
    const it = group();
    it.add(piece(rod(0.62, 0.05, 56), lamp('#FFF3C8', 1.3), [0.62, 1.5, -0.42], [Q, 0, 0]));
    it.add(piece(fine(block(1.75, 1.7, 0.4, 0.07, 3), 0.25), plain('#2E3F8A', 0.45), [0, 0.85, -0.12]), piece(pill(0.66, 0.16, 0.2, 56), metal('#AEB6D6', 0.28), [0, 0.87, 0.06], [Q, 0, 0]), piece(hoop(0.68, 0.045, 56), metal('#E2B65A', 0.25), [0, 0.87, 0.12]));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; it.add(piece(ball(0.045, 12), metal('#E2B65A', 0.25), [Math.sin(a) * 0.54, 0.87 + Math.cos(a) * 0.54, 0.22])); }
    // A rune made here: it means nothing.
    it.add(piece(hose([[-0.16, 0.64, 0.25], [-0.16, 1.11, 0.25], [0.14, 0.95, 0.25], [-0.14, 0.81, 0.25], [0.18, 0.63, 0.25]], 0.024, 40, 6), lamp('#9FE3FF', 4, { react: 'tune' })));
    return it;
  },
  // An open Bible, and a candle.
  'biblia-aberta': () => {
    const it = group();
    const book = group([-0.1, 0.62, 0]);
    book.rotation.x = 0.62;
    book.add(piece(block(1.72, 0.07, 1.14, 0.03, 2), plain('#5A2E1C', 0.5), [0, -0.04, 0]));
    for (const s of [-1, 1]) { book.add(piece(block(0.8, 0.12, 1.04, 0.05, 3), plain('#FBF6EA', 0.9), [s * 0.41, 0.05, 0], [0, 0, s * 0.09])); for (let i = 0; i < 8; i++) book.add(piece(block(0.6 - (i % 3) * 0.07, 0.006, 0.026, 0.002, 1), plain('#7A6A5A', 0.9), [s * 0.42, 0.128, -0.36 + i * 0.1], [0, 0, s * 0.09])); }
    book.add(piece(block(0.06, 0.014, 1.3, 0.004, 1), plain('#C62B20', 0.6), [0.02, 0.12, 0.14]));
    it.add(book, piece(fine(block(1.2, 0.1, 0.7, 0.03, 2), 0.3), NAVY, [-0.1, 0.05, 0]), piece(block(0.7, 0.62, 0.1, 0.03, 2), NAVY, [-0.1, 0.34, -0.16], [0.3, 0, 0]));
    it.add(piece(rod(0.1, 0.72, 24), plain('#FFFFFF', 0.5, { soft: 0.4 }), [1.08, 0.42, 0.05]), piece(pill(0.2, 0.06, 0.4, 28), STEEL, [1.08, 0.02, 0.05]), piece(slab(flame(0.42), 0.04, 0.012, 2, 10), lamp('#FFC45A', 4, { react: 'led', phase: 0.1 }), [1.08, 0.8, 0.03]));
    return it;
  },
  // A snow globe with a name engraved.
  'natal-exagerado': () => {
    const it = group();
    it.add(piece(pill(0.86, 0.32, 0.3, 56, 0.76), WHITE), piece(block(0.7, 0.14, 0.03, 0.015, 2), metal('#E2B65A', 0.3), [0, 0.15, 0.81]));
    // Half a ball of glass: only the part behind, so that nothing has to be transparent.
    it.add(piece(rod(0.92, 0.02, 64), lamp('#2C6A9C', 0.75), [0, 1.08, -0.35], [Q, 0, 0]), piece(hoop(0.93, 0.03, 72), plain('#E8F4FF', 0.08, { coat: 1 }), [0, 1.08, 0]));
    it.add(piece(pill(0.7, 0.16, 0.9, 40, 0.34), plain('#F6FAFF', 0.95), [0, 0.32, 0]));
    for (let i = 0; i < 4; i++) it.add(piece(rod(0.42 - i * 0.09, 0.36, 28, 0.06), plain(i % 2 ? '#2F9E72' : '#288A64', 0.7), [0, 0.66 + i * 0.22, 0]));
    it.add(piece(slab(star(0.12, 0.055), 0.04, 0.01), lamp('#FFE081', 3, { react: 'kick' }), [0, 1.56, -0.02]));
    for (let i = 0; i < 18; i++) { const [a, r] = [i * 2.4, 0.3 + ((i * 7) % 11) * 0.05]; it.add(piece(ball(0.02, 8), plain('#FFFFFF', 0.9), [Math.sin(a) * r, 1.12 + Math.cos(a) * r * 0.85, 0.2])); }
    return it;
  },
  // A shopping cart with what a developer buys: a laptop and a mug.
  'shop-4-devs': () => {
    const it = group();
    const wire = (points: P3[], r = 0.022) => piece(hose(points, r, points.length * 8, 8), STEEL);
    const [front, back] = [0.98, -0.72];
    for (const z of [-0.4, 0.4]) {
      it.add(wire([[back - 0.42, 1.62, z], [back - 0.1, 1.6, z], [back + 0.1, 0.78, z], [front - 0.22, 0.86, z], [front, 1.38, z], [back - 0.02, 1.38, z]], 0.032));
      for (let i = 1; i < 6; i++) it.add(wire([[back + i * 0.28, 1.38, z], [back + 0.12 + i * 0.235, 0.8, z]], 0.013));
      it.add(wire([[back + 0.05, 1.1, z], [front - 0.12, 1.12, z]], 0.013), wire([[back + 0.12, 0.8, z], [back - 0.02, 0.3, z], [front - 0.25, 0.3, z]], 0.03));
      for (const x of [back + 0.05, front - 0.3]) it.add(piece(rod(0.15, 0.07, 28), DEEP, [x, 0.15, z], [Q, 0, 0]), piece(rod(0.06, 0.08, 16), STEEL, [x, 0.15, z], [Q, 0, 0]));
    }
    for (let i = 0; i < 5; i++) it.add(wire([[front, 1.38, -0.4 + i * 0.2], [front - 0.22, 0.86, -0.4 + i * 0.2]], 0.013));
    it.add(piece(rod(0.045, 0.92, 16), plain('#1C6E9C', 0.4), [back - 0.42, 1.62, 0], [Q, 0, 0]), piece(fine(block(1.3, 0.02, 0.78, 0.008, 1), 0.3), STEEL, [0.12, 0.84, 0]));
    const pc = group([0.02, 0.88, 0.02]); pc.rotation.z = 0.08;
    pc.add(piece(fine(block(0.92, 0.05, 0.62, 0.02, 2), 0.3), STEEL, [0, 0.42, 0]), piece(fine(block(0.92, 0.62, 0.04, 0.02, 2), 0.3), STEEL, [0, 0.75, -0.3], [-0.16, 0, 0]), piece(block(0.82, 0.52, 0.02, 0.01, 1), lamp('#BFE9FF', 0.9), [0, 0.755, -0.276], [-0.16, 0, 0]));
    for (const [w, y, c] of [[0.5, 0.88, '#1C6E9C'], [0.34, 0.77, '#FF7A2A'], [0.42, 0.66, '#1C6E9C']] as const) pc.add(piece(block(w, 0.045, 0.012, 0.005, 1), lamp(c, 0.8), [-0.36 + w / 2, y, -0.258 + (0.755 - y) * 0.16], [-0.16, 0, 0]));
    it.add(pc, piece(fine(block(0.9, 0.36, 0.5, 0.03, 2), 0.3), plain('#C99A62', 0.8), [0.06, 1.06, 0]), piece(fine(block(0.91, 0.07, 0.51, 0.01, 1), 0.3), plain('#E9D2A8', 0.6), [0.06, 1.12, 0]));
    return it;
  },
  // The cup of the team, and the controller.
  'maua-esports': () => {
    const it = group();
    const navy = plain('#10305E', 0.3, { coat: 0.7 });
    const cyan = lamp('#38D6E0', 1.6, { react: 'kick' });
    it.add(piece(fine(pill(0.42, 0.24, 0.12, 48), 0.2), DEEP, [-0.55, 0, -0.18]), piece(fine(turned([[0.0, 0.24], [0.26, 0.24], [0.24, 0.32], [0.075, 0.42], [0.07, 0.68], [0.2, 0.8], [0.42, 1.12], [0.47, 1.62], [0.43, 1.62], [0.38, 1.16], [0, 0.9]], 48), 0.2), GOLD, [-0.55, 0, -0.18]));
    for (const s of [-1, 1]) it.add(piece(hose([[s * 0.44, 1.5, 0], [s * 0.72, 1.46, 0], [s * 0.68, 1.12, 0], [s * 0.34, 1.0, 0]], 0.04, 30, 10), GOLD, [-0.55, 0, -0.18]));
    it.add(piece(slab(star(0.19, 0.09), 0.04, 0.012), navy, [-0.55, 1.26, 0.235], [-0.08, 0, 0]));
    const pad = group([0.62, 0.62, 0.22]); pad.rotation.set(-0.35, -0.12, 0.1);
    const body = new Shape(); body.moveTo(-0.42, 0.3); body.bezierCurveTo(-0.2, 0.36, 0.2, 0.36, 0.42, 0.3); body.bezierCurveTo(0.68, 0.28, 0.82, -0.3, 0.72, -0.5); body.bezierCurveTo(0.62, -0.62, 0.44, -0.36, 0.3, -0.2); body.bezierCurveTo(0.1, -0.16, -0.1, -0.16, -0.3, -0.2); body.bezierCurveTo(-0.44, -0.36, -0.62, -0.62, -0.72, -0.5); body.bezierCurveTo(-0.82, -0.3, -0.68, 0.28, -0.42, 0.3);
    pad.add(piece(slab(body, 0.2, 0.07, 6, 24), navy, [0, 0, -0.1]));
    for (const [x, y] of [[-0.2, -0.06], [0.2, -0.06]]) pad.add(piece(rod(0.12, 0.09, 28), DEEP, [x, y, 0.13], [Q, 0, 0]), piece(pill(0.1, 0.05, 0.4, 28), plain('#2A2F3A', 0.6), [x, y, 0.17], [Q, 0, 0]));
    pad.add(piece(block(0.24, 0.075, 0.05, 0.015, 2), DEEP, [-0.44, 0.12, 0.12]), piece(block(0.075, 0.24, 0.05, 0.015, 2), DEEP, [-0.44, 0.12, 0.12]), piece(block(0.24, 0.03, 0.02, 0.01, 1), cyan, [0, 0.18, 0.115]));
    for (const [x, y, c] of [[0.44, 0.22, '#F2B632'], [0.44, 0.02, '#4FC07A'], [0.34, 0.12, '#38A5E0'], [0.54, 0.12, '#E5483A']] as const) pad.add(piece(ball(0.045, 14), plain(c, 0.3, { coat: 1 }), [x, y, 0.12], [0, 0, 0], [1, 1, 0.6]));
    it.add(pad, piece(fine(block(0.5, 0.3, 0.3, 0.05, 3), 0.2), DEEP, [0.62, 0.15, 0.05]));
    return it;
  },
  // Three cards, in the colours of three kinds, and the search.
  pokedex: () => {
    const it = group();
    it.add(piece(fine(block(2.1, 0.1, 0.62, 0.03, 2), 0.3), DEEP, [0, 0.05, 0]));
    for (const [i, c, pale] of [[0, '#6FB04F', '#CDE8BE'], [1, '#F05B55', '#FBD0CC'], [2, '#4C9BCF', '#C6E2F4']] as const) {
      const own = group([(i - 1) * 0.58, 0.1, (i - 1) * 0.1]); own.rotation.z = -(i - 1) * 0.16;
      own.add(piece(fine(block(0.92, 1.3, 0.06, 0.07, 4), 0.25), plain(c, 0.4, { coat: 0.4 }), [0, 0.7, 0]), piece(fine(block(0.74, 0.58, 0.02, 0.05, 3), 0.25), plain(pale, 0.6), [0, 0.92, 0.034]));
      own.add(piece(i === 0 ? slab(leafShape(0.2), 0.03, 0.01, 2, 12) : i === 1 ? slab(flame(0.62), 0.03, 0.01, 2, 12) : slab(dropShape(0.2), 0.03, 0.01, 2, 12), plain(c, 0.35, { coat: 0.6 }), [0, i === 1 ? 0.72 : 0.92, 0.05]));
      for (let r = 0; r < 3; r++) { const w = [0.66, 0.42, 0.54][(r + i) % 3]; own.add(piece(block(0.7, 0.06, 0.012, 0.005, 1), plain('#FFFFFF', 0.6), [0, 0.46 - r * 0.12, 0.034]), piece(block(w, 0.06, 0.016, 0.005, 1), DEEP, [-0.35 + w / 2, 0.46 - r * 0.12, 0.036])); }
      it.add(own);
    }
    const glass = group([0.86, 0.72, 0.42]); glass.rotation.z = 0.62;
    glass.add(piece(hoop(0.3, 0.045, 44), BRASS, [0, 0.3, 0]), piece(pill(0.05, 0.5, 0.4, 18), DEEP, [0, -0.54, 0]));
    it.add(glass);
    return it;
  },
  // One table for everything: rows, prices, and the pencil that changes them.
  'gerenciador-de-produtos': () => {
    const it = group();
    const board = group([0, 0.12, 0]); board.rotation.x = -0.14;
    const blue = plain('#3F51B5', 0.4, { coat: 0.4 });
    board.add(piece(fine(block(2.1, 1.62, 0.09, 0.07, 4), 0.25), WHITE, [0, 0.82, 0]), piece(fine(block(2.1, 0.3, 0.1, 0.06, 4), 0.25), blue, [0, 1.49, 0.006]), piece(block(0.46, 0.15, 0.03, 0.04, 3), plain('#E5483A', 0.4), [0.74, 1.49, 0.06]));
    for (let r = 0; r < 4; r++) {
      const y = 1.14 - r * 0.28;
      board.add(piece(block(1.94, 0.012, 0.012, 0.004, 1), plain('#AEB9CB', 0.6), [0, y - 0.14, 0.05]), piece(rod(0.075, 0.02, 22), plain(['#F2B632', '#27A89D', '#E8763A', '#6B7FD7'][r], 0.4), [-0.84, y, 0.05], [Q, 0, 0]));
      board.add(piece(block([0.62, 0.48, 0.7, 0.54][r], 0.06, 0.012, 0.005, 1), NAVY, [-0.68 + [0.62, 0.48, 0.7, 0.54][r] / 2, y, 0.05]), piece(block(0.28, 0.06, 0.012, 0.005, 1), plain('#8FA0B8', 0.6), [0.36, y, 0.05]), piece(block(0.09, 0.09, 0.02, 0.02, 2), blue, [0.7, y, 0.05]), piece(block(0.09, 0.09, 0.02, 0.02, 2), plain('#E5483A', 0.5), [0.86, y, 0.05]));
    }
    const pencil = group([0.94, 0.62, 0.36]); pencil.rotation.set(0.24, 0, -0.62);
    pencil.add(piece(rod(0.075, 1.1, 6), plain('#F2B632', 0.4), [0, 0.42, 0]), piece(rod(0.002, 0.2, 18, 0.075), plain('#EBCB9B', 0.7), [0, -0.23, 0]), piece(rod(0.077, 0.1, 18), STEEL, [0, 1.02, 0]), piece(pill(0.075, 0.13, 0.4, 18), plain('#E98B8B', 0.7), [0, 1.07, 0]));
    it.add(board, pencil, piece(block(1.5, 0.12, 0.6, 0.03, 2), DEEP, [0, 0.06, -0.04]));
    return it;
  },
  // A box of folders: one tab for each thing that can be done.
  'catalogo-de-produtos': () => {
    const it = group();
    const box = plain('#2D3A86', 0.4, { coat: 0.4 });
    it.add(piece(fine(block(2.0, 0.62, 0.07, 0.03, 2), 0.25), box, [0, 0.33, 0.42]), piece(fine(block(2.0, 1.0, 0.07, 0.03, 2), 0.25), box, [0, 0.52, -0.52]), piece(fine(block(2.0, 0.08, 1.0, 0.03, 2), 0.25), box, [0, 0.05, -0.05]));
    for (const s of [-1, 1]) it.add(piece(fine(block(0.07, 0.72, 1.0, 0.03, 2), 0.25), box, [s * 0.97, 0.38, -0.05]));
    it.add(piece(block(0.56, 0.2, 0.03, 0.03, 2), CREAM, [0, 0.36, 0.46]), piece(block(0.36, 0.035, 0.01, 0.004, 1), NAVY, [0, 0.36, 0.48]));
    const signs = [
      () => [0.1, 0, -0.1].map((y) => piece(block(0.24, 0.042, 0.02, 0.008, 1), WHITE, [0, y * 0.8, 0])),
      () => [piece(block(0.24, 0.05, 0.02, 0.008, 1), WHITE), piece(block(0.05, 0.24, 0.02, 0.008, 1), WHITE)],
      () => [piece(block(0.05, 0.22, 0.02, 0.01, 1), WHITE, [0.01, 0.01, 0], [0, 0, -0.75]), piece(ball(0.03, 10), WHITE, [-0.09, -0.08, 0])],
      () => [piece(block(0.15, 0.17, 0.02, 0.01, 1), WHITE, [0, -0.03, 0]), piece(block(0.21, 0.035, 0.02, 0.008, 1), WHITE, [0, 0.085, 0])],
    ];
    ['#27A89D', '#3F7BD9', '#E8A21F', '#E5483A'].forEach((c, i) => {
      const own = group([0, 0.12, 0.2 - i * 0.2]); own.rotation.x = -0.08;
      const tab = -0.69 + i * 0.46;
      own.add(piece(fine(block(1.8, 0.98 + i * 0.12, 0.05, 0.03, 2), 0.25), plain(c, 0.5), [0, 0.49 + i * 0.06, 0]), piece(fine(block(0.42, 0.42, 0.05, 0.05, 3), 0.25), plain(c, 0.5), [tab, 1.08 + i * 0.12, 0]));
      const mark = group([tab, 1.12 + i * 0.12, 0.034], ...signs[i]()); mark.scale.setScalar(1.1); own.add(mark);
      it.add(own);
    });
    return it;
  },
  // The planet that the five groups looked at, a thermometer, and what may still grow.
  'mudancas-climaticas': () => {
    const it = group();
    const R = 0.64;
    it.add(piece(fine(pill(0.5, 0.12, 0.3, 44), 0.2), DEEP, [-0.22, 0, -0.1]), piece(rod(0.05, 0.3, 14), BRASS, [-0.22, 0.24, -0.1]), piece(hose(Array.from({ length: 13 }, (_, i): P3 => { const a = -Q - 0.25 + (i / 12) * Math.PI; return [Math.cos(a) * (R + 0.11), Math.sin(a) * (R + 0.11), 0]; }), 0.028, 60, 10), BRASS, [-0.22, 1.12, -0.1]));
    const land = (x: number, y: number, z: number) => Math.sin(x * 4.1 + 1.2) * Math.cos(y * 3.4 - 0.5) + Math.sin(z * 3.7 + y * 2.6) * 0.8 + Math.sin(x * 9 + z * 7) * 0.22;
    it.add(piece(painted(ball(R, 160), (x, y, z, _i, out) => out.set(Math.abs(y) > R * 0.9 ? '#F4F8FA' : land(x / R, y / R, z / R) > 0.32 ? '#58A65C' : '#2F86C4')), plain('#FFFFFF', 0.4, { coat: 0.5 }), [-0.22, 1.12, -0.1], [0.1, 0.5, -0.35]));
    const warm = group([0.84, 0.1, 0.12]); warm.rotation.z = -0.06;
    warm.add(piece(fine(pill(0.13, 1.5, 0.5, 28), 0.2), WHITE, [0, 0.1, 0]), piece(ball(0.2, 28), plain('#E5483A', 0.25, { coat: 1 }), [0, 0.18, 0.02]), piece(block(0.075, 0.95, 0.03, 0.02, 2), lamp('#FF6A3A', 1.1, { react: 'tune' }), [0, 0.72, 0.125]));
    for (let i = 0; i < 7; i++) warm.add(piece(block(i % 2 ? 0.05 : 0.08, 0.014, 0.012, 0.004, 1), DEEP, [0.08, 0.5 + i * 0.14, 0.118]));
    it.add(warm, piece(rod(0.17, 0.05, 24), DEEP, [0.84, 0.03, 0.12]));
    const pot = group([-0.98, 0, 0.3]);
    pot.add(piece(fine(rod(0.17, 0.26, 28, 0.13), 0.2), plain('#C9703F', 0.8), [0, 0.13, 0], [Math.PI, 0, 0]), piece(rod(0.14, 0.02, 24), plain('#4A2F20', 0.95), [0, 0.26, 0]), piece(hose([[0, 0.26, 0], [0.01, 0.44, 0], [0, 0.58, 0]], 0.018, 16, 8), plain('#4F9A4A', 0.6)));
    for (const s of [-1, 1]) pot.add(piece(slab(leafShape(0.16), 0.02, 0.008, 2, 12), plain('#63B45A', 0.5), [s * 0.11, 0.62, 0], [0, s * 0.3, -s * 0.9]));
    it.add(pot);
    return it;
  },
};
