import { BufferAttribute, BufferGeometry, Color, type Group, Quaternion, Vector3 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { type P3, type Sdf, box, common, dented, melt, mesh, stick } from '../sculpt/sdf.ts';
import { ball, dice, group, hose, piece, rod, slab, star, turned } from '../sculpt/shapes.ts';
import { plain } from './people.ts';

/** The big things of the living room on Christmas Eve: a couch where nobody finds a gap, and a tree that is full. */
const { abs, cos, exp, hypot, max, min, sin, PI } = Math;
const cloth = (color: string, color2: string): Look => ({ kind: 'cloth', color, color2, rough: 0.92, scale: 0.35 });
const GOLD: Look = { kind: 'metal', color: '#E2B65A', rough: 0.22, metal: 0.85 };

/** A cushion of foam in a cover: square corners, a full middle, a few creases, and a cord along its seams. */
function cushion(w: number, h: number, d: number, look: Look, cord: Look, { full = 0.1, cell = 0.07, cords = true } = {}): Group {
  const it = group();
  const [hw, hh, hd] = [w / 2, h / 2, d / 2];
  const bump = (v: number, e: number) => max(0, 1 - (v / e) ** 2);
  const crease = (x: number, y: number, z: number): number => {
    // They go from each corner to the middle, and fade out on the way.
    const [u, v] = [(hw - abs(x)) / hw, (hd - abs(z)) / hd];
    return 0.018 * sin((u - v) * 22 + y * 3) * exp(-(u + v) * 3.2);
  };
  const form = dented(box([0, 0, 0], [hw, hh, hd], min(hh * 0.62, 0.22)), (x, y, z) => -full * (bump(x, hw) * bump(z, hd) * bump(y, hh * 1.8) + 0.35 * bump(x, hw) * bump(y, hh)) + crease(x, y, z));
  const room = 0.25 + full;
  it.add(piece(mesh(form, { from: [-hw - room, -hh - room, -hd - room], to: [hw + room, hh + room, hd + room] }, cell), look));
  if (cords) for (const s of [1, -1]) {
    // The cord lies where the top meets the sides.
    const way: P3[] = [];
    const y = s * hh * 0.52;
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * PI * 2;
      const [c, n] = [cos(a), sin(a)];
      const k = (abs(c) ** 9 + abs(n) ** 9) ** (-1 / 9);
      let [x, z] = [c * k * hw, n * k * hd];
      for (let j = 0; j < 6; j++) { const e = form(x, y, z); const l = hypot(x / hw, z / hd) || 1; x -= (e * x) / hw / l; z -= (e * z) / hd / l; }
      way.push([x, y, z]);
    }
    way.push(way[0], way[1]);
    it.add(piece(hose(way, 0.026, 120, 7), cord));
  }
  return it;
}

/** A classic couch with rolled arms, as big as a mountain for who is five. Its middle is at x = 0, and it looks to +Z. */
export function couch(): Group {
  const it = group();
  const velvet = cloth('#C98B22', '#B47A1B');
  const cord = plain('#9A6414', 0.8);
  const oak: Look = { kind: 'wood', color: '#6B4226', color2: '#4A2A17', rough: 0.4, scale: 5, axis: 'y', coat: 0.4 };
  const [W, D, arm] = [8.2, 2.9, 1.0];
  const room = W - 2 * arm;
  // One body: the box under the seat, and the back, up to the arms on both sides.
  const wave = (x: number) => 0.012 * sin(x * 2.1);
  const base = box([0, 0.86, 0], [W / 2 - 0.16, 0.5, D / 2 - 0.02], 0.12);
  const back = box([0, 2.0, -D / 2 + 0.36], [W / 2 - 0.3, 1.62, 0.36], 0.3);
  it.add(piece(mesh(dented(melt(0.08, base, back), (x) => wave(x)), { from: [-W / 2 - 0.2, 0.2, -D / 2 - 0.2], to: [W / 2 + 0.2, 3.8, D / 2 + 0.2] }, 0.085), velvet));
  // The arms: a wall with a roll on top, closed in front by a panel with its cord.
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - arm / 2);
    const roll: Sdf = melt(0.12, box([x, 1.34, 0.02], [arm * 0.4, 0.98, D / 2], 0.12), common(0.12, stick([x + s * 0.07, 2.3, -3], [x + s * 0.07, 2.3, 3], 0.53), (_x, _y, z) => abs(z - 0.02) - D / 2));
    it.add(piece(mesh(dented(roll, (_x, y, z) => 0.012 * sin(z * 5 + y * 2) * min(1, max(0, y - 1.7))), { from: [x - 0.85, 0.25, -D / 2 - 0.15], to: [x + 0.85, 3.0, D / 2 + 0.2] }, 0.075), velvet));
    const front = D / 2 + 0.035;
    const edge: P3[] = [[x - s * 0.36, 0.5, front], [x - s * 0.37, 1.4, front], [x - s * 0.42, 2.0, front], [x - s * 0.36, 2.52, front], [x + s * 0.07, 2.76, front], [x + s * 0.5, 2.52, front], [x + s * 0.52, 2.08, front], [x + s * 0.38, 1.7, front], [x + s * 0.37, 1.2, front], [x + s * 0.36, 0.5, front]];
    it.add(piece(hose(edge, 0.03, 70, 7), cord));
    it.add(piece(ball(0.075, 14), cord, [x + s * 0.07, 2.3, front + 0.01], [0, 0, 0], [1, 1, 0.5]));
  }
  // Two seats and two backs, that take all the room between the arms and touch each other.
  const w = room / 2 + 0.03;
  for (const s of [-1, 1]) {
    const seat = cushion(w, 0.78, 2.3, velvet, cord, { full: 0.13 });
    seat.position.set((s * room) / 4, 1.66, 0.3);
    it.add(seat);
    const rest = cushion(w, 0.74, 1.75, velvet, cord, { full: 0.16 });
    rest.rotation.x = -PI / 2 + 0.2 + PI;
    rest.position.set((s * room) / 4, 2.86, -0.56);
    it.add(rest);
  }
  it.add(piece(hose([[-W / 2 + arm * 0.92, 0.42, D / 2 + 0.005], [0, 0.42, D / 2 + 0.01], [W / 2 - arm * 0.92, 0.42, D / 2 + 0.005]], 0.026, 30, 7), cord));
  for (const s of [-1, 1]) for (const z of [-1.1, 1.2]) it.add(piece(turned([[0.09, 0], [0.15, 0.1], [0.11, 0.18], [0.2, 0.3], [0.21, 0.4]], 22), oak, [s * (W / 2 - 0.52), 0, z]));
  // A throw pillow at each side, and a blanket over one arm.
  for (const [s, a, b] of [[1, '#2E7F52', '#256B45'], [-1, '#B5301F', '#9C2718']] as const) {
    const soft: Sdf = (x, y, z) => { const p = 3.4; const [u, v] = [abs(x) / 0.78, abs(y) / 0.78]; const e = max(0, 1 - max(u, v) ** 2.6); return max(abs(z) - 0.06 - 0.3 * e ** 0.7, ((u ** (p * 3) + v ** (p * 3)) ** (1 / (p * 3)) - 1) * 0.78) * 0.6; };
    it.add(piece(mesh(dented(soft, (x, y) => 0.01 * sin(x * 9 + y * 4)), { from: [-0.95, -0.95, -0.5], to: [0.95, 0.95, 0.5] }, 0.062), cloth(a, b), [s * 2.55, 2.86, 0.32], [-0.32, -s * 0.42, s * 0.16]));
  }
  return it;
}

type Spray = { at: Vector3; turn: Quaternion; k: number; tone: number };
/** Fir needles, each one a thin leaf of light. They have no thickness, and are seen from both sides. */
function needles(sprays: Spray[], rnd: () => number): BufferGeometry {
  const [position, normal, tone, index]: number[][] = [[], [], [], []];
  const [dark, mid, light] = ['#123A25', '#22613C', '#4F9A5E'].map((c) => new Color().setStyle(c, ''));
  const [root, tip, side, way, up, out, c] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Color()];
  for (const { at, turn, k, tone: age } of sprays) {
    /** One twig: it starts at `from`, goes along `dir`, and has needles on both sides and on top. */
    const twig = (from: Vector3, dir: Vector3, len: number, droop: number) => {
      const n = Math.max(4, Math.round(len / 0.058));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const here = from.clone().addScaledVector(dir, len * t).add(new Vector3(0, -droop * t * t * len, 0));
        for (const s of i === n ? [0] : i % 2 ? [-1, 1, 0] : [-1, 1]) {
          const l = (0.17 + rnd() * 0.05) * (1 - 0.35 * t);
          way.copy(dir).multiplyScalar(0.62 + t * 0.5);
          side.crossVectors(dir, up.set(0, 1, 0)).normalize();
          way.addScaledVector(side, s * 0.9).addScaledVector(up, (s === 0 || abs(s) < 0.5 ? 0.55 : 0.12) + (rnd() - 0.5) * 0.3).normalize();
          root.copy(here);
          tip.copy(here).addScaledVector(way, l);
          side.crossVectors(way, out.set(0, 0.6, 1)).normalize().multiplyScalar(0.02);
          const o = position.length / 3;
          for (const [p, m] of [[root, -1], [root, 1], [tip, 0]] as const) {
            const v = p.clone().addScaledVector(side, m).multiplyScalar(k).applyQuaternion(turn).add(at);
            position.push(v.x, v.y, v.z);
          }
          out.set(0, 0.75, 0.55).addScaledVector(way, 0.5).normalize().applyQuaternion(turn);
          for (let v = 0; v < 3; v++) normal.push(out.x, out.y, out.z);
          const fresh = min(1, t * 0.55 + rnd() * 0.35 + age * 0.25);
          c.copy(dark).lerp(mid, 0.25 + fresh * 0.4).toArray(tone, tone.length); c.toArray(tone, tone.length);
          c.copy(mid).lerp(light, fresh * 0.85).toArray(tone, tone.length);
          index.push(o, o + 1, o + 2, o, o + 2, o + 1);
        }
      }
    };
    const ahead = new Vector3(0, 0, 1);
    twig(new Vector3(0, 0, 0), ahead, 1.0, 0.16);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const t = 0.16 + i * 0.19 + (s > 0 ? 0.06 : 0);
      twig(new Vector3(0, -0.16 * t * t, t), new Vector3(s * 0.8, -0.05, 0.62).normalize(), 0.46 * (1 - t * 0.62), 0.22);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute('tone', new BufferAttribute(new Float32Array(tone), 3));
  g.setIndex(index);
  return g;
}

/** The Christmas tree: a fir with branches in rows, one over the other, until nothing is seen through it. */
export function fir({ height = 9.6, wide = 2.95, seed = 11 } = {}): Group {
  const it = group();
  const rnd = dice(seed);
  const foot = 0.95;
  const R = (y: number): number => { const k = (y - foot) / (height - foot); return wide * max(0, 1 - k) ** 0.88 * (1 - 0.12 * exp(-(((k - 0.02) / 0.05) ** 2))) + 0.06; };
  // The heart of the tree is a dark body in steps: it closes the gaps between the branches.
  const heart: Sdf = (x, y, z) => {
    const row = (y - foot) / 0.62;
    const step = 1 - (row - Math.floor(row));
    const r = hypot(x, z) - (R(y) * (0.62 + 0.16 * step) + 0.03 * sin(Math.atan2(x, z) * 11 + y * 5));
    return max(r, foot + 0.12 - y, y - height + 0.1) * 0.6;
  };
  it.add(piece(mesh(heart, { from: [-wide, foot - 0.2, -wide], to: [wide, height + 0.2, wide] }, 0.12), plain('#143B27', 0.95)));
  it.add(piece(rod(0.36, 1.5, 24, 0.28), { kind: 'wood', color: '#6B4226', color2: '#4A2A17', rough: 0.8, scale: 5, axis: 'y' }, [0, 0.75, 0]));
  // A skirt of red felt around the foot.
  it.add(piece(mesh((x, y, z) => { const a = Math.atan2(x, z); return max(hypot(x, z) - 1.75 - 0.06 * sin(a * 12), y - 0.24 + hypot(x, z) * 0.12 - 0.02 * sin(a * 12), -y) * 0.7; }, { from: [-2, -0.05, -2], to: [2, 0.4, 2] }, 0.07), cloth('#A8231B', '#8F1B14')));

  const sprays: Spray[] = [];
  const lampColors = ['#FFC45E', '#FFC45E', '#FFD98A', '#FF6A4A', '#FFC45E', '#FFB347'];
  const lampOf = (color: string): Look => ({ kind: 'lamp', color, glow: 7, rough: 0.3 });
  const tones: Look[] = [plain('#B3141C', 0.14, { coat: 1 }), GOLD, plain('#F4F0E6', 0.2, { coat: 1 }), plain('#B3141C', 0.14, { coat: 1 }), GOLD, plain('#1E6B45', 0.16, { coat: 1 })];
  let row = 0;
  for (let y = foot + 0.18; y < height - 0.25; y += 0.4 - 0.12 * ((y - foot) / height), row++) {
    const r = R(y);
    const n = max(5, Math.round(r * 7.4));
    for (let i = 0; i < n; i++) {
      const a = ((i + (row % 2) * 0.5) / n) * PI * 2 + (rnd() - 0.5) * 0.16;
      // Nobody ever sees the back of it.
      if (cos(a) < -0.12) continue;
      const k = min(1.12, 0.42 + r * 0.27) * (0.9 + rnd() * 0.22);
      const start = max(0.02, r - k * 0.92);
      const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), a).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.24 + rnd() * 0.16 - 0.1 * (y / height)));
      sprays.push({ at: new Vector3(sin(a) * start, y + (rnd() - 0.5) * 0.12, cos(a) * start), turn, k, tone: rnd() });
      const tip = new Vector3(0, -0.12, 0.93).multiplyScalar(k).applyQuaternion(turn).add(sprays.at(-1)!.at);
      if (cos(a) < 0) continue;
      if ((i * 5 + row * 3) % 7 === 0) {
        const q = 0.13 + rnd() * 0.055 + 0.03 * (1 - y / height);
        const look = tones[Math.floor(rnd() * tones.length)];
        it.add(piece(ball(q, 18), look, [tip.x, tip.y - q * 0.95, tip.z]), piece(rod(q * 0.22, q * 0.24, 10), GOLD, [tip.x, tip.y + q * 0.08, tip.z]));
      } else if ((i + row * 2) % 3 !== 0) it.add(piece(ball(0.042, 10), lampOf(lampColors[Math.floor(rnd() * 6)]), [tip.x * 0.985, tip.y + 0.09, tip.z * 0.985]));
    }
  }
  it.add(piece(needles(sprays, rnd), plain('#2B6B43', 0.75, { soft: 0.35 })));
  // A string of golden beads goes around, and falls a little between one branch and the next.
  const turns = 5.5;
  const beads: P3[] = [];
  for (let i = 0; i < 560; i++) {
    const t = i / 560;
    const y = foot + 0.75 + t * (height - foot - 1.7);
    const a = t * turns * PI * 2;
    const r = R(y) + 0.02;
    beads.push([sin(a) * r, y - 0.09 * abs(sin(a * 4)) - 0.05, cos(a) * r]);
  }
  for (let i = 0; i < beads.length; i++) if (beads[i][2] > -0.4) it.add(piece(ball(0.036, 7), GOLD, beads[i]));
  const top = group([0, height + 0.34, 0]);
  top.add(piece(slab(star(0.56, 0.25), 0.2, 0.07, 3), { ...GOLD, glow: 0.3 }), piece(ball(0.1, 14), { kind: 'lamp', color: '#FFE2A0', glow: 5, rough: 0.3 }, [0, 0, 0.1]));
  it.add(top);
  return it;
}
