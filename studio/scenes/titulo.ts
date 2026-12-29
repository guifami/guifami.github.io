import { type BufferGeometry, Group, type Mesh, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { ARCH, JOURNEY, PLUG, PORTAL } from '../../src/app/domain/journey.ts';
import { LAST } from '../../src/world/acts/titulo.ts';
import { PALETTE } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { book, burning, vine } from '../cast/book.ts';
import { plug } from '../cast/instruments.ts';
import { plain } from '../cast/people.ts';
import { DUO, dressed } from '../cast/wardrobe.ts';
import { CABLE, Q, cable, cableOn, curtain, floor, lamp, metal, partition } from '../kit.ts';
import { NAME_BOX, ink, nameShapes } from '../lettering.ts';
import { fine, group, piece, rod, slab } from '../sculpt/shapes.ts';

/** What is drawn on the last two pages: a frame of gold, and the same plant as on the first ones. */
function ornaments(s: number, w: number): Mesh[] {
  const gold = { kind: 'metal', color: '#E6B450', rough: 0.35, metal: 0.6, glow: 0.05 } as const;
  const [x0, x1, y] = [0.3, 4.2, 3.35];
  const bar = (u: number, v: number, a: number, b: number) => piece(slab(new Shape([new Vector2(-a / 2, -b / 2), new Vector2(a / 2, -b / 2), new Vector2(a / 2, b / 2), new Vector2(-a / 2, b / 2)]), 0.02, 0.004, 1), gold, [s * (u - w / 2), v, 0.3 * Math.exp(-1.5 * u) + 0.075]);
  const plant = slab(ink(vine(), 0.025, 0.006), 0.024, 0.008, 1);
  plant.scale(1.5, 1.72, 1);
  return [bar(x0, 0, 0.05, y * 2), bar(x1, 0, 0.05, y * 2), bar((x0 + x1) / 2, y, x1 - x0, 0.05), bar((x0 + x1) / 2, -y, x1 - x0, 0.05),
    piece(plant, plain('#1F6E63', 0.5, { coat: 0.3 }), [s * (1.35 - w / 2), -2.7, 0.14]),
    ...[[-2.2, 0.3, 0], [-1.1, -0.72, 1], [0.4, 0.42, 0], [1.6, -0.6, 1]].map(([v, u, k]) => piece(rod(0.12, 0.05, 20), plain(k ? '#F39A1F' : '#E8452C', 0.4, { coat: 0.5 }), [s * (1.35 - w / 2) + u, v, 0.15], [Q, 0, 0]))];
}

/** The cover: at night, in front of an open book as tall as a house, with the way into the story cut through its pages. What is beyond stays a secret. */
export default (): Set3D => {
  const world = new Group();
  const { track } = JOURNEY.find((s) => s.id === 'titulo')!;
  const L = track.length;
  const { x: px, z: pz } = PORTAL;
  world.add(floor(-13, L, { kind: 'wood', color: '#8E5430', color2: '#5F3319', rough: 0.36, scale: 1.7, axis: 'x', coat: 0.4 }, { cell: 0.3, near: 6 }));

  // Outside: a curtain of night, and nothing on it.
  const night = plain('#131A40', 0.9);
  const velvet = curtain(px + 15, 12, { kind: 'cloth', color: '#182252', color2: '#10183A', rough: 0.92 }, 1.5);
  velvet.position.set((px - 15) / 2, 0, -6.2); world.add(velvet);
  // What is above and beside the book, so that nobody sees what is behind it.
  const way = Array.from({ length: 41 }, (_, i) => { const a = (i / 40) * Math.PI; return new Vector2(Math.cos(a) * (ARCH.half + 0.3), ARCH.spring + Math.sin(a) * (ARCH.rise + 0.3)); });
  const hide = new Shape([new Vector2(4.7, 0), new Vector2(4.7, 12), new Vector2(-4.7, 12), new Vector2(-4.7, 0), new Vector2(-ARCH.half - 0.3, 0), ...way.reverse(), new Vector2(ARCH.half + 0.3, 0)]);
  world.add(piece(fine(slab(hide, 0.08, 0.01, 1), 0.7), night, [px + 0.72, 0, pz], [0, -Q, 0]));

  // The way in.
  const tale = book(); tale.position.set(px, 0, pz); tale.rotation.y = -Q; world.add(tale);

  // The name, drawn by hand: gold that burns, on a dark edge. Each letter is loose, because all of them go into the book.
  const text = group([0, 0, 0]);
  text.name = 'nome'; text.userData.live = true;
  const [left, low, , high] = NAME_BOX;
  const layers = [nameShapes(0.15, 0.004), nameShapes(0.045, 0.004), nameShapes(0, 0.0022)];
  const shift = (g: BufferGeometry, x: number, y: number) => g.translate(-x, -y, 0);
  layers[2].forEach((shapes, i) => {
    const all = shapes.flatMap((s) => s.getPoints(1));
    const [x, y] = [0, 1].map((k) => { const v = all.map((p) => (k ? p.y : p.x)); return (Math.min(...v) + Math.max(...v)) / 2; });
    const one = group([x - left, y - low, 0]);
    one.name = `letra${i}`; one.userData.joint = true;
    one.add(piece(shift(slab(layers[0][i], 0.1, 0.03, 2), x, y), plain('#2A0A2B', 0.5), [0, 0, -0.16]));
    one.add(piece(shift(slab(layers[1][i], 0.2, 0.04, 2), x, y), plain('#8C1F2E', 0.35, { coat: 0.6 }), [0, 0, 0]));
    one.add(piece(burning(shift(slab(shapes, 0.09, 0.03, 3), x, y), low - y, high - y), lamp('#FFC93C', 0.55, { rough: 0.25, coat: 0.7 }), [0, 0, 0.13]));
    text.add(one);
  });
  world.add(text);

  // The cable comes along the floor. Its last stretch is a chain of short links, so that it goes with the plug to the book.
  world.add(cable([[-9, 0.05, 3.3], [-4, 0.05, 3.2], [-1.9, 0.05, 2.7], [-1.15, 0.05, 2.2], [-1.0, 0.05, 1.75]], 0.05));
  const loose = group([0, 0, 0]);
  loose.name = 'plug';
  loose.userData.live = true;
  const joint = (name: string, ...parts: (Mesh | Group)[]) => { const it = group([0, 0, 0], ...parts); it.name = name; it.userData.joint = true; loose.add(it); };
  joint('jack', plug(PLUG.k, plain(PALETTE.cable, 0.4)));
  for (let i = 0; i < PLUG.links; i++) joint(`link${i}`, piece(rod(0.05, 1, 10), CABLE, [0, 0, 0], [0, 0, -Q]));
  world.add(loose);
  // It comes out of the pages on the other side, and it is what one follows inside the book.
  world.add(cable([[px + 0.5, 0.5, pz - 2.5], [px + 0.9, 0.16, pz - 1.9], [px + 1.5, 0.05, pz - 1.0], [px + 2.3, 0.05, pz + 0.5], ...cableOn(track, px + 3.4, L, 0.5)]));

  // Inside, one is between the sheets: each one with its own way cut out, from the colour of fire to the colour of night.
  // Nothing of the story is told here. At the end there are two last pages, with a light behind them.
  const SHEETS = ['#FFDCA0', '#FFB45E', '#F5803A', '#E0503A', '#B5305A', '#74267A', '#40258A', '#252A78'];
  SHEETS.forEach((tone, i) => {
    const x = px + 1.55 + i * 1.32;
    const open = 2.0 - i * 0.055;
    const top = 3.75 - i * 0.1;
    // The side of who walks beside them stays open after the first ones, because the camera passes there.
    const both = i < 2;
    const wider = i ? 2.4 : 1.1;
    const cut: Vector2[] = [];
    const bumps = 5 + (i % 3);
    const n = 64;
    for (let k = 0; k <= n; k++) {
      const a = Math.PI * (1 - k / n);
      const wave = i % 2 ? Math.abs(Math.sin(a * bumps)) * 0.3 : (Math.sin(a * bumps * 1.5 + i) * 0.5 + 0.5) * 0.26;
      cut.push(new Vector2(Math.cos(a) * (open + 0.16 - wave * 0.8) + (both ? wider * (k / n) ** 2 : 0), 1.55 + Math.sin(a) * (top - 1.55 + 0.2 - wave)));
    }
    const shape = both
      ? new Shape([new Vector2(-4.4, 0), new Vector2(cut[0].x, 0), ...cut, new Vector2(cut[n].x, 0), new Vector2(4.8, 0), new Vector2(4.8, 9), new Vector2(-4.4, 9)])
      : new Shape([new Vector2(-4.4, 0), new Vector2(cut[0].x, 0), ...cut.slice(0, 40), ...Array.from({ length: 30 }, (_, k) => { const u = (k + 1) / 30; const from = cut[39]; return new Vector2(from.x + (5.4 - from.x) * u, from.y + 1.7 * u + Math.abs(Math.sin(u * 9.5 + i)) * 0.26 * Math.min(1, u * 5)); }), new Vector2(5.4, 9), new Vector2(-4.4, 9)]);
    world.add(piece(fine(slab(shape, 0.07, 0.02, 2), 0.32), plain(tone, 0.85, { soft: 0.5 }), [x, 0, pz], [0, -Q, 0]));
  });
  // Behind them, hills of paper, one in front of the other.
  world.add(piece(fine(new PlaneGeometry(L - px, 11), 0.6), plain('#1A1C52', 0.95), [(px + L) / 2, 5.5, -6.2]));
  for (const [i, [tone, base, z]] of ([['#3A2A86', 3.6, -5.9], ['#5B2C88', 2.5, -5.55], ['#8C3377', 1.5, -5.2]] as const).entries()) {
    const line = Array.from({ length: 60 }, (_, k) => { const x = px + 0.8 + ((L - px - 0.8) * k) / 59; return new Vector2(x, base + Math.sin(x * (0.8 + i * 0.3) + i * 2) * 0.42 + Math.sin(x * 2.1 + i) * 0.14); });
    world.add(piece(fine(slab(new Shape([new Vector2(px + 0.8, 0), new Vector2(L, 0), ...line.reverse()]), 0.06, 0.02, 1), 0.4), plain(tone, 0.9, { soft: 0.4 }), [0, 0, z]));
  }
  // The last two pages, that open for the two of them.
  for (const [name, s] of [['cortina-longe', -1], ['cortina-perto', 1]] as const) {
    const half = group([L - 0.5, 0, pz + s * LAST.gap]);
    half.name = name; half.userData.live = true;
    const w = s > 0 ? 7.2 : 4.6;
    const page = new PlaneGeometry(w, 7.4, 40, 8);
    const p = page.attributes['position'];
    for (let i = 0; i < p.count; i++) { const u = s * p.getX(i) + w / 2; p.setZ(i, 0.34 * Math.exp(-1.5 * u) + 0.05 * Math.sin(u * 1.3)); }
    page.computeVertexNormals();
    const sheet = group([0, 3.7, 0], piece(page, { ...plain('#F6E3BC', 0.85, { soft: 0.6 }), glow: 0.14 }), ...ornaments(s, w));
    // It looks to who comes, with its gutter in the middle.
    const turned = group([0, 0, s * (w / 2)], sheet); sheet.rotation.y = -Q;
    half.add(turned);
    world.add(half);
  }
  const light = group([L - 0.28, 0, pz]);
  light.name = 'luz'; light.userData.live = true;
  light.add(piece(new PlaneGeometry(1.5, 7.2).rotateY(-Q), lamp('#FFD08A', 2.6), [0, 3.6, 0]));
  world.add(light);
  // What gets through the gap: a blade on the floor.
  const blade = new Shape(); blade.moveTo(0, -0.1); blade.lineTo(-7.6, -0.34); blade.lineTo(-7.6, 0.34); blade.lineTo(0, 0.1); blade.closePath();
  world.add(piece(fine(new ShapeGeometry(blade).rotateX(-Q), 0.3), { kind: 'beam', color: '#FFC27A', glow: 0.55, scale: 1 / 7.6 }, [L - 0.5, 0.012, pz]));
  world.add(partition(L, -1, plain('#241046', 0.9)));

  world.add(dressed('gui-natal', DUO.natal.gui).root, dressed('rafa-natal', DUO.natal.rafa).root);
  return {
    world,
    lamps: [
      // What comes out of the book, over the pages, the floor and the backs of the two of them.
      { at: [px + 1.1, 3.4, pz], color: '#FFB45E', power: 13, radius: 0.9 }, { at: [px - 2.3, 3.4, pz], color: '#FFDCA6', power: 12, radius: 1.0 },
      { at: [px - 2.6, 5.0, pz - 3.0], color: '#FFE0AC', power: 7, radius: 1.0 }, { at: [px - 2.6, 5.0, pz + 3.4], color: '#FFE0AC', power: 7, radius: 1.0 },
      { at: [-3.2, 3.6, 2.6], color: '#FFEBD6', power: 16, radius: 0.9 }, { at: [-1.6, 4.6, -3.0], color: '#6F8CE0', power: 8, radius: 1.2 },
      // Between the sheets, each light has the colour of the one in front of it.
      { at: [px + 2.2, 3.0, pz - 0.3], color: '#FFC27A', power: 7, radius: 0.6 }, { at: [px + 3.6, 3.0, pz - 0.6], color: '#FF9A50', power: 7, radius: 0.6 },
      { at: [px + 5.0, 3.0, pz - 0.6], color: '#FF7048', power: 7, radius: 0.6 }, { at: [px + 6.3, 3.0, pz - 0.6], color: '#FF5C70', power: 7, radius: 0.6 },
      { at: [px + 7.7, 3.0, pz - 0.4], color: '#E0609A', power: 7, radius: 0.6 }, { at: [px + 9.2, 3.2, 0], color: '#A070E8', power: 8, radius: 0.8 }, { at: [px + 11, 4.6, 1.2], color: '#8A84F0', power: 8, radius: 1.0 },
      { at: [L - 1.0, 1.5, pz], color: '#FFB868', power: 5, radius: 0.35 }, { at: [L - 1.0, 3.2, pz], color: '#FFB868', power: 4, radius: 0.35 }, { at: [L - 2.4, 4.4, 2.2], color: '#FFCF9A', power: 7, radius: 0.8 },
    ],
    probes: { from: [-1.4, 0.2, -1.2], to: [L, 3, 1.2], step: 1.0 },
    info: {
      name: 'titulo',
      key: { from: [-7, 6.5, 7], to: [0, 0.8, -1.2], color: '#FFE4C4', power: 0.95, reach: 8.5, soft: 4 },
      rim: { from: [0.9, 0.45, -0.35], color: '#FFB648', power: 2.8 },
      sky: { top: '#2A3052', horizon: '#3B3A5C', ground: '#1A1626', power: 0.4 },
      fog: { color: '#1A1B34', from: 24, to: 66 },
      exposure: 1, bloom: 0.15, mirror: [-1, 2, 2.5], shots: {},
    },
  };
};
