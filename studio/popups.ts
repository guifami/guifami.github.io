import { type Group, Shape } from 'three';
import type { Look } from '../src/world/look.ts';
import { plain } from './cast/people.ts';
import { CABLE, Q, lamp, metal } from './kit.ts';
import { NAME_BOX, nameShapes } from './lettering.ts';
import { peg } from './props.ts';
import { ball, block, fine, group, hoop, hose, piece, pill, rod, slab, star } from './sculpt/shapes.ts';

/** Paper has no shine, and its edge is white. */
const paper = (color: string): Look => ({ kind: 'cloth', color, color2: color, rough: 0.95 });
const cut = (points: [number, number][]): Shape => { const s = new Shape(); points.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); s.closePath(); return s; };
const card = (shape: Shape, color: string, t = 0.035) => slab(shape, t, 0.006, 2, 8);
const sheet = (it: Group, shape: Shape, color: string, at: [number, number, number], turn: [number, number, number] = [0, 0, 0]) => { it.add(piece(card(shape, color), paper(color), at, turn), piece(slab(shape, 0.012, 0.002, 1, 8), paper('#FFFFFF'), [at[0], at[1], at[2] - 0.028], turn)); };
const flame = (k: number): Shape => { const s = new Shape(); s.moveTo(-0.16 * k, 0); s.bezierCurveTo(-0.34 * k, 0.25 * k, -0.06 * k, 0.34 * k, -0.1 * k, 0.66 * k); s.bezierCurveTo(0.12 * k, 0.5 * k, 0.1 * k, 0.4 * k, 0.12 * k, 0.32 * k); s.bezierCurveTo(0.3 * k, 0.2 * k, 0.22 * k, 0.04 * k, 0.16 * k, 0); s.closePath(); return s; };

/** The world of each project, as a book whose pages stand up. All of them are about 2.2 wide and 1.9 high. */
export const POPUPS: Record<string, () => Group> = {
  // This site: the book of the first page, its name, the sunset, and somebody who follows a yellow cable.
  portfolio: () => {
    const it = group();
    const half = (r: number): Shape => { const s = new Shape(); s.absarc(0, 0, r, 0, Math.PI, false); s.closePath(); return s; };
    for (const [r, c, z] of [[1.08, '#22306B', -0.52], [0.92, '#7A2F6B', -0.46], [0.74, '#E2562B', -0.4], [0.52, '#FFB03A', -0.34]] as const) sheet(it, half(r), c, [0, 0.34, z]);
    sheet(it, cut([[-1.1, 0], [1.1, 0], [1.1, 0.4], [0.7, 0.56], [0.2, 0.42], [-0.35, 0.6], [-0.8, 0.44], [-1.1, 0.52]]), '#2E9E4F', [0, 0.02, -0.26]);
    const [left, low, right, high] = NAME_BOX;
    const k = 1.86 / (right - left);
    for (const [out, z, look] of [[0.12, -0.13, plain('#5A1220', 0.4)], [0, -0.095, lamp('#FFD27A', 1.5)]] as const) for (const letter of nameShapes(out, 0.012)) {
      const g = slab(letter, 0.03 / k, 0, 1, 1);
      g.translate(-(left + right) / 2, -(low + high) / 2, 0); g.scale(k, k, k);
      it.add(piece(g, look, [0, 1.02, z]));
    }
    // The open book, and the cable that comes out of it.
    for (const s of [-1, 1]) { it.add(piece(block(0.62, 0.05, 0.62, 0.012, 1), plain('#8E1024', 0.5), [s * 0.32, 0.05, 0.14], [0, 0, s * 0.1]), piece(block(0.57, 0.05, 0.57, 0.02, 2), paper('#FBF3DF'), [s * 0.3, 0.09, 0.14], [0, 0, s * 0.12])); for (let i = 0; i < 5; i++) it.add(piece(block(0.4, 0.004, 0.018, 0.001, 1), paper('#C9B68E'), [s * 0.31, 0.121 + 0.0, 0.0 + i * 0.075], [0, 0, s * 0.12])); }
    it.add(piece(hose([[0, 0.1, 0.1], [0.05, 0.2, 0.3], [0.34, 0.16, 0.42], [0.62, 0.06, 0.34], [0.86, 0.06, 0.1], [0.86, 0.3, -0.04]], 0.026, 50, 8), CABLE));
    it.add(piece(block(0.34, 0.36, 0.2, 0.03, 2), plain('#20242B', 0.5), [0.88, 0.24, -0.1]), piece(block(0.27, 0.22, 0.02, 0.006, 1), { kind: 'grille', color: '#D9B77A', color2: '#6A4A26', color3: '#6A4A26', rough: 0.8, scale: 30 }, [0.88, 0.19, 0.005]), piece(ball(0.016, 8), lamp('#FF3B2A', 5, { react: 'kick' }), [0.99, 0.36, 0.005]));
    const him = peg([-0.36, 0.17, 0.2], '#FF7A2A', 0.78, 0, '#E9AE86', '#2B1A13'); it.add(him);
    return it;
  },
  // An online shop on fire: awning, shelves, and somebody has to approve the hose.
  'quebre-minha-producao': () => {
    const it = group();
    sheet(it, cut([[-0.95, 0], [0.95, 0], [0.95, 1.15], [-0.95, 1.15]]), '#F3E9D2', [0, 0, -0.35]);
    for (let i = 0; i < 8; i++) sheet(it, cut([[0, 0], [0.24, 0], [0.24, 0.3], [0, 0.36]]), i % 2 ? '#F3F5F2' : '#E32517', [-0.96 + i * 0.24, 0.98, -0.18], [0.5, 0, 0]);
    sheet(it, cut([[0, 0], [0.42, 0], [0.42, 0.78], [0, 0.78]]), '#4D6FD9', [0.38, 0, -0.28]);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) it.add(piece(block(0.2, 0.22, 0.12, 0.02, 2), plain(['#6AC3FF', '#FFD15C', '#D9AFA4', '#2E9E4F'][(r + c) % 4], 0.5), [-0.76 + c * 0.27, 0.2 + r * 0.36, -0.2]));
    for (let r = 0; r < 2; r++) it.add(piece(block(1.14, 0.03, 0.2, 0.008, 1), plain('#7A4A26', 0.6), [-0.35, 0.08 + r * 0.36, -0.22]));
    for (const [x, y, z, k, c, p] of [[-0.7, 1.2, -0.3, 1.25, '#FF8A2E', 0], [-0.2, 1.25, -0.32, 1.7, '#FF5A1F', 0.3], [0.35, 1.2, -0.3, 1.35, '#FFB03A', 0.6], [0.78, 1.18, -0.3, 0.95, '#FF5A1F', 0.8], [-0.9, 0, 0.12, 0.8, '#FFB03A', 0.2], [0.98, 0, 0.1, 0.9, '#FF8A2E', 0.5]] as const) it.add(piece(card(flame(k), c), lamp(c, 1.9, { react: 'led', phase: p }), [x, y, z]));
    return it;
  },
  // A video card with its eight memories. One of them was pulled out.
  'desmonte-uma-ia': () => {
    const it = group();
    it.add(piece(fine(block(2.2, 1.15, 0.07, 0.03, 2), 0.3), plain('#1F7A5A', 0.4), [0, 0.95, -0.25]));
    it.add(piece(block(0.62, 0.62, 0.09, 0.02, 2), metal('#D8DBE0', 0.2), [-0.1, 0.95, -0.17]), piece(block(0.42, 0.42, 0.04, 0.01, 1), plain('#20242B', 0.3), [-0.1, 0.95, -0.11]), piece(block(0.12, 0.12, 0.03, 0.01, 1), lamp('#6AC3FF', 4, { react: 'kick' }), [-0.1, 0.95, -0.08]));
    for (let i = 0; i < 8; i++) {
      const [x, y] = i < 4 ? [-0.72 + i * 0.42, 1.4] : [-0.72 + (i - 4) * 0.42, 0.5];
      const out = i === 2;
      it.add(piece(block(0.3, 0.17, 0.07, 0.015, 1), plain('#20242B', 0.3), [x, y + (out ? 0.42 : 0), out ? 0.12 : -0.17], [0, 0, out ? 0.3 : 0]));
      it.add(piece(block(0.32, 0.015, 0.02, 0.003, 1), metal('#E2B65A'), [x, y - 0.1, -0.2]));
      if (!out) it.add(piece(ball(0.022, 8), lamp('#7CFFB0', 5, { react: 'led', phase: i / 8 }), [x + 0.1, y, -0.13]));
    }
    for (let i = 0; i < 22; i++) it.add(piece(block(0.05, 0.12, 0.03, 0.004, 1), metal('#E2B65A'), [-0.85 + i * 0.07, 0.35, -0.21]));
    it.add(piece(hoop(0.33, 0.045, 30), plain('#F3F5F2', 0.4), [0.78, 0.95, -0.14]));
    for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2; it.add(piece(block(0.09, 0.27, 0.02, 0.008, 1), plain('#4D6FD9', 0.4), [0.78 + Math.sin(a) * 0.17, 0.95 + Math.cos(a) * 0.17, -0.14], [0.3, 0, -a + 0.4])); }
    sheet(it, cut([[0, 0], [0.12, 0], [0.12, 1.5], [0.3, 1.5], [0.3, 1.62], [0, 1.62]]), '#C9CCD2', [-1.22, 0.1, -0.2]);
    return it;
  },
  // The vault of the wizards, under the full moon.
  'banco-plenilunio': () => {
    const it = group();
    sheet(it, cut([[-1.05, 0], [1.05, 0], [1.05, 1.2], [0.8, 1.2], [0.8, 1.45], [0.5, 1.45], [0.5, 1.2], [-0.5, 1.2], [-0.5, 1.45], [-0.8, 1.45], [-0.8, 1.2], [-1.05, 1.2]]), '#3A3F86', [0, 0, -0.4]);
    it.add(piece(rod(0.4, 0.03, 36), lamp('#FFF3C8', 2.2), [0.35, 1.75, -0.55], [Q, 0, 0]));
    it.add(piece(pill(0.58, 0.16, 0.2, 40), metal('#8E93B8', 0.3), [0, 0.68, -0.34], [Q, 0, 0]), piece(hoop(0.6, 0.05, 40), metal('#E2B65A', 0.25), [0, 0.68, -0.24]));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; it.add(piece(ball(0.045, 10), metal('#E2B65A', 0.25), [Math.sin(a) * 0.47, 0.68 + Math.cos(a) * 0.47, -0.17])); }
    // A rune made here: it means nothing.
    it.add(piece(hose([[-0.16, 0.45, -0.1], [-0.16, 0.92, -0.1], [0.14, 0.76, -0.1], [-0.14, 0.62, -0.1], [0.18, 0.44, -0.1]], 0.022, 40, 6), lamp('#9FE3FF', 5, { react: 'tune' })));
    sheet(it, cut([[-0.34, 0], [0.34, 0], [0, 0.72]]), '#6A4FB0', [-0.82, 0.32, 0.05]); sheet(it, cut([[-0.46, 0], [0.46, 0], [0.4, 0.08], [-0.4, 0.08]]), '#6A4FB0', [-0.82, 0.28, 0.08]);
    it.add(piece(rod(0.018, 0.75, 8), plain('#7A4A26', 0.5), [0.78, 0.5, 0.12], [0, 0, -0.6]), piece(slab(star(0.12, 0.055), 0.04, 0.008), lamp('#FFE081', 3, { react: 'kick' }), [1.0, 0.85, 0.12]));
    for (const [x, y] of [[-0.6, 1.8], [-0.95, 1.62], [0.95, 1.6]]) it.add(piece(slab(star(0.07, 0.03), 0.02, 0.004), lamp('#FFFFFF', 2), [x, y, -0.5]));
    return it;
  },
  // An open Bible in a corner of prayer, with a candle.
  'biblia-aberta': () => {
    const it = group();
    sheet(it, cut([[-1.0, 0], [1.0, 0], [1.0, 1.1], [0.7, 1.55], [0, 1.85], [-0.7, 1.55], [-1.0, 1.1]]), '#E8D3AE', [0, 0, -0.5]);
    sheet(it, cut([[-0.42, 0], [0.42, 0], [0.42, 0.65], [0.28, 0.9], [0, 1.02], [-0.28, 0.9], [-0.42, 0.65]]), '#9CC4E8', [0, 0.66, -0.43]);
    for (const [w, h, x, y] of [[0.035, 1.0, 0, 1.15], [0.84, 0.035, 0, 1.12]]) it.add(piece(block(w, h, 0.03, 0.005, 1), plain('#7A4A26', 0.6), [x, y, -0.38]));
    const book = group([0, 0.34, 0.02]);
    book.rotation.x = 0.55;
    book.add(piece(block(1.24, 0.06, 0.82, 0.02, 2), plain('#5A2E1C', 0.5), [0, -0.03, 0]));
    for (const s of [-1, 1]) { book.add(piece(block(0.57, 0.09, 0.74, 0.04, 3), plain('#FBF3DF', 0.9), [s * 0.295, 0.04, 0], [0, 0, s * 0.09])); for (let i = 0; i < 7; i++) book.add(piece(block(0.42 - (i % 3) * 0.05, 0.006, 0.02, 0.002, 1), plain('#6B5A4A', 0.9), [s * 0.3, 0.098 + s * 0.0, -0.26 + i * 0.085], [0, 0, s * 0.09])); }
    book.add(piece(block(0.05, 0.012, 0.95, 0.004, 1), plain('#C62B20', 0.6), [0.02, 0.09, 0.1]));
    it.add(book, piece(fine(block(1.5, 0.12, 0.8, 0.03, 2), 0.4), plain('#7A4A26', 0.5), [0, 0.08, 0]));
    it.add(piece(rod(0.075, 0.5, 16), plain('#FFF6E2', 0.5, { soft: 0.4 }), [0.92, 0.36, 0.05]), piece(pill(0.16, 0.05, 0.4, 20), metal('#E2B65A'), [0.92, 0.08, 0.05]), piece(card(flame(0.34), '#FFC45A'), lamp('#FFC45A', 6, { react: 'led', phase: 0.1 }), [0.92, 0.62, 0.05]));
    return it;
  },
  // A snow globe with a name engraved.
  'natal-exagerado': () => {
    const it = group();
    it.add(piece(pill(0.72, 0.3, 0.3, 44, 0.62), plain('#7A2C22', 0.35, { coat: 0.6 })), piece(hoop(0.66, 0.03, 44), metal('#E2B65A', 0.25), [0, 0.27, 0], [Q, 0, 0]), piece(block(0.62, 0.13, 0.03, 0.015, 2), metal('#E2B65A', 0.3), [0, 0.14, 0.68]));
    // Half a ball of glass: only the part behind, so that nothing has to be transparent.
    it.add(piece(rod(0.83, 0.02, 48), lamp('#28548F', 0.8), [0, 1.0, -0.35], [Q, 0, 0]), piece(hoop(0.84, 0.028, 56), plain('#E8F4FF', 0.08, { coat: 1 }), [0, 1.0, 0]), piece(hoop(0.7, 0.014, 30), plain('#FFFFFF', 0.1, { coat: 1 }), [-0.02, 1.02, 0.32]));
    it.add(piece(pill(0.62, 0.16, 0.9, 32, 0.3), plain('#F6FAFF', 0.95), [0, 0.3, 0]));
    for (let i = 0; i < 4; i++) it.add(piece(rod(0.36 - i * 0.08, 0.32, 18, 0.06), plain(i % 2 ? '#2E9E4F' : '#268A44', 0.7), [0.08, 0.62 + i * 0.2, 0]));
    it.add(piece(slab(star(0.11, 0.05), 0.04, 0.01), lamp('#FFE081', 4, { react: 'kick' }), [0.08, 1.45, 0]));
    for (let i = 0; i < 9; i++) { const a = i * 2.4; it.add(piece(ball(0.035, 8), lamp(['#FF4A32', '#FFD15C', '#6AC3FF'][i % 3], 4, { react: 'led', phase: i / 9 }), [0.08 + Math.sin(a) * (0.3 - i * 0.026), 0.55 + i * 0.085, 0.14 + Math.abs(Math.cos(a)) * 0.13])); }
    it.add(piece(block(0.3, 0.24, 0.24, 0.02, 1), plain('#D9602A', 0.6), [-0.38, 0.55, 0.1]), piece(rod(0.24, 0.2, 4, 0.02), plain('#F6FAFF', 0.9), [-0.38, 0.77, 0.1], [0, Math.PI / 4, 0]));
    for (let i = 0; i < 26; i++) { const [a, r] = [i * 2.4, 0.16 + ((i * 7) % 11) * 0.055]; it.add(piece(ball(0.018, 6), plain('#FFFFFF', 0.9), [Math.sin(a) * r, 1.02 + Math.cos(a) * r * 0.9, 0.2])); }
    return it;
  },
};
