import { Group, PlaneGeometry, Vector3 } from 'three';
import { HALL, JOURNEY, NOEL, SOFA, STRINGS } from '../../src/app/domain/journey.ts';
import type { Look } from '../../src/world/look.ts';
import { PALETTE } from '../../src/world/look.ts';
import type { Set3D } from '../build.ts';
import { acoustic, plug } from '../cast/instruments.ts';
import { couch, fir } from '../cast/home.ts';
import { hold, makePerson, plain, spot, strike } from '../cast/people.ts';
import { sack, santa, throne } from '../cast/santa.ts';
import { DUO, dressed } from '../cast/wardrobe.ts';
import { cable, cableOn, partition } from '../kit.ts';
import { type P3, carve, dented, ellipsoid, melt, mesh, stick } from '../sculpt/sdf.ts';
import { ball, block, dice, fine, group, hose, outline, piece, pill, rod, slab, turned } from '../sculpt/shapes.ts';

const felt = (color: string, color2 = color): Look => ({ kind: 'cloth', color, color2, rough: 0.92, scale: 0.35 });

/** A bow with two loops and two tails. */
function bow(k: number, look: Look): Group {
  const it = group();
  for (const s of [-1, 1]) {
    // Puffy loops, each one with its hollow, and a tail.
    const loop = carve(0.05, melt(0.1, ellipsoid([s * 0.42, 0.17, 0], [0.33, 0.2, 0.17]), ellipsoid([s * 0.16, 0.07, 0], [0.16, 0.09, 0.1])), ellipsoid([s * 0.55, 0.17, 0.19], [0.17, 0.1, 0.12]));
    it.add(piece(mesh(loop, { from: [-0.85, -0.15, -0.3], to: [0.85, 0.5, 0.3] }, 0.028), look));
    it.add(piece(mesh((x, y, z) => Math.max(Math.abs(y + 0.3 * Math.abs(x) - 0.02 + 0.03 * Math.sin(x * 14)) - 0.026, Math.abs(z - 0.12 - 0.3 * Math.abs(x)) - 0.1, Math.abs(x - s * 0.34) - 0.32) * 0.8, { from: [-0.8, -0.35, -0.2], to: [0.8, 0.2, 0.6] }, 0.026), look));
  }
  it.add(piece(mesh(ellipsoid([0, 0.05, 0], [0.13, 0.12, 0.16]), { from: [-0.2, -0.15, -0.25], to: [0.2, 0.25, 0.25] }, 0.024), look));
  it.scale.setScalar(k);
  return it;
}

function gift(w: number, h: number, d: number, paper: Look, ribbon: Look, edge = 0.34): Group {
  const it = group();
  it.add(piece(fine(block(w, h, d, 0.05, 3), edge), paper, [0, h / 2, 0]));
  it.add(piece(fine(block(w * 1.035, h * 0.24, d * 1.035, 0.04, 3), edge), paper, [0, h * 0.89, 0]));
  const t = Math.min(w, d) * 0.13;
  it.add(piece(fine(block(t, h * 1.028, d * 1.05, 0.015), edge), ribbon, [0, h / 2 + 0.005, 0]));
  it.add(piece(fine(block(w * 1.05, h * 1.026, t, 0.015), edge), ribbon, [0, h / 2 + 0.004, 0]));
  const top = bow(Math.min(w, d) * 0.5, ribbon);
  top.position.set(0, h * 1.02, 0);
  it.add(top);
  return it;
}

/** Wrapping paper does not fool anybody: this one is a guitar. */
function guitarGift(k: number, paper: Look, ribbon: Look): Group {
  const it = group();
  const shape = outline([[0, -0.27], [0.12, -0.255], [0.2, -0.18], [0.205, -0.08], [0.165, 0.01], [0.155, 0.1], [0.16, 0.18], [0.1, 0.25], [0.055, 0.31], [0.05, 0.5], [0.052, 0.62], [0.07, 0.68], [0.068, 0.79], [0, 0.82], [-0.068, 0.79], [-0.07, 0.68], [-0.052, 0.62], [-0.05, 0.5], [-0.055, 0.31], [-0.1, 0.25], [-0.16, 0.18], [-0.155, 0.1], [-0.165, 0.01], [-0.205, -0.08], [-0.2, -0.18], [-0.12, -0.255]], 140);
  it.add(piece(fine(slab(shape, 0.15, 0.035, 4), 0.06), paper));
  it.add(piece(block(0.35, 0.045, 0.162, 0.006), ribbon, [0, 0.045, 0]));
  it.add(piece(block(0.112, 0.04, 0.16, 0.006), ribbon, [0, 0.45, 0]));
  const top = bow(0.2, ribbon);
  top.position.set(0, 0.05, 0.085);
  top.rotation.x = Math.PI / 2 - 0.2;
  it.add(top);
  it.scale.setScalar(k);
  return it;
}

/** A fireplace of white wood and bricks, lit, with a garland and two stockings: one is orange, and the other is green. */
function fireplace(x: number, wall: number): Group {
  const it = group([x, 0, wall + 0.55]);
  const white = plain('#EFE6D3', 0.5);
  const brick = (i: number) => plain(['#9A4A35', '#8B3F2D', '#A5553D'][i % 3], 0.85);
  const [w, h] = [3.7, 3.2];
  // Bricks around the hole, and soot inside.
  it.add(piece(fine(block(2.5, 2.35, 0.1, 0.02, 1), 0.4), plain('#1B1210', 0.95), [0, 1.2, -0.38]));
  for (let r = 0; r < 10; r++) for (let c = -5; c <= 5; c++) {
    const [bx, by] = [c * 0.27 + (r % 2) * 0.135, 0.16 + r * 0.25];
    const inside = Math.abs(bx) < 0.92 && by < 1.75 + 0.35 * Math.sqrt(Math.max(0, 1 - (bx / 0.92) ** 2));
    if (!inside && Math.abs(bx) < 1.34) it.add(piece(block(0.255, 0.232, 0.3, 0.02, 1), brick(r * 7 + c + 5), [bx, by, -0.1]));
  }
  for (const s of [-1, 1]) it.add(piece(fine(block(0.5, h - 0.3, 0.62, 0.04, 3), 0.3), white, [s * (w / 2 - 0.3), (h - 0.3) / 2, 0]), piece(fine(block(0.3, h - 1.1, 0.06, 0.02, 2), 0.3), plain('#E2D7C0', 0.55), [s * (w / 2 - 0.3), 1.4, 0.32]), piece(fine(block(0.62, 0.28, 0.74, 0.04, 3), 0.3), white, [s * (w / 2 - 0.3), 0.14, 0]));
  it.add(piece(fine(block(w, 0.42, 0.62, 0.04, 3), 0.3), white, [0, 2.86, 0]), piece(fine(block(w + 0.5, 0.17, 0.95, 0.05, 3), 0.3), white, [0, h + 0.05, 0.06]), piece(fine(block(3.4, 0.09, 1.5, 0.03, 2), 0.3), plain('#5B5048', 0.6), [0, 0.045, 0.55]));
  // Logs, and a fire of soft tongues.
  for (const [lx, ly, lz, a] of [[-0.25, 0.2, 0, 0.12], [0.25, 0.22, 0.08, -0.16], [0, 0.4, 0.02, 0.05]]) it.add(piece(rod(0.11, 1.15, 14), { kind: 'wood', color: '#5B3A22', color2: '#2E1B10', rough: 0.9, scale: 6, axis: 'y' }, [lx, ly, lz], [0, a, Math.PI / 2 + a]));
  for (const [fx, fh, color, glow] of [[-0.42, 0.62, '#FF5A12', 1.9], [0, 1.0, '#FF6514', 2.1], [0.4, 0.7, '#FF5A12', 1.9], [-0.18, 0.7, '#FF9A24', 2.6], [0.2, 0.62, '#FFA834', 2.6]] as const) it.add(piece(turned([[0.02, 0], [0.16, 0.08], [0.19, 0.22], [0.12, 0.55], [0.05, 0.85], [0.002, 1]], 16), { kind: 'lamp', color, glow, rough: 0.4, react: 'tune', phase: (fx + 1) / 2 }, [fx, 0.42, 0.04 + fx * 0.1], [0, 0, -fx * 0.2], [1, fh, 0.6]));
  // The garland is a small branch of the tree, with its lights.
  const green = plain('#2B6B43', 0.8, { soft: 0.3 });
  for (let i = 0; i < 40; i++) { const t = (i / 39) * 2 - 1; const y = h + 0.02 - 0.42 * (1 - Math.abs(Math.sin(t * Math.PI))) * 0.5 - 0.1; it.add(piece(turned([[0.001, 0], [0.13, 0.05], [0.09, 0.16], [0.001, 0.3]], 7), green, [t * 1.95, y, 0.5], [i * 1.3, i * 2.1, i * 0.9])); if (i % 4 === 2) it.add(piece(ball(0.045, 10), { kind: 'lamp', color: i % 8 === 2 ? '#FFC45E' : '#FF6A4A', glow: 7, rough: 0.3 }, [t * 1.95, y + 0.05, 0.66])); }
  for (const [s, tone] of [[-1, PALETTE.gui], [1, PALETTE.rafa]] as const) {
    const sock = melt(0.1, stick([0, 0, 0], [0, -0.5, 0], 0.15, 0.14), stick([0, -0.55, 0], [0.2, -0.64, 0], 0.15, 0.12));
    it.add(piece(mesh(sock, { from: [-0.25, -0.85, -0.22], to: [0.42, 0.22, 0.22] }, 0.032), felt(tone), [s * 0.95, 2.72, 0.52]), piece(mesh(stick([0, 0.02, 0], [0, 0.1, 0], 0.175, 0.175), { from: [-0.25, -0.2, -0.25], to: [0.25, 0.32, 0.25] }, 0.032), plain('#FBF6EA', 0.95, { soft: 0.4 }), [s * 0.95, 2.72, 0.52]));
  }
  for (const [cx, ch] of [[-1.5, 0.5], [-1.28, 0.34], [1.45, 0.42]]) it.add(piece(rod(0.07, ch, 16), plain('#F4EEDD', 0.5), [cx, h + 0.13 + ch / 2, 0.1]), piece(ball(0.045, 10), { kind: 'lamp', color: '#FFD27A', glow: 9, rough: 0.3, react: 'tune', phase: ch }, [cx, h + 0.2 + ch, 0.1], [0, 0, 0], [0.8, 1.6, 0.8]));
  return it;
}

/** How big Santa is beside who is five, and how much he turns to them. */
const [NOEL_SIZE, NOEL_TURN] = [1.55, -0.3];
/** Christmas Eve, seen by someone who is five: everything is enormous. */
export default (): Set3D => {
  const world = new Group();
  const rnd = dice(5);
  const { track } = JOURNEY.find((s) => s.id === 'natal')!;
  const L = track.length;
  const oak: Look = { kind: 'wood', color: '#B4773F', color2: '#8C5427', rough: 0.36, scale: 1.7, axis: 'x', coat: 0.25 };
  const ribbonRed = plain('#D4281C', 0.32);
  const lampLook = (color: string, glow = 5): Look => ({ kind: 'lamp', color, glow, rough: 0.3 });

  // Floor boards, longer than any child.
  for (let row = 0; row < 17; row++) {
    const z = 4.6 - row * 0.78;
    let x = 0;
    while (x < L) {
      const w = Math.min(L - x, 4 + rnd() * 4);
      world.add(piece(fine(block(w - 0.018, 0.2, 0.762, 0.02, 1), 0.42), { ...oak, color: ['#B4773F', '#AC6F39', '#BC8148'][Math.floor(rnd() * 3)] }, [x + w / 2, -0.1, z]));
      x += w;
    }
  }
  // Everything that was there before Santa came stands after his corner.
  const room = group([HALL, 0, 0]);
  world.add(room);
  room.add(piece(fine(pill(4.3, 0.07, 0.4, 96), 0.13), { kind: 'rug', color: '#A62B22', color2: '#EAD7AE', color3: '#2F6B49', rough: 0.98, scale: 0.72 }, [21.6, 0, -0.7]));

  // Back wall: wainscot, striped paper and the window of a summer night.
  const wall = -6.4;
  const paper = plain('#2F5D63', 0.85);
  const stripe = plain('#376C70', 0.85);
  const trim = plain('#E9DDC2', 0.5);
  world.add(piece(fine(new PlaneGeometry(L, 13), 0.5), paper, [L / 2, 6.4, wall]));
  for (let i = 0; i < L; i++) world.add(piece(fine(new PlaneGeometry(0.42, 13), 0.5), stripe, [0.5 + i, 6.4, wall + 0.012]));
  world.add(piece(fine(block(L, 1.9, 0.12, 0.03), 0.5), trim, [L / 2, 0.95, wall + 0.04]));
  world.add(piece(fine(block(L, 0.16, 0.3, 0.05), 0.4), trim, [L / 2, 1.95, wall + 0.1]));
  world.add(piece(fine(block(L, 0.4, 0.24, 0.05), 0.4), trim, [L / 2, 0.2, wall + 0.1]));
  const win = group([16.6, 4.4, wall + 0.06]);
  win.add(piece(new PlaneGeometry(3.5, 4.7), { kind: 'sky', color: '#17356F', glow: 0.42 }, [0, 0, 0.02]));
  for (const [w, h, x, y] of [[0.24, 5.0, -1.8, 0], [0.24, 5.0, 1.8, 0], [3.8, 0.24, 0, 2.4], [4.1, 0.26, 0, -2.45], [0.1, 4.8, 0, 0], [3.5, 0.1, 0, 0.55]] as const) win.add(piece(fine(block(w, h, 0.26, 0.04), 0.3), trim, [x, y, 0.1]));
  win.add(piece(rod(0.46, 0.02, 40), lampLook('#FFF3D0', 1.7), [0.72, 0.62, 0.05], [Math.PI / 2, 0, 0]));
  for (let i = 0; i < 22; i++) win.add(piece(ball(0.014 + rnd() * 0.016, 6), lampLook('#FFFFFF', 2), [(rnd() - 0.5) * 3.3, -0.6 + rnd() * 2.8, 0.05]));
  // Rooftops of the neighbourhood.
  for (const [x, w, h] of [[-1.4, 0.9, 0.7], [-0.6, 0.8, 1.15], [0.35, 1.0, 0.8], [1.3, 0.9, 1.3]] as const) {
    win.add(piece(block(w, h, 0.02, 0.01), { kind: 'sky', color: '#0D1C42', glow: 0.25 }, [x, -2.3 + h / 2, 0.04]));
    win.add(piece(block(0.12, 0.16, 0.02, 0.01), lampLook('#FFC86B', 1.4), [x + 0.1, -2.35 + h * 0.7, 0.06]));
  }
  room.add(win);
  const curtain = (s: number) => {
    // Cloth that falls in folds and is gathered at the waist.
    const cloth = new PlaneGeometry(1.5, 6.1, 48, 24);
    const p = cloth.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [u, y] = [p.getX(i) / 1.5 + 0.5, p.getY(i)];
      const tight = Math.exp(-(((y + 1.1) / 1.0) ** 2));
      const w = 1.5 - 0.75 * tight;
      p.setXYZ(i, s * (u * w - 0.3), y, (0.13 - 0.04 * tight) * Math.sin(u * 34 + Math.sin(y * 0.7) * 0.5) + 0.03 * Math.sin(u * 13 + y));
    }
    if (s < 0) cloth.setIndex([...cloth.index!.array].reverse());
    cloth.computeVertexNormals();
    return piece(cloth, felt('#B93A28', '#A22E1F'), [win.position.x + s * 1.95, 4.5, wall + 0.5]);
  };
  room.add(curtain(-1), curtain(1), piece(rod(0.07, 6.2, 16), { kind: 'metal', color: '#D9B061', rough: 0.3, metal: 1 }, [win.position.x, 7.5, wall + 0.5], [0, 0, Math.PI / 2]));

  // The couch is a mountain range.
  const sofa = couch();
  sofa.position.set(SOFA.x, 0, SOFA.z);
  room.add(sofa);

  // The tree, full from the floor to the star.
  const tree = fir();
  tree.position.set(26.4, 0, -3.0);
  room.add(tree);
  const lampColors = ['#FFC45E', '#FFC45E', '#FF5A3C', '#5CB8FF', '#FFC45E', '#6BE08A'];

  // Lights along the wall, far enough to melt into the blur.
  const wire: P3[] = [];
  for (let i = 0; i <= 50; i++) {
    const x = 1.2 + i * 0.74;
    const y = 9.0 - 0.6 * Math.abs(Math.sin((i / 50) * Math.PI * 8)) - (i % 2) * 0.05;
    wire.push([x, y, wall + 0.75]);
    world.add(piece(ball(0.085, 10), lampLook(lampColors[i % 6], 5), [x, y - 0.12, wall + 0.75]));
  }
  world.add(piece(hose(wire, 0.018, 210, 6), plain('#1E3A2A', 0.7)));

  // Presents.
  const dots: Look = { kind: 'plaid', color: '#F2EAD6', color2: '#D9573F', color3: '#2F6B49', rough: 0.5, scale: 1.5 };
  const blue: Look = plain('#3E63C9', 0.38);
  const g1 = gift(1.9, 1.35, 1.6, plain('#C9281E', 0.36), plain('#F3E3B8', 0.3));
  g1.position.set(28.6, 0, -1.9); g1.rotation.y = -0.3;
  const g2 = gift(1.5, 1.0, 1.3, blue, plain('#FFD21A', 0.3));
  g2.position.set(24.4, 0, -1.9); g2.rotation.y = 0.35;
  const g3 = gift(1.25, 0.82, 1.15, dots, ribbonRed, 0.26);
  g3.position.set(4.4, 0, -1.9); g3.rotation.y = 0.22;
  const g4 = gift(1.0, 0.9, 0.9, plain('#2E9E4F', 0.4), plain('#F3E3B8', 0.3));
  g4.position.set(28.5, 1.42, -2.0); g4.rotation.y = 0.5;
  room.add(g1, g2, g3, g4);
  const kraft: Look = { kind: 'plaid', color: '#F4E7C8', color2: '#F0B98A', color3: '#D9573F', rough: 0.55, scale: 2.4 };
  const kraft2: Look = { kind: 'plaid', color: '#F1EBD8', color2: '#A9CFA8', color3: '#2F6B49', rough: 0.55, scale: 2.4 };
  // They come out of the sack of Santa, and the page takes them to the couch.
  for (const [name, wrap, ribbon] of [['presente-gui', kraft, plain(PALETTE.gui, 0.35)], ['presente-rafa', kraft2, plain(PALETTE.rafa, 0.35)]] as const) {
    const it = guitarGift(1, wrap, ribbon);
    it.scale.setScalar(1);
    const live = group();
    live.name = name; live.userData.live = true;
    live.add(it);
    world.add(live);
  }

  // The guitar that became a bridge. The neck comes from the left, and the cable leaves on the right.
  const K = 6.6;
  const giant = acoustic(K);
  const bridge = group([STRINGS.body - HALL, 0.92, 0.55]);
  giant.rotation.set(-0.98, 0, 0);
  const lay = group([0, 0, 0], giant as unknown as Group);
  lay.rotation.set(0, 0, 0);
  giant.rotation.order = 'YXZ';
  bridge.add(lay);
  // Neck to -X, face up and a little to the camera.
  giant.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(-1, 0.035, 0).normalize());
  lay.rotation.x = -0.98;
  room.add(bridge);
  world.updateMatrixWorld(true);
  const onStrings = (y: number, x: number): Vector3 => giant.localToWorld(new Vector3(x, y, 0.031));
  // Books under the body, so that it does not float, and presents that make a stair.
  const at = STRINGS.body - HALL;
  room.add(piece(fine(block(1.9, 0.4, 1.3, 0.05), 0.2), plain('#7A2C22', 0.55), [at + 0.15, 0.2, -0.05], [0, 0.12, 0]));
  room.add(piece(fine(block(1.75, 0.3, 1.2, 0.05), 0.2), plain('#2F4E7A', 0.55), [at + 0.1, 0.52, -0.15], [0, -0.08, 0]));
  room.add(piece(fine(block(0.8, 0.62, 0.8, 0.04), 0.2), plain('#2A6FB0', 0.42), [at - 4.25, 0.31, 0.45], [0, 0.3, 0]));
  const stair = (x: number, h: number, w: number, paperOf: Look, ribbon: Look) => {
    room.add(piece(fine(block(w, h, 1.15, 0.05, 3), 0.3), paperOf, [x, h / 2, 0.35]), piece(fine(block(w * 0.14, h * 1.01, 1.18, 0.012), 0.3), ribbon, [x, h / 2 + 0.005, 0.35]), piece(fine(block(w * 1.02, h * 1.01, 0.16, 0.012), 0.3), ribbon, [x, h / 2 + 0.004, 0.35]));
  };
  stair(11.35, 0.62, 1.15, plain('#C9281E', 0.36), plain('#F3E3B8', 0.3));
  stair(12.5, 1.05, 1.0, dots, ribbonRed);
  stair(20.9, 0.72, 1.1, plain('#2E9E4F', 0.4), plain('#F3E3B8', 0.3));

  // The cable of the whole game comes in, and goes out of the guitar.
  world.add(cable([...cableOn(track, 0, HALL + 9.6, 0.62), ...([[10.4, 0.05, 0.3], [11.2, 0.05, -0.45], [12.8, 0.05, -0.6], [15, 0.05, -0.3], [16.6, 0.05, -0.75], [17.6, 0.2, -0.75]] as const).map(([x, y, z]): P3 => [HALL + x, y, z])]));
  const end = giant.localToWorld(new Vector3(0, -0.247, -0.04));
  const jack = plug(0.62, plain(PALETTE.cable, 0.4));
  jack.position.set(end.x + 0.52, end.y, end.z);
  jack.rotation.y = Math.PI;
  world.add(jack);
  world.add(piece(hose([[end.x + 0.95, end.y, end.z], [end.x + 1.35, end.y - 0.1, end.z + 0.1], [end.x + 1.55, 0.35, end.z + 0.45], [end.x + 1.7, 0.06, end.z + 0.7], [end.x + 2.1, 0.05, 0.75], ...cableOn(track, HALL + 22.4, L, 0.62)], 0.05, 200, 8), { ...plain(PALETTE.cable, 0.36), coat: 0.4 }));
  world.add(partition(0, 1, paper), partition(L, -1, paper));

  // The corner of Santa: a round carpet, the throne, and the sack with what everybody asked for.
  const corner = group([NOEL.at, 0, NOEL.z]);
  corner.add(piece(fine(pill(2.25, 0.16, 0.3, 72), 0.16), plain('#8F1720', 0.85)), piece(fine(rod(2.27, 0.05, 72), 0.3), { kind: 'metal', color: '#D9A441', rough: 0.35, metal: 0.8 }, [0, 0.085, 0]));
  const seat = throne();
  seat.scale.setScalar(NOEL_SIZE); seat.position.set(0, 0.16, -0.25); seat.rotation.y = NOEL_TURN;
  corner.add(seat);
  const bag = sack();
  bag.scale.setScalar(1.45); bag.position.set(1.95, 0.02, 0.15);
  corner.add(bag);
  world.add(corner);
  const noel = santa();
  noel.root.scale.setScalar(NOEL_SIZE); noel.root.position.set(NOEL.at, 0.16, NOEL.z - 0.22); noel.root.rotation.y = NOEL_TURN;
  world.add(noel.root);
  for (const [x, z, w, h, wrap, ribbon] of [[NOEL.at + 2.15, -1.0, 0.8, 0.55, plain('#2E9E4F', 0.4), plain('#F3E3B8', 0.3)], [NOEL.at + 2.9, -1.6, 0.95, 0.8, dots, ribbonRed], [NOEL.at - 2.0, -3.3, 1.05, 0.95, plain('#C9281E', 0.36), plain('#F3E3B8', 0.3)], [NOEL.at - 1.95, -3.25, 0.7, 0.5, blue, plain('#FFD21A', 0.3)]] as const) { const it = gift(w, h, w * 0.9, wrap, ribbon, 0.3); it.position.set(x, x === NOEL.at - 1.95 ? 0.99 : 0, z); it.rotation.y = x; world.add(it); }
  const small = fir({ height: 5.4, wide: 1.75, seed: 4 });
  small.position.set(NOEL.at + 4.1, 0, -4.4);
  world.add(small);
  // What they dream about: a cloud with their two guitars.
  const dream = group();
  dream.name = 'sonho'; dream.userData.live = true;
  const puff = melt(0.09, ellipsoid([0, -0.02, 0], [0.98, 0.6, 0.2]), ...([[-0.92, -0.14, 0.4], [-0.62, 0.34, 0.42], [-0.02, 0.56, 0.46], [0.6, 0.38, 0.44], [0.94, -0.1, 0.4], [0.5, -0.46, 0.38], [-0.1, -0.52, 0.38], [-0.6, -0.44, 0.34]] as const).map(([x, y, r]) => ellipsoid([x, y, 0], [r, r, 0.19])));
  dream.add(piece(mesh(puff, { from: [-1.45, -1.0, -0.35], to: [1.45, 1.15, 0.35] }, 0.045), plain('#FFFFFF', 0.9, { soft: 0.6, glow: 0.35 })));
  for (const [s, tone] of [[-1, PALETTE.gui], [1, PALETTE.rafa]] as const) {
    const wish = acoustic(1.36, { kind: 'wood', color: '#E0A050', color2: '#B97328', rough: 0.3, scale: 10, axis: 'y', coat: 0.8 });
    wish.position.set(s * 0.4, -0.36, 0.25); wish.rotation.set(0, 0, -s * 0.2);
    const knot = bow(0.2, plain(tone, 0.4));
    knot.position.set(s * 0.4 + s * 0.055, 0.02, 0.36); knot.rotation.z = -s * 0.2;
    dream.add(wish as unknown as Group, knot);
  }
  world.add(dream);
  for (const [i, r] of [[0, 0.15], [1, 0.1], [2, 0.065]] as const) { const dot = group(); dot.name = `sonho-${i}`; dot.userData.live = true; dot.add(piece(ball(r, 20), plain('#FFFFFF', 0.9, { soft: 0.6, glow: 0.35 }))); world.add(dot); }
  world.add(fireplace(3.15, wall));

  const jeans: Look = { kind: 'cloth', color: '#39506F', color2: '#4F6C92', rough: 0.88 };
  const grandpa = makePerson({
    age: 'elder', face: 'calm', hair: { cut: 'grey', color: '#D9D4CC' }, moustache: '#F1EEE6', hands: ['fist', 'relaxed'], skin: '#E3A37E',
    outfit: { top: { kind: 'plaid', color: '#F2EFDF', color2: '#7E8F78', color3: '#2B322E', rough: 0.85, scale: 9 }, sleeves: 'short', collar: true, hat: { shape: 'flat', look: { kind: 'cloth', color: '#33302E', color2: '#282523', rough: 0.92 }, tilt: -0.14 }, bottom: jeans, shoes: '#2A211D', sole: '#4A3A30' },
  });
  const G = 1.5;
  grandpa.root.scale.setScalar(G);
  grandpa.root.name = 'avo';
  grandpa.root.position.set(22.62, 0.06, -1.35);
  grandpa.root.rotation.y = -0.12;
  strike(grandpa, {
    hips: { at: [0, 0.5, 0], turn: [0.02, 0, 0] }, spine: [0.1, 0.05, 0], neck: [0.0, 0.42, 0.04],
    legs: [{ to: [0.21, 0.137, 0.42], bend: [0.35, 0.7, 1], turn: [0, 0.3, 0] }, { to: [-0.21, 0.137, 0.36], bend: [-0.45, 0.7, 1], turn: [0, -0.35, 0] }],
  });
  const old = acoustic(1.08, { kind: 'wood', color: '#C97F3A', color2: '#A25E22', rough: 0.3, scale: 10, axis: 'y', coat: 0.8 });
  old.position.set(-0.07, 0.755, 0.31);
  old.rotation.set(-0.16, 0.1, -1.24);
  grandpa.root.add(old);
  const chord = spot(old, 0, 0.44, 0.0);
  const strum = spot(old, 0.03, 0.01, 0.07);
  hold(grandpa, 0, { at: chord.at, axis: chord.axis, palm: [0, 0.55, 1], bend: [1, -0.9, -0.1] });
  hold(grandpa, 1, { at: strum.at, axis: new Vector3(0.95, 0.3, 0), palm: [0, 0, -1], bend: [-1, 0.1, -0.2], flat: true });
  room.add(grandpa.root);
  // He sits on an ottoman.
  room.add(piece(mesh(dented((x, y, z) => { const p = 6; return ((Math.hypot(x, z) / 0.62) ** p + Math.abs(y / 0.3) ** p) ** (1 / p) * 0.3 - 0.3; }, (x, _y, z) => 0.012 * Math.cos(Math.atan2(x, z) * 14)), { from: [-0.75, -0.4, -0.75], to: [0.75, 0.4, 0.75] }, 0.04), felt('#8E3B2E', '#7A2F24'), [22.6, 0.33, -1.5]));

  world.add(dressed('gui-natal', DUO.natal.gui).root, dressed('rafa-natal', DUO.natal.rafa).root);
  // Where the strings are, for the feet: the page has the same numbers in `STRINGS`.
  if (process.argv.includes('--strings')) for (const u of [0.05, 0.3, 0.6, 0.78]) console.log(onStrings(u, 0).toArray().map((v) => v.toFixed(2)).join(' '));

  return {
    world,
    lamps: [
      ...([
        { at: [24.4, 2.6, 0.2], color: '#FFB35C', power: 7, radius: 0.5 }, { at: [26.4, 5.2, 0.9], color: '#FFB35C', power: 11, radius: 0.5 }, { at: [23.4, 3.6, -4.4], color: '#FFA655', power: 4, radius: 0.4 },
        { at: [16.6, 5.6, -5.0], color: '#5C93FF', power: 12, radius: 0.9 }, { at: [12.2, 5.4, -1.2], color: '#FFA050', power: 5, radius: 0.5 }, { at: [4.6, 4.2, 0.6], color: '#FFB060', power: 9, radius: 0.5 }, { at: [8.6, 5.4, -0.6], color: '#FFB060', power: 8, radius: 0.5 }, { at: [18.4, 4.6, 1.6], color: '#FFBE7A', power: 6, radius: 0.5 },
      ] as Set3D['lamps']).map((it) => ({ ...it, at: [it.at[0] + HALL, it.at[1], it.at[2]] as [number, number, number] })),
      // The fire, and what shines on the throne.
      { at: [3.15, 1.1, wall + 1.3], color: '#FF8A3C', power: 4.2, radius: 0.4 }, { at: [NOEL.at - 1.6, 4.6, 1.2], color: '#FFC07A', power: 10, radius: 0.5 }, { at: [NOEL.at + 2.4, 4.4, 0.6], color: '#FFB060', power: 7, radius: 0.5 }, { at: [NOEL.at, 3.2, -5.2], color: '#FFA655', power: 4, radius: 0.5 },
    ],
    probes: { from: [0, 0.2, -1.4], to: [L, 3.4, 1.4], step: 1.1 },
    info: {
      name: 'natal',
      key: { from: [6.5, 9.5, 8.5], to: [0, 0.8, -1.2], color: '#FFCB90', power: 0.8, reach: 9.5, soft: 5 },
      rim: { from: [-0.4, 0.5, -1], color: '#7FA8FF', power: 0.9 },
      sky: { top: '#2A3350', horizon: '#3A3440', ground: '#2A1C14', power: 0.25 },
      fog: { color: '#2A2A34', from: 20, to: 60 },
      exposure: 1.02, bloom: 0.2, mirror: [18, 1.8, 2], shots: {},
    },
  };
};
