import { type BufferGeometry, ExtrudeGeometry, Group, type Mesh, PlaneGeometry, Shape, Vector2 } from 'three';
import { PLUG } from '../../src/app/domain/journey.ts';
import { AVENUE, PANE, SIGN, TOWERS } from '../../src/world/acts/avenida.ts';
import type { Look } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { plug } from '../cast/instruments.ts';
import { plain } from '../cast/people.ts';
import { Q, lamp, metal } from '../kit.ts';
import { LETTERS, NAME } from '../lettering.ts';
import { ball, block, dice, fine, group, hoop, piece, rod, slab } from '../sculpt/shapes.ts';

/** The colours of the first page: the blue of an evening, and the green of clear water. */
export const TONES = { night: '#071826', deep: '#0C2536', steel: '#1B3A4F', aqua: '#3ED6C4', foam: '#EAF6F6' } as const;
const AQUA = lamp('#3FD9CB', 1.15);
/** The cable of the first page is of the colour of its light. */
export const AQUA_CABLE: Look = { ...plain('#27A89D', 0.36), coat: 0.5 };

/** A letter with its edge pushed out, for the light behind it. */
const wider = (shapes: Shape[], out: number, depth: number): BufferGeometry => {
  const it = new ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: 0.004, bevelSize: out, bevelOffset: 0, bevelSegments: 2, curveSegments: 6 });
  it.deleteAttribute('uv');
  return it;
};

/** The sign with the name, seen from its front: its zero is at the foot of its left side. */
export function sign(k: number, { depth = 0.15 } = {}): { body: Group; lights: { letters: Mesh[]; beam: Mesh } } {
  const body = new Group();
  const foam = { ...plain(TONES.foam, 0.32), coat: 0.5 };
  const side = metal('#8FA6B2', 0.32);
  const lights: Mesh[] = [];
  const beamY = (NAME.beam.y + NAME.beam.h / 2) * k;
  for (const { shapes, x, y } of LETTERS) {
    const face = slab(shapes, depth / k, 0.02, 2, 8);
    face.scale(k, k, k);
    body.add(piece(face, foam, [x * k, y * k, depth / 2]));
    const back = wider(shapes, 0.032, 0.02);
    back.scale(k, k, k);
    lights.push(piece(back, AQUA, [x * k, y * k, -0.035 * k]));
  }
  // The beam that carries the first line.
  body.add(piece(fine(block(NAME.width * k + 0.3, NAME.beam.h * k, depth * 1.3, 0.012, 2), 0.5), side, [(NAME.width * k) / 2 - 0.1, beamY, depth / 2]));
  const beam = piece(fine(block(NAME.width * k, 0.018, 0.02, 0.006, 1), 0.6), AQUA, [(NAME.width * k) / 2, beamY - (NAME.beam.h * k) / 2 - 0.012, depth * 1.1]);
  return { body, lights: { letters: lights, beam } };
}

/** A tower of dark glass between thin fins. Its windows are lit by the page. */
function tower(w: number, h: number, d: number, seed: number, near: boolean): Group {
  const it = group();
  const glass: Look = { ...plain(['#255670', '#204C66', '#2A5C76'][Math.floor(seed * 3)], 0.34), coat: 0.35 };
  const fin = plain('#2B4C60', 0.4);
  const cell = near ? 0.9 : 2.4;
  it.add(piece(fine(block(w, h, d, 0.04, 1), cell), glass, [0, h / 2, 0]), piece(fine(block(w + 0.1, 0.16, d + 0.1, 0.03, 1), 1.6), fin, [0, h + 0.06, 0]));
  if (!near) return it;
  it.add(piece(fine(block(w + 0.06, 0.34, d + 0.06, 0.03, 1), 1.2), plain('#1D3C4F', 0.5), [0, 0.17, 0]));
  // Fins on the front of the avenue and on the one that looks to who comes.
  const n = Math.round(w / 0.84);
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) it.add(piece(fine(block(0.045, h, 0.08, 0.01, 1), 2.4), fin, [-w / 2 + 0.03 + ((w - 0.06) * i) / n, h / 2, s * (d / 2 + 0.03)]));
  const m = Math.round(d / 0.84);
  for (let i = 0; i <= m; i++) it.add(piece(fine(block(0.08, h, 0.045, 0.01, 1), 2.4), fin, [-w / 2 - 0.03, h / 2, -d / 2 + 0.03 + ((d - 0.06) * i) / m]));
  // Something thin on the roof of the tallest ones.
  if (h > 11) it.add(piece(rod(0.03, 2.2, 8, 0.012), metal('#8FA6B2'), [w * 0.2, h + 1.1, 0]), piece(ball(0.05, 10), lamp('#46E3D2', 4, { react: 'kick' }), [w * 0.2, h + 2.2, 0]));
  return it;
}

/** The cover: a square at the blue hour, the name as the sign of an office, and an avenue of towers that ends at one small house. */
export default (): Set3D => {
  const world = new Group();
  const L = AVENUE;
  const rnd = dice(5);
  // Dark stone, polished: fine near the sign, and with bigger faces far away.
  const stone: Look = { ...plain('#0E2838', 0.24), coat: 0.9 };
  const ground = (x0: number, x1: number, z0: number, z1: number, cell: number) => world.add(piece(fine(new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Q), cell), stone, [(x0 + x1) / 2, 0, (z0 + z1) / 2]));
  ground(-14, 3, -9, 7, 0.32); ground(3, L + 0.5, -5.6, 5.6, 0.5);
  ground(-34, -14, -26, 26, 1.6); ground(-14, 3, -26, -9, 1.2); ground(-14, 3, 7, 26, 1.2); ground(3, L + 0.5, -26, -5.6, 1.6); ground(3, L + 0.5, 5.6, 26, 1.6);

  // The city.
  for (const { x, z, w, d, h, seed, near } of TOWERS) { const it = tower(w, h, d, seed, near); it.position.set(x, 0, z); world.add(it); }

  // The sign, on a low base with a step, and a post on its right with the socket.
  const { left, width, foot } = SIGN;
  const k = width / NAME.width;
  const { body, lights } = sign(k);
  const turned = (it: Group) => { it.position.set(0.13, foot, left); it.rotation.y = -Q; return it; };
  world.add(turned(body));
  const base = plain('#16384B', 0.34, { coat: 0.6 });
  const steel = metal('#8FA6B2', 0.32);
  // Under the second line there is a base. Beside it the avenue goes through.
  const second = NAME.second * k;
  world.add(piece(fine(block(0.95, foot, second + 0.55, 0.04, 2), 0.3), base, [0, foot / 2, left + second / 2]), piece(fine(block(0.03, 0.025, second + 0.4, 0.006, 1), 0.5), lamp('#46E3D2', 1.5), [-0.49, foot * 0.4, left + second / 2]));
  const beam = foot + (NAME.beam.y + NAME.beam.h / 2) * k;
  world.add(piece(rod(0.055, beam - 0.02, 20), steel, [0.05, beam / 2, left - 0.13]));
  const [, , postZ] = PLUG.socket;
  world.add(piece(fine(block(0.72, beam + 0.12, 0.92, 0.05, 3), 0.2), base, [0, (beam + 0.12) / 2, postZ]), piece(fine(block(0.025, beam - 0.3, 0.025, 0.006, 1), 0.5), lamp('#46E3D2', 1.2), [-0.35, beam / 2, postZ - 0.45]));
  // The beam goes from the first letter to the post.
  const gap = postZ - 0.4 - (left + width);
  if (gap > 0) world.add(piece(fine(block(0.33, NAME.beam.h * k, gap + 0.1, 0.012, 2), 0.4), steel, [0, beam, left + width + gap / 2]));
  const [sx, sy, sz] = PLUG.socket;
  const washer = new Shape(); washer.absarc(0, 0, 0.3, 0, Math.PI * 2); const hole = new Shape(); hole.absarc(0, 0, 0.11, 0, Math.PI * 2); washer.holes.push(hole);
  const socket = group([sx, sy, sz]); socket.rotation.y = -Q;
  socket.add(piece(slab(washer, 0.07, 0.02, 3, 32), metal('#C9D6DC', 0.2), [0, 0, 0.02]), piece(hoop(0.36, 0.018, 60), lamp('#46E3D2', 3.4, { react: 'kick' }), [0, 0, 0.02]), piece(rod(0.12, 0.02, 24), plain('#03090E', 0.8), [0, 0, 0.0], [Q, 0, 0]));
  world.add(socket);
  // The lights of the letters wait for the plug.
  const glow = group([0.13, foot, left]); glow.name = 'brilho'; glow.userData.live = true; glow.rotation.y = -Q;
  lights.letters.forEach((it, i) => { const one = group([it.position.x, it.position.y, it.position.z]); it.position.set(0, 0, 0); one.name = `letra${i}`; one.userData.joint = true; one.add(it); glow.add(one); });
  const strip = group([lights.beam.position.x, lights.beam.position.y, lights.beam.position.z]); lights.beam.position.set(0, 0, 0); strip.name = 'viga'; strip.userData.joint = true; strip.add(lights.beam); glow.add(strip);
  world.add(glow);

  // Low hedges and a few round trees, dark in the evening, on both sides of the avenue.
  const leaf = plain('#1F5A58', 0.95, { soft: 0.9 });
  for (let x = 6.5; x < L - 5; x += 5.6) for (const s of [-1, 1]) {
    const z = s * (3.35 + rnd() * 0.15);
    world.add(piece(fine(block(1.0, 0.32, 1.0, 0.05, 2), 0.5), plain('#24485B', 0.5), [x, 0.16, z]), piece(rod(0.04, 1.0, 8), plain('#2C3E44', 0.8), [x, 0.75, z]), piece(ball(0.52, 18), leaf, [x, 1.5, z], [0, Math.PI, 0]), piece(ball(0.36, 14), leaf, [x + 0.2, 1.95, z + 0.05], [0, Math.PI, 0]));
  }

  // The house where the avenue ends: small, low, and the only one with a warm light.
  const wallLook = plain('#2F5468', 0.7);
  const white = plain('#DCE9EC', 0.5);
  const [hw, hh, peak] = [3.1, 3.5, 5.4];
  const { y, w, h } = PANE;
  const gable = new Shape([new Vector2(-hw, 0), new Vector2(hw, 0), new Vector2(hw, hh), new Vector2(0, peak), new Vector2(-hw, hh)]);
  gable.holes.push(new Shape([new Vector2(-w / 2, y - h / 2), new Vector2(w / 2, y - h / 2), new Vector2(w / 2, y + h / 2), new Vector2(-w / 2, y + h / 2)]));
  const house = group([L - 0.32, 0, 0]); house.rotation.y = -Q;
  house.add(piece(fine(slab(gable, 0.24, 0.015, 1), 0.3), wallLook));
  for (let v = 0.35; v < hh; v += 0.32) house.add(piece(block(hw * 2 + 0.02, 0.018, 0.02, 0.004, 1), plain('#25485B', 0.8), [0, v, 0.12]));
  // The boards must not cross the window.
  house.children.slice(1).forEach((it) => { const v = it.position.y; if (Math.abs(v - y) < h / 2) { it.scale.x = (hw - w / 2) / (2 * hw); it.position.x = -(hw + w / 2) / 2; const twin = (it as Mesh).clone(); twin.userData = { ...it.userData }; twin.position.x *= -1; house.add(twin); } });
  for (const [px, py, a, b] of [[0, y + h / 2 + 0.05, w + 0.3, 0.12], [0, y - h / 2 - 0.05, w + 0.44, 0.12], [-w / 2 - 0.05, y, 0.12, h], [w / 2 + 0.05, y, 0.12, h]] as const) house.add(piece(block(a, b, 0.32, 0.015, 2), white, [px, py, 0.04]));
  // The roof comes out over the front.
  const slope = Math.atan2(peak - hh, hw);
  for (const s of [-1, 1]) house.add(piece(fine(block(Math.hypot(hw, peak - hh) + 0.5, 0.12, 0.75, 0.03, 2), 0.4), plain('#17384A', 0.6), [s * (hw / 2 + 0.08), (hh + peak) / 2 + 0.04, 0.16], [0, 0, -s * slope]));
  house.add(piece(fine(block(0.5, 1.5, 0.5, 0.03, 2), 0.4), plain('#3A6074', 0.8), [1.7, peak - 0.1, -0.3]));
  for (const s of [-1, 1]) house.add(piece(fine(block(1.7, 0.5, 0.5, 0.16, 4), 0.25), leaf, [s * 2.0, 0.25, 0.55]));
  world.add(house);
  // The blind, with the light of the room on it.
  const blind = group([L - 0.36, y + h / 2, 0]); blind.name = 'persiana'; blind.userData.live = true; blind.rotation.y = -Q;
  const cloth = group([0, 0, 0], piece(new PlaneGeometry(w, h + 0.06).translate(0, -(h + 0.06) / 2, 0), lamp('#FFC98A', 1.25))); cloth.name = 'pano'; cloth.userData.joint = true;
  const bar = group([0, -h - 0.06, 0], piece(rod(0.022, w, 10), white, [0, 0, 0], [0, 0, Q])); bar.name = 'vara'; bar.userData.joint = true;
  blind.add(cloth, bar);
  world.add(blind);
  // The plug and its cable, a chain of short links that follows it.
  const loose = group([0, 0, 0]);
  loose.name = 'plug'; loose.userData.live = true;
  const joint = (name: string, ...parts: (Mesh | Group)[]) => { const it = group([0, 0, 0], ...parts); it.name = name; it.userData.joint = true; loose.add(it); };
  joint('jack', plug(PLUG.k, plain('#27A89D', 0.4)));
  for (let i = 0; i < PLUG.links; i++) joint(`link${i}`, piece(rod(0.075, 1, 12), AQUA_CABLE, [0, 0, 0], [0, 0, -Q]));
  world.add(loose);
  return {
    world,
    lamps: [
      // The light behind the letters, on the stone in front of the sign and behind it.
      { at: [0.9, 1.4, -4.6], color: '#8FEFE4', power: 5, radius: 0.7 }, { at: [0.9, 1.6, 1.0], color: '#8FEFE4', power: 4, radius: 0.7 },
      { at: [-1.8, 1.4, 3.1], color: '#DFF6F6', power: 3, radius: 0.4 },
      // Cold light from above, for the letters themselves.
      { at: [-6.5, 5.6, -3.4], color: '#F1F8FF', power: 40, radius: 1.6 }, { at: [-7.5, 5, 3], color: '#E4F1FF', power: 26, radius: 1.6 },
      // Along the avenue.
      ...[7, 13.5, 20, 26.5].flatMap((x) => [{ at: [x, 3.2, 0] as [number, number, number], color: '#BFE6F2', power: 9, radius: 0.9 }]),
      ...[4, 12, 21, 30].flatMap((x) => [-1, 1].map((s) => ({ at: [x, 9, s * 4.4] as [number, number, number], color: '#86B7DC', power: 18, radius: 1.8 }))),
      // The house.
      { at: [L - 1.3, 1.7, 0], color: '#FFC98A', power: 7, radius: 0.5 }, { at: [L - 3.2, 4.6, 0], color: '#CFE8FF', power: 7, radius: 0.8 },
    ],
    probes: { from: [-13, 0.1, -7], to: [2, 3.1, 8], step: 1.5 },
    info: {
      name: 'titulo',
      key: { from: [-9, 7, 7], to: [0, 0.8, -1.5], color: '#D6ECFF', power: 0.5, reach: 9, soft: 5 },
      rim: { from: [0.8, 0.5, -0.3], color: '#BFF3EC', power: 1.2 },
      sky: { top: '#0B2440', horizon: '#6FA9BE', ground: '#12283A', power: 0.5, seen: 0.5 },
      fog: { color: '#2C5C78', from: 24, to: 130 },
      exposure: 1, bloom: 0.09, mirror: [-6, 1.6, 0], shots: {},
    },
  };
};
