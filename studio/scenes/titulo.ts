import { BufferAttribute, BufferGeometry, type Color, ExtrudeGeometry, Group, type Mesh, PlaneGeometry, Shape, ShapeGeometry, Vector2 } from 'three';
import { PLUG } from '../../src/app/domain/journey.ts';
import { AVENUE, PANE, POSTS, SIGN, TOWERS, TREES } from '../../src/world/acts/avenida.ts';
import type { Look } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { plain } from '../cast/people.ts';
import { Q, lamp, metal } from '../kit.ts';
import { LETTERS, NAME, NEAR_LETTERS } from '../lettering.ts';
import { ball, block, crease, fine, group, hoop, painted, piece, rod, slab, turned as lathe } from '../sculpt/shapes.ts';

/** The colours of the first page: the blue of an evening, and the green of clear water. */
export const TONES = { night: '#071826', deep: '#0C2536', steel: '#1B3A4F', aqua: '#3ED6C4', foam: '#EAF6F6' } as const;
const AQUA = lamp('#3FD9CB', 1.15);
/** A letter with its edge pushed out, for the light behind it. */
const wider = (shapes: Shape[], out: number, depth: number): BufferGeometry => {
  const it = new ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: 0.004, bevelSize: out, bevelOffset: 0, bevelSegments: 2, curveSegments: 6 });
  it.deleteAttribute('uv');
  return it;
};

/** The front of a solid, and the rest of it. */
function split(g: BufferGeometry): [front: BufferGeometry, rest: BufferGeometry] {
  const { position: p, normal: n } = g.attributes;
  const index = g.index!.array;
  const [a, b]: number[][] = [[], []];
  for (let i = 0; i < index.length; i += 3) (index.length && Math.min(n.getZ(index[i]), n.getZ(index[i + 1]), n.getZ(index[i + 2])) > 0.98 ? a : b).push(index[i], index[i + 1], index[i + 2]);
  return [a, b].map((part) => {
    const it = new BufferGeometry();
    const [ps, ns]: number[][] = [[], []];
    for (const v of part) { ps.push(p.getX(v), p.getY(v), p.getZ(v)); ns.push(n.getX(v), n.getY(v), n.getZ(v)); }
    it.setAttribute('position', new BufferAttribute(new Float32Array(ps), 3));
    it.setAttribute('normal', new BufferAttribute(new Float32Array(ns), 3));
    return it;
  }) as [BufferGeometry, BufferGeometry];
}
/** The face of a letter with light inside it: stronger in the middle of each stroke, and greener at its edge. */
function skin(shapes: Shape[]): BufferGeometry {
  const rims = shapes.flatMap((s) => [s, ...s.holes].map((path) => path.getPoints(1)));
  const away = (x: number, y: number): number => {
    let least = Infinity;
    for (const rim of rims) for (let i = 0; i < rim.length; i++) {
      const [a, b] = [rim[i], rim[(i + 1) % rim.length]];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const l = dx * dx + dy * dy;
      const t = l ? Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / l)) : 0;
      least = Math.min(least, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
    }
    return least;
  };
  return painted(fine(new ShapeGeometry(shapes, 1), 0.034), (x, y, _z, _i, out: Color) => { const t = Math.min(1, away(x, y) / 0.1); return out.setRGB(0.6 + 0.4 * t, 0.93 + 0.07 * t, 0.92 + 0.08 * t); });
}

/** The sign with the name, seen from its front: its zero is at the foot of its left side. */
export function sign(k: number, { depth = 0.15, letters = LETTERS } = {}): { body: Group; lights: { letters: Mesh[]; beam: Mesh } } {
  const body = new Group();
  const foam = { ...plain(TONES.foam, 0.32), coat: 0.5 };
  const side = metal('#8FA6B2', 0.32);
  const lights: Mesh[] = [];
  const beamY = (NAME.beam.y + NAME.beam.h / 2) * k;
  for (const { shapes, x, y } of letters) {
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

/** The plug of the first page, seen from very near: tip, ring, sleeve, a shell with a grip that does not slip, and a boot of rubber. It lies along +X. */
function connector(k: number): Group {
  const it = group();
  const [gold, chrome, dark] = [metal('#E8BC62', 0.16), metal('#D3DEE4', 0.16), plain('#0B1218', 0.45)];
  const round = (profile: [number, number][], look: Look, sides = 40) => {
    const up = profile.at(-1)![1] > profile[0][1] ? profile : [...profile].reverse();
    it.add(piece(crease(lathe(up.map(([r, x]) => [r * k, x * k]), sides), 0.5), look, [0, 0, 0], [0, 0, -Q]));
  };
  round([[0, 0.3], [0.075, 0.3], [0.075, 0.765]], gold, 32);
  round([[0.0755, 0.765], [0.0785, 0.768], [0.0785, 0.797], [0.0755, 0.8]], dark, 32);
  round([[0.073, 0.8], [0.075, 0.806], [0.073, 0.815], [0.055, 0.845], [0.054, 0.862], [0.07, 0.892], [0.0755, 0.912], [0.07, 0.935], [0.04, 0.985], [0.026, 1.0], [0.012, 1.007], [0, 1.009]], gold, 32);
  // The shell, with two thin grooves.
  round([[0.076, 0.36], [0.128, 0.36], [0.143, 0.352], [0.15, 0.335], [0.1535, 0.2], [0.149, 0.194], [0.149, 0.184], [0.154, 0.178], [0.156, 0.15], [0.1515, 0.144], [0.1515, 0.134], [0.1565, 0.128], [0.162, -0.13], [0.157, -0.137], [0.157, -0.15], [0.163, -0.157]], chrome, 48);
  round([[0.161, -0.157], [0.161, -0.345]], metal('#93A5AF', 0.3), 48);
  for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; it.add(piece(block(0.186 * k, 0.012 * k, 0.012 * k, 0.003 * k, 1), chrome, [-0.251 * k, Math.cos(a) * 0.163 * k, Math.sin(a) * 0.163 * k], [-a, 0, 0])); }
  round([[0.163, -0.345], [0.17, -0.352], [0.17, -0.385], [0.16, -0.4], [0.128, -0.4]], chrome, 48);
  const boot = plain('#16252E', 0.62);
  round([[0.127, -0.398], ...Array.from({ length: 6 }, (_, i): [number, number][] => { const [x, r] = [-0.41 - i * 0.062, 0.122 - i * 0.005]; return [[r, x], [r, x - 0.036], [r - 0.014, x - 0.042], [r - 0.014, x - 0.056]]; }).flat(), [0.094, -0.79], [0.08, -0.8]], boot, 32);
  return it;
}

/** The body of a tower, with thin fins of metal. Its glass is made on the page. */
function tower(w: number, h: number, d: number, near: boolean): Group {
  const it = group();
  // With this glow, that nobody sees, they do not stop the light that comes from the end of the avenue.
  const dark: Look = { ...plain('#10273A', 0.5), glow: 1e-6 };
  const fin: Look = { ...metal('#7F9BAA', 0.36), glow: 1e-6 };
  it.add(piece(fine(block(w, h, d, 0.02, 1), 5), dark, [0, h / 2, 0]), piece(fine(block(w + 0.1, 0.2, d + 0.1, 0.03, 1), 2.4), dark, [0, h + 0.08, 0]));
  if (!near) return it;
  it.add(piece(fine(block(w + 0.08, 0.34, d + 0.08, 0.03, 1), 1.2), plain('#1D3C4F', 0.5), [0, 0.17, 0]));
  // On the front of the avenue and on the one that looks to who comes.
  const n = Math.round(w / 0.84);
  for (let i = 0; i <= n; i++) it.add(piece(fine(block(0.03, h, 0.1, 0.008, 1), 3), fin, [-w / 2 + 0.03 + ((w - 0.06) * i) / n, h / 2, d / 2 + 0.07]));
  const m = Math.round(d / 0.84);
  for (let i = 0; i <= m; i++) it.add(piece(fine(block(0.1, h, 0.03, 0.008, 1), 3), fin, [-w / 2 - 0.07, h / 2, -d / 2 + 0.03 + ((d - 0.06) * i) / m]));
  // Something thin on the roof of the tallest ones.
  if (h > 11) it.add(piece(rod(0.03, 2.2, 8, 0.012), metal('#8FA6B2'), [w * 0.2, h + 1.1, 0]), piece(ball(0.05, 10), lamp('#46E3D2', 4, { react: 'kick' }), [w * 0.2, h + 2.2, 0]));
  return it;
}

/** The cover: a square at the blue hour, the name as the sign of an office, and an avenue of towers that ends at one small house. */
export default (): Set3D => {
  const world = new Group();
  const L = AVENUE;
  // Dark stone: fine near the sign, and with bigger faces far away. The water on it, and what the water shows, are made on the page.
  const stone = plain('#112B3B', 0.34);
  const ground = (x0: number, x1: number, z0: number, z1: number, cell: number) => world.add(piece(fine(new PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Q), cell), stone, [(x0 + x1) / 2, 0, (z0 + z1) / 2]));
  ground(-14, 3, -9, 7, 0.32); ground(3, L + 0.5, -5.6, 5.6, 0.5);
  ground(-34, -14, -26, 26, 1.6); ground(-14, 3, -26, -9, 1.2); ground(-14, 3, 7, 26, 1.2); ground(3, L + 0.5, -26, -5.6, 1.6); ground(3, L + 0.5, 5.6, 26, 1.6);

  // The city.
  for (const { x, z, w, d, h, near } of TOWERS) { const it = tower(w, h, d, near); it.position.set(x, 0, z); if (z > 0) it.scale.z = -1; world.add(it); }

  // The sign, on a low base with a step, and a post on its right with the socket.
  const { left, width, foot } = SIGN;
  const k = width / NAME.width;
  const { body, lights } = sign(k, { letters: NEAR_LETTERS });
  // Here one gets near: the faces are of satin acrylic, and what goes around them is of metal.
  const [satin, edge] = [{ ...plain('#DDE9EC', 0.2), coat: 0.55 }, metal('#B9C9D2', 0.24)];
  for (const it of body.children.slice(0, LETTERS.length) as Mesh[]) { const [front, rest] = split(it.geometry); const twin = piece(rest, edge, [it.position.x, it.position.y, it.position.z]); it.geometry = fine(front, 0.18); it.userData.look = satin; body.add(twin); }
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
  const socket = group([sx, sy, sz]); socket.rotation.y = -Q;
  // A plate, a nut and a deep hole with its contact, all of them turned.
  const spun = (profile: [number, number][], look: Look, sides = 72) => socket.add(piece(fine(crease(lathe(profile, sides), 0.5), 0.12), look, [0, 0, 0], [Q, 0, 0]));
  const [ring, nut] = [metal('#C9D6DC', 0.22), metal('#E3EBEF', 0.16)];
  spun([[0.315, -0.01], [0.315, 0.022], [0.305, 0.032], [0.262, 0.032], [0.256, 0.026], [0.25, 0.026], [0.244, 0.032], [0.2, 0.032], [0.19, 0.026], [0.13, 0.026]], ring);
  spun([[0.186, 0.02], [0.186, 0.07], [0.176, 0.082], [0.128, 0.084], [0.112, 0.07], [0.108, 0.02], [0.108, -0.02]], nut, 48);
  spun([[0.11, -0.02], [0, -0.02]], plain('#03090E', 0.8), 24);
  for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; socket.add(piece(block(0.009, 0.012, 0.046, 0.003, 1), nut, [Math.cos(a) * 0.187, Math.sin(a) * 0.187, 0.045], [0, 0, a])); }
  for (const a of [0.8, 2.37, 3.94, 5.51]) socket.add(piece(rod(0.017, 0.012, 14), nut, [Math.cos(a) * 0.224, Math.sin(a) * 0.224, 0.032], [Q, 0, 0]));
  socket.add(piece(hoop(0.36, 0.018, 72), lamp('#46E3D2', 3.4, { react: 'kick' }), [0, 0, 0.02]));
  world.add(socket);
  // The lights of the letters wait for the plug.
  const glow = group([0.13, foot, left]); glow.name = 'brilho'; glow.userData.live = true; glow.rotation.y = -Q;
  NEAR_LETTERS.forEach(({ shapes, x, y }, i) => { const one = group([x * k, y * k, 0.152], piece(skin(shapes), lamp('#FFFFFF', 0.95), [0, 0, 0], [0, 0, 0], k)); one.name = `letra${i}`; one.userData.joint = true; glow.add(one); });
  const strip = group([lights.beam.position.x, lights.beam.position.y, lights.beam.position.z]); lights.beam.position.set(0, 0, 0); strip.name = 'viga'; strip.userData.joint = true; strip.add(lights.beam); glow.add(strip);
  world.add(glow);

  // The trees stand in low boxes. Their leaves are made on the page.
  const bark = plain('#2A3F45', 0.85);
  for (const { x, z, size } of TREES) world.add(
    piece(fine(block(0.95, 0.3, 0.95, 0.03, 2), 0.4), plain('#1F4052', 0.42, { coat: 0.4 }), [x, 0.15, z]), piece(block(0.83, 0.02, 0.83, 0.01, 1), plain('#0F2226', 0.9), [x, 0.3, z]),
    piece(rod(0.045 * size, 1.5 * size, 10, 0.024 * size), bark, [x, 0.75 * size, z]), ...[0, 2.1, 4.2].map((a) => piece(rod(0.02 * size, 0.6 * size, 7, 0.01 * size), bark, [x + Math.cos(a) * 0.15 * size, 1.55 * size, z + Math.sin(a) * 0.15 * size], [Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62])),
  );
  // Two rows of thin lights, that come on until the house.
  const rows = group([0, 0, 0]); rows.name = 'postes'; rows.userData.live = true;
  for (let i = 0; i < POSTS.count; i++) {
    const x = POSTS.from + i * POSTS.step;
    const both = group([x - 0.075, 0.12, 0]); both.name = `luz${i}`; both.userData.joint = true;
    for (const s of [-1, 1]) {
      world.add(piece(fine(block(0.12, POSTS.h, 0.075, 0.012, 2), 0.5), metal('#5F7886', 0.34), [x, POSTS.h / 2, s * POSTS.z]), piece(block(0.3, 0.03, 0.26, 0.01, 1), metal('#5F7886', 0.34), [x, 0.015, s * POSTS.z]));
      both.add(piece(block(0.03, POSTS.h - 0.2, 0.034, 0.008, 1).translate(0, (POSTS.h - 0.2) / 2, 0), lamp('#A5F5EA', 2.6), [0, 0, s * POSTS.z]));
    }
    rows.add(both);
  }
  world.add(rows);

  // The house where the avenue ends: small, low, and the only one with a warm light.
  const wallLook = plain('#2A4C60', 0.7);
  const white = plain('#DCE9EC', 0.5);
  const [hw, hh, peak] = [3.1, 3.5, 5.4];
  const { y, w, h } = PANE;
  const gable = new Shape([new Vector2(-hw, 0), new Vector2(hw, 0), new Vector2(hw, hh), new Vector2(0, peak), new Vector2(-hw, hh)]);
  gable.holes.push(new Shape([new Vector2(-w / 2, y - h / 2), new Vector2(w / 2, y - h / 2), new Vector2(w / 2, y + h / 2), new Vector2(-w / 2, y + h / 2)]));
  const house = group([L - 0.32, 0, 0]); house.rotation.y = -Q;
  house.add(piece(fine(slab(gable, 0.24, 0.015, 1), 0.3), wallLook));
  for (let v = 0.35; v < hh; v += 0.32) house.add(piece(block(hw * 2 + 0.02, 0.018, 0.02, 0.004, 1), plain('#25485B', 0.8), [0, v, 0.12]));
  for (let v = hh + 0.05; v < peak - 0.2; v += 0.32) house.add(piece(block((hw * 2 * (peak - v)) / (peak - hh) - 0.12, 0.018, 0.02, 0.004, 1), plain('#25485B', 0.8), [0, v, 0.12]));
  // The boards must not cross the window.
  house.children.slice(1).forEach((it) => { const v = it.position.y; if (Math.abs(v - y) < h / 2) { it.scale.x = (hw - w / 2) / (2 * hw); it.position.x = -(hw + w / 2) / 2; const twin = (it as Mesh).clone(); twin.userData = { ...it.userData }; twin.position.x *= -1; house.add(twin); } });
  for (const [px, py, a, b] of [[0, y + h / 2 + 0.05, w + 0.3, 0.12], [0, y - h / 2 - 0.05, w + 0.44, 0.12], [-w / 2 - 0.05, y, 0.12, h], [w / 2 + 0.05, y, 0.12, h]] as const) house.add(piece(block(a, b, 0.32, 0.015, 2), white, [px, py, 0.04]));
  // The roof comes out over the front.
  const slope = Math.atan2(peak - hh, hw);
  for (const s of [-1, 1]) house.add(piece(fine(block(Math.hypot(hw, peak - hh) + 0.5, 0.12, 0.75, 0.03, 2), 0.4), plain('#17384A', 0.6), [s * (hw / 2 + 0.08), (hh + peak) / 2 + 0.04, 0.16], [0, 0, -s * slope]));
  house.add(piece(block(0.34, 0.13, 0.78, 0.04, 3), plain('#17384A', 0.6), [0, peak + 0.13, 0.16]));
  house.add(piece(fine(block(0.5, 1.5, 0.5, 0.03, 2), 0.4), plain('#2C5064', 0.8), [1.7, peak - 0.1, -0.3]), piece(block(0.6, 0.1, 0.6, 0.02, 2), plain('#1E4054', 0.7), [1.7, peak + 0.66, -0.3]));
  for (const s of [-1, 1]) house.add(piece(fine(block(1.7, 0.5, 0.5, 0.16, 4), 0.25), plain('#0F2E33', 0.95), [s * 2.0, 0.25, 0.6]));
  world.add(house);
  // The bar of the blind. Its cloth is made on the page, with the light of the room and who is in it.
  const blind = group([L - 0.36, y + h / 2, 0]); blind.name = 'persiana'; blind.userData.live = true; blind.rotation.y = -Q;
  const bar = group([0, -h - 0.06, 0], piece(rod(0.022, w, 10), white, [0, 0, 0], [0, 0, Q])); bar.name = 'vara'; bar.userData.joint = true;
  blind.add(bar);
  world.add(blind);
  // The plug. Its cable is made on the page.
  const loose = group([0, 0, 0]);
  loose.name = 'plug'; loose.userData.live = true;
  const joint = (name: string, ...parts: (Mesh | Group)[]) => { const it = group([0, 0, 0], ...parts); it.name = name; it.userData.joint = true; loose.add(it); };
  joint('jack', connector(PLUG.k));
  world.add(loose);
  return {
    world,
    lamps: [
      // What the two lines of light leave on what is near them.
      ...[-6, -4.4, -2.8, -1.2, 0.4, 2].map((z) => ({ at: [-0.34, beam - 0.2, z] as [number, number, number], color: '#46E3D2', power: 0.2, radius: 0.16 })),
      ...[-6.2, -4.6, -3].map((z) => ({ at: [-0.75, 0.16, z] as [number, number, number], color: '#46E3D2', power: 0.35, radius: 0.12 })),
      { at: [sx - 0.5, sy, sz], color: '#46E3D2', power: 0.6, radius: 0.3 },
      // The square, before the city wakes up.
      { at: [-1.8, 1.4, 3.1], color: '#DFF6F6', power: 2.4, radius: 0.4 },
      // Cold light from above, for the letters themselves.
      { at: [-3.6, 5.6, -5.4], color: '#F1F8FF', power: 30, radius: 1.2 }, { at: [-6.5, 5.2, 2.4], color: '#DDEEFF', power: 15, radius: 1.4 },
      // Along the avenue.
      ...[7, 13.5, 20, 26.5].flatMap((x) => [{ at: [x, 3.2, 0] as [number, number, number], color: '#BFE6F2', power: 4, radius: 0.9 }]),
      ...[4, 12, 21, 30].flatMap((x) => [-1, 1].map((s) => ({ at: [x, 9, s * 4.4] as [number, number, number], color: '#86B7DC', power: 18, radius: 1.8 }))),
      // The house.
      { at: [L - 0.9, 1.7, 0], color: '#FFB56B', power: 6, radius: 0.5 }, { at: [L - 1.8, 0.7, 0], color: '#FFB56B', power: 3, radius: 0.5 }, { at: [L - 3.2, 4.6, 0], color: '#CFE8FF', power: 7, radius: 0.8 },
    ],
    probes: { from: [-13, 0.1, -7], to: [2, 3.1, 8], step: 1.5 },
    info: {
      name: 'titulo',
      key: { from: [10, 4.9, -1.9], to: [0, 0.8, -1.5], color: '#93CBEA', power: 0.46, reach: 9.5, soft: 2, spread: 0.6 },
      rim: { from: [0.8, 0.5, -0.3], color: '#BFF3EC', power: 1.2 },
      sky: { top: '#0B2440', horizon: '#6FA9BE', ground: '#12283A', power: 0.5, seen: 0.5 },
      fog: { color: '#2C5C78', from: 24, to: 130 },
      exposure: 1, bloom: 0.13, mirror: [-6, 1.6, 0], shots: {},
    },
  };
};
