import { type Group, Shape } from 'three';
import type { Look } from '../src/world/look.ts';
import { plug } from './cast/instruments.ts';
import { plain } from './cast/people.ts';
import { Q, lamp, metal } from './kit.ts';
import { NAME } from './lettering.ts';
import { AQUA_CABLE, sign } from './scenes/titulo.ts';
import { ball, block, fine, group, hoop, hose, piece, pill, rod, slab, star } from './sculpt/shapes.ts';

const cut = (points: [number, number][]): Shape => { const s = new Shape(); points.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return s; };
const flame = (k: number): Shape => { const s = new Shape(); s.moveTo(-0.16 * k, 0); s.bezierCurveTo(-0.34 * k, 0.25 * k, -0.06 * k, 0.34 * k, -0.1 * k, 0.66 * k); s.bezierCurveTo(0.12 * k, 0.5 * k, 0.1 * k, 0.4 * k, 0.12 * k, 0.32 * k); s.bezierCurveTo(0.3 * k, 0.2 * k, 0.22 * k, 0.04 * k, 0.1 * k, 0); s.closePath(); return s; };
const [NAVY, DEEP, WHITE, STEEL]: Look[] = [plain('#12304A', 0.4), plain('#0C2536', 0.5), plain('#F1F6F8', 0.45), metal('#C9D6DC', 0.22)];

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
};
