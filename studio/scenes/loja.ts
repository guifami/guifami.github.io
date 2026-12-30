import { BufferAttribute, type BufferGeometry, Group, PlaneGeometry } from 'three';
import { INDEX, JOURNEY, TABLES } from '../../src/app/domain/journey.ts';
import { BASE, DRAWER, FIRST, REPOS, WORK, drawerAt } from '../../src/world/acts/loja.ts';
import type { Look } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { plain } from '../cast/people.ts';
import { GUI, dressed } from '../cast/wardrobe.ts';
import { EXHIBITS } from '../exhibits.ts';
import { Q, cable, cableOn, floor, lamp, metal, partition, wood } from '../kit.ts';
import { ball, block, dice, fine, group, hoop, hose, piece, pill, rod, turned } from '../sculpt/shapes.ts';

const WORKS = ['portfolio', 'quebre-minha-producao', 'desmonte-uma-ia', 'banco-plenilunio', 'biblia-aberta', 'natal-exagerado', 'shop-4-devs', 'maua-esports', 'pokedex', 'gerenciador-de-produtos', 'catalogo-de-produtos', 'mudancas-climaticas'] as const;
const WALNUT = wood('#6E4A33', '#4C3122', 'x', 1.6, { rough: 0.42, coat: 0.25 });
const UPRIGHT = wood('#6E4A33', '#4C3122', 'y', 1.6, { rough: 0.42, coat: 0.25 });
const DARK = plain('#33200F', 0.8);
const BRASS = metal('#D9A848', 0.26);
const PETROL = plain('#1F5361', 0.8);
const CREAM = plain('#F3E9D3', 0.7);
const SPINES = ['#8E3B2E', '#23566B', '#CDBB92', '#2F5D4A', '#9C6A35', '#1D3A56', '#8C4A38', '#D8CDB2', '#4E7F86', '#6B2F3A', '#B08D4C', '#37474F'].map((c) => plain(c, 0.62));
const GILT = plain('#E3BE6A', 0.35);

/** The shelves: how deep they are, and where they are. */
const CASE = { front: -3.3, back: -3.78, step: 0.66, rows: 11, foot: 0.3 } as const;
/** The part of a bay without books, behind each table. */
const NICHE = { wide: 4.7, high: 4 } as const;

/** What one sees of a book on a shelf: a round spine and the top of the pages. */
function book(w: number, h: number): BufferGeometry {
  const it = new PlaneGeometry(w, h, 2, 1).translate(0, h / 2, 0);
  const [p, n] = [it.attributes.position, it.attributes.normal as BufferAttribute];
  for (let i = 0; i < p.count; i++) { const side = Math.sign(Math.round(p.getX(i) * 1e4)); p.setZ(i, side ? 0 : w * 0.24); n.setXYZ(i, side * 0.62, 0, side ? 0.78 : 1); }
  return it;
}

/** A library: books up to the ceiling, a lit table for each project, with its site in a frame and an object that tells what it is, and the card index at the end. */
export default (): Set3D => {
  const world = new Group();
  const { track } = JOURNEY.find((s) => s.id === 'loja')!;
  const L = track.length;
  const rnd = dice(41);
  const lamps: Set3D['lamps'] = [];
  const top = CASE.foot + CASE.rows * CASE.step;

  world.add(floor(0, L, wood('#7A5A42', '#5E4331', 'x', 1.1, { rough: 0.34, coat: 0.5 }), { cell: 0.42, near: 7, far: -4 }));
  // A long rug, where he walks.
  world.add(piece(fine(block(L - 1.4, 0.02, 1.9, 0.008, 1), 0.45), plain('#235766', 0.95), [L / 2, 0.01, 0.35]));
  for (const s of [-1, 1]) world.add(piece(fine(block(L - 1.7, 0.012, 0.05, 0.004, 1), 1.1), plain('#D9B777', 0.9), [L / 2, 0.021, 0.35 + s * 0.82]));
  world.add(partition(0, 1, PETROL, WALNUT, { back: -4 }), partition(L, -1, PETROL, WALNUT, { back: -4 }));
  world.add(piece(fine(block(L, top + 0.1, 0.06, 0.01, 1), 0.7), DARK, [L / 2, top / 2, CASE.back]), piece(fine(block(L, 5, 0.06, 0.01, 1), 0.9), PETROL, [L / 2, top + 2.5, CASE.front - 0.1]));
  world.add(piece(fine(block(L, 0.3, 0.62, 0.04, 1), 0.95), WALNUT, [L / 2, top + 0.12, CASE.front - 0.2]), piece(fine(block(L, 0.06, 0.7, 0.02, 1), 0.7), BRASS, [L / 2, top - 0.06, CASE.front - 0.18]), piece(fine(block(L, CASE.foot, 0.52, 0.03, 1), 0.8), WALNUT, [L / 2, CASE.foot / 2, CASE.front - 0.23]));

  // Each niche goes around its table. The shelves are cut there.
  const bays = [...TABLES.map((x, i) => ({ x, k: i ? 1 : FIRST })), { x: INDEX, k: 0.96 }];
  const niches = bays.map(({ x, k }) => ({ from: x + 0.42 * k - (NICHE.wide * k) / 2, to: x + 0.42 * k + (NICHE.wide * k) / 2, high: CASE.foot + Math.round((NICHE.high * k - CASE.foot) / CASE.step) * CASE.step }));
  const posts = [0.12, ...niches.flatMap((n) => [n.from, n.to]), L - 0.12];
  const cut = (y: number): [number, number][] => { let from = 0; const out: [number, number][] = []; for (const n of niches) if (n.high > y + 0.05) { if (n.from > from) out.push([from, n.from]); from = n.to; } out.push([from, L]); return out; };
  for (let r = 0; r < CASE.rows; r++) {
    const y = CASE.foot + r * CASE.step;
    for (const [a, b] of cut(y)) {
      world.add(piece(fine(block(b - a, 0.045, 0.46, 0.008, 1), 0.85), WALNUT, [(a + b) / 2, y, CASE.front - 0.23]));
      for (let x = a + 0.1; x < b - 0.16;) {
        // Now and then a breath, or a book that leans on the others.
        if (rnd() < 0.045) { x += 0.12 + rnd() * 0.3; continue; }
        const run = SPINES[Math.floor(rnd() * SPINES.length)];
        const many = 1 + Math.floor(rnd() * 4);
        const [w, h] = [0.075 + rnd() * 0.07, 0.4 + rnd() * 0.16];
        for (let i = 0; i < many && x < b - 0.16; i++, x += w + 0.006) {
          if (posts.some((p) => Math.abs(p - x) < 0.12)) continue;
          const lean = i === many - 1 && rnd() < 0.12 ? 0.12 : 0;
          const at = [x + lean * 0.3, y + 0.024, CASE.front - 0.07 - rnd() * 0.03] as const;
          world.add(piece(book(w, h), run, [...at], [0, 0, lean]));
          if (r < 3) world.add(piece(new PlaneGeometry(w * 0.9, 0.24).rotateX(-Q).translate(0, h, -0.12), CREAM, [...at], [0, 0, lean]));
          if (w > 0.1 && r < 8) world.add(piece(new PlaneGeometry(w * 0.7, 0.016), GILT, [at[0] - lean * h * 0.8, at[1] + h * 0.8, at[2] + w * 0.25], [0, 0, lean]));
        }
      }
    }
  }
  for (const x of posts) world.add(piece(fine(block(0.13, top, 0.56, 0.02, 1), 0.7), UPRIGHT, [x, top / 2, CASE.front - 0.2]));
  for (const n of niches) {
    const [mid, wide] = [(n.from + n.to) / 2, n.to - n.from];
    world.add(piece(fine(block(wide, n.high, 0.05, 0.01, 1), 0.5), PETROL, [mid, n.high / 2, CASE.back + 0.09]), piece(fine(block(wide + 0.12, 0.16, 0.6, 0.02, 1), 0.8), WALNUT, [mid, n.high, CASE.front - 0.2]));
  }

  bays.slice(0, TABLES.length).forEach(({ x, k }, i) => {
    const own = group([x, 0, 0]); own.scale.setScalar(k);
    // The table: a thick top, two drawers and turned legs.
    const mid = 0.62;
    own.add(piece(fine(block(4.4, 0.09, 1.3, 0.02, 1), 0.55), WALNUT, [mid, BASE - 0.045, -2.12]), piece(fine(block(4.1, 0.19, 1.08, 0.015, 1), 0.7), WALNUT, [mid, BASE - 0.18, -2.14]));
    for (const s of [-1, 1]) {
      for (const z of [-1.66, -2.6]) own.add(piece(turned([[0, 0], [0.05, 0], [0.065, 0.1], [0.045, 0.16], [0.075, 0.36], [0.05, 0.52], [0.075, 0.58], [0.075, 0.64], [0, 0.64]], 20), UPRIGHT, [mid + s * 1.95, 0, z]));
      own.add(piece(block(1.5, 0.12, 0.02, 0.01, 1), DARK, [mid + s * 0.9, BASE - 0.18, -1.6]), piece(fine(block(1.46, 0.105, 0.03, 0.012, 1), 0.8), WALNUT, [mid + s * 0.9, BASE - 0.18, -1.594]), piece(ball(0.028, 14), BRASS, [mid + s * 0.9, BASE - 0.18, -1.565]));
    }
    // The site, as it is on the air, in a frame with its own lamp.
    const [w, h] = [2.84, 2.84 * 0.625];
    const frame = group([0.06, BASE + 0.16 + h / 2, -2.5]); frame.rotation.x = -0.05;
    frame.add(piece(fine(block(w + 0.2, h + 0.2, 0.09, 0.02, 1), 0.6), WALNUT), piece(fine(block(w + 0.05, h + 0.05, 0.03, 0.01, 1), 0.9), BRASS, [0, 0, 0.04]));
    frame.add(piece(fine(new PlaneGeometry(w, h), 0.45), { kind: 'photo', color: '#C9C4B8', color3: '#A9ABB0', rough: 0.55, scale: w, ratio: 0.625, photo: `images/projetos/${WORKS[i]}.webp` } as Look, [0, 0, 0.058]));
    for (const s of [-1, 1]) frame.add(piece(block(0.2, 0.12, 0.3, 0.03, 2), WALNUT, [s * 1.0, -h / 2 - 0.12, 0]));
    frame.add(piece(hose([[0, h / 2 + 0.08, -0.02], [0, h / 2 + 0.3, 0.06], [0, h / 2 + 0.3, 0.3]], 0.018, 24, 8), BRASS), piece(rod(0.05, 1.1, 18), BRASS, [0, h / 2 + 0.28, 0.34], [0, 0, Q]), piece(rod(0.022, 1.0, 12), lamp('#FFE9C4', 3), [0, h / 2 + 0.235, 0.35], [0, 0, Q]));
    own.add(frame);
    world.add(own);
    const it = EXHIBITS[WORKS[i]]();
    it.name = `obra${i}`; it.userData.live = true;
    it.position.set(x + WORK.x * k, BASE * k, WORK.z); it.scale.setScalar(WORK.size * k);
    world.add(it);
    lamps.push({ at: [x + 0.1, 3.5 * k, -1.2], color: '#FFEBCF', power: i ? 7 : 10, radius: 0.35 }, { at: [x + 1.9 * k, 3.4 * k, -0.4], color: '#FFF3E4', power: i ? 3 : 5, radius: 0.3 });
  });

  // Between the tables, a lamp of brass and white glass comes down from the ceiling.
  for (let i = 0; i < bays.length - 1; i++) {
    const x = (niches[i].to + niches[i + 1].from) / 2;
    world.add(piece(rod(0.012, 4.4, 8), BRASS, [x, 5.7, -1.4]), piece(rod(0.07, 0.12, 18, 0.03), BRASS, [x, 3.56, -1.4]), piece(ball(0.2, 26), lamp('#FFE2B0', 1.7), [x, 3.34, -1.4]), piece(hoop(0.2, 0.014, 36), BRASS, [x, 3.34, -1.4], [Q, 0, 0]));
    lamps.push({ at: [x, 3.3, -1.1], color: '#FFE2B8', power: 5, radius: 0.3 });
  }

  // Two ladders, that run on a rail of brass.
  world.add(piece(fine(rod(0.025, L - 0.4, 10), 0.9), BRASS, [L / 2, CASE.foot + 6 * CASE.step - 0.06, CASE.front + 0.1], [0, 0, Q]));
  for (const x of [(niches[0].to + niches[1].from) / 2, (niches[5].to + niches[6].from) / 2, (niches[9].to + niches[10].from) / 2]) {
    const high = CASE.foot + 6 * CASE.step;
    const it = group([x, 0, CASE.front + 0.72]); it.rotation.x = -Math.atan(0.6 / high);
    for (const s of [-1, 1]) it.add(piece(fine(block(0.06, high, 0.09, 0.012, 1), 0.9), wood('#C08A55', '#A06C3C', 'y', 2), [s * 0.24, high / 2, 0]));
    for (let r = 1; r < 13; r++) it.add(piece(block(0.46, 0.035, 0.1, 0.01, 1), wood('#C08A55', '#A06C3C', 'x', 2), [0, r * 0.31, 0]));
    world.add(it);
  }

  // At the door, an armchair to read, and its lamp.
  const chair = group([2.35, 0, -2.0]); chair.rotation.y = 0.5;
  const leather = plain('#A85B32', 0.45, { coat: 0.35 });
  chair.add(piece(fine(block(0.98, 0.34, 0.9, 0.1, 5), 0.2), leather, [0, 0.36, 0]), piece(fine(block(0.94, 0.95, 0.26, 0.12, 5), 0.2), leather, [0, 0.86, -0.4], [-0.14, 0, 0]));
  for (const s of [-1, 1]) chair.add(piece(fine(block(0.22, 0.5, 0.92, 0.1, 5), 0.2), leather, [s * 0.54, 0.5, 0]), piece(rod(0.03, 0.2, 10, 0.045), DARK, [s * 0.44, 0.1, 0.34]), piece(rod(0.03, 0.2, 10, 0.045), DARK, [s * 0.44, 0.1, -0.34]));
  world.add(chair);
  world.add(piece(pill(0.2, 0.04, 0.4, 28), BRASS, [1.45, 0, -2.5]), piece(rod(0.018, 1.9, 10), BRASS, [1.45, 0.97, -2.5]), piece(rod(0.3, 0.34, 32, 0.18), lamp('#FFE2B0', 1.3), [1.45, 2.0, -2.5]));
  lamps.push({ at: [1.6, 1.95, -2.0], color: '#FFD9A0', power: 6, radius: 0.25 });

  // The card index: one drawer for each repository, with its cards.
  const { columns, rows, w: dw, h: dh, z: dz } = DRAWER;
  const [cw, ch] = [columns * dw + 0.2, rows * dh + 0.16];
  const middle = drawerAt(0)[1] - ((rows - 1) * dh) / 2;
  world.add(piece(fine(block(cw, ch, 0.7, 0.03, 2), 0.3), DARK, [INDEX, middle, dz - 0.38]), piece(fine(block(cw + 0.16, 0.1, 0.86, 0.03, 3), 0.3), WALNUT, [INDEX, middle + ch / 2 + 0.04, dz - 0.33]), piece(fine(block(cw + 0.1, 0.1, 0.8, 0.03, 3), 0.3), WALNUT, [INDEX, middle - ch / 2 - 0.04, dz - 0.35]));
  for (const s of [-1, 1]) world.add(piece(fine(block(0.09, ch, 0.76, 0.02, 2), 0.3), UPRIGHT, [INDEX + s * (cw / 2), middle, dz - 0.36]));
  for (const s of [-1, 1]) for (const z of [dz - 0.06, dz - 0.62]) world.add(piece(rod(0.045, middle - ch / 2 - 0.06, 14, 0.065), UPRIGHT, [INDEX + s * (cw / 2 - 0.06), (middle - ch / 2 - 0.06) / 2, z]));
  const index = group([INDEX, 0, dz]); index.name = 'fichario'; index.userData.live = true;
  const face = wood('#9A6238', '#7A4826', 'x', 1.8, { rough: 0.4, coat: 0.3 });
  for (let i = 0; i < columns * rows; i++) {
    const [x, y] = drawerAt(i);
    const own = group([x, y, 0]);
    own.add(piece(fine(block(dw - 0.03, dh - 0.03, 0.045, 0.015, 2), 0.3), face), piece(hoop(0.045, 0.011, 20), BRASS, [0, -0.1, 0.04]), piece(ball(0.02, 10), BRASS, [0, -0.06, 0.03]));
    if (i < REPOS) {
      own.name = `gaveta${i}`; own.userData.joint = true;
      own.add(piece(block(0.32, 0.12, 0.014, 0.008, 1), BRASS, [0, 0.06, 0.024]), piece(block(0.285, 0.088, 0.012, 0.004, 1), CREAM, [0, 0.06, 0.029]), piece(block(0.17, 0.016, 0.004, 0.001, 1), DARK, [0, 0.06, 0.036]));
      own.add(piece(block(dw - 0.08, 0.03, 0.44, 0.005, 1), face, [0, -dh / 2 + 0.05, -0.24]), piece(block(dw - 0.14, dh - 0.12, 0.34, 0.01, 1), CREAM, [0, 0.0, -0.22]));
      for (const s of [-1, 1]) own.add(piece(block(0.016, dh - 0.12, 0.44, 0.004, 1), face, [s * (dw / 2 - 0.045), -0.02, -0.24]));
      index.add(own);
    } else { own.position.set(INDEX + x, y, dz); world.add(own); }
  }
  world.add(index);
  // On top of it, a few books and the lamp of who looks for something.
  let pile = middle + ch / 2 + 0.09;
  for (const [i, n] of [0.62, 0.55, 0.58].entries()) { world.add(piece(fine(block(n, 0.1, 0.42, 0.02, 2), 0.3), SPINES[i * 3], [INDEX + 1.0, pile + 0.05, dz - 0.34], [0, i * 0.16 - 0.1, 0]), piece(block(n - 0.03, 0.07, 0.43, 0.004, 1), CREAM, [INDEX + 1.01, pile + 0.05, dz - 0.335], [0, i * 0.16 - 0.1, 0])); pile += 0.1; }
  const desk = middle + ch / 2 + 0.09;
  world.add(piece(pill(0.13, 0.04, 0.4, 24), BRASS, [INDEX - 1.05, desk, dz - 0.34]), piece(rod(0.014, 0.42, 8), BRASS, [INDEX - 1.05, desk + 0.22, dz - 0.34]), piece(fine(turned([[0, 0.12], [0.1, 0.11], [0.2, 0.0], [0.18, 0.0], [0.09, 0.09], [0, 0.1]], 28), 0.2), plain('#1E6B52', 0.2, { coat: 1 }), [INDEX - 1.05, desk + 0.36, dz - 0.34], [0, 0, 0], [1.5, 1, 1]), piece(ball(0.05, 12), lamp('#FFE9C4', 3), [INDEX - 1.05, desk + 0.38, dz - 0.34]));
  lamps.push({ at: [INDEX + 0.1, 3.7, -0.7], color: '#FFE9CC', power: 14, radius: 0.45 });

  world.add(cable(cableOn(track, 0, L, 0.55)));
  world.add(dressed('gui-hoje', GUI.today, 'backpack').root);

  for (let x = 3; x < L; x += 8.3) lamps.push({ at: [x, 6.4, 1.4], color: '#FFEEDC', power: 13, radius: 1.3 });
  return {
    world, lamps,
    probes: { from: [0, 0.3, -1.2], to: [L, 3, 1.2], step: 1.4 },
    info: {
      name: 'loja',
      key: { from: [-3, 9, 7.5], to: [0, 0.8, -1.6], color: '#FFF1DC', power: 0.8, reach: 8.5, soft: 4 },
      rim: { from: [0.5, 0.6, -1], color: '#FFD49A', power: 1.1 },
      sky: { top: '#3A4A52', horizon: '#7A5A40', ground: '#4A2E1C', power: 0.42 },
      fog: { color: '#4A3524', from: 22, to: 64 },
      exposure: 1.0, bloom: 0.12, mirror: [20, 2.2, 2.4], shots: {},
    },
  };
};
