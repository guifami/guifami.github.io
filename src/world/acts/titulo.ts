import { JOURNEY, PLUG, PORTAL } from '../../app/domain/journey.ts';
import type { Shot } from '../look.ts';
import { type P3, PART, type Row, mixRows, put } from '../puppet.ts';
import type { Act, Rig } from '../world.ts';
import { CatmullRomCurve3, Vector3 } from 'three/webgpu';
import { clamp, ease, lerp, mixShots, ramp, side, travel, window } from './common.ts';
import { type Magic, magic } from './livro.ts';

const { track } = JOURNEY.find((s) => s.id === 'titulo')!;
const AHEAD = new Vector3(1, 0, 0);

/** Who walks towards the book has plugged the cable: the same place is always the same scene. */
const lit = (x: number, on = 0): number => Math.max(on, ramp(x, 0.7, 2));

/** The last stretch of the cable, on the floor with the plug loose, and hanging from the book. */
const LOOSE: readonly P3[] = [[-1.0, 0.05, 1.75], [-1.05, 0.05, 1.35], [-0.8, 0.05, 1.1], [-0.62, 0.05, 0.85], [-0.72, 0.05, 0.55], [-0.6, 0.06, 0.32]];
const HUNG: readonly P3[] = [[-1.0, 0.05, 1.75], [-1.0, 0.05, 1.0], [-0.75, 0.05, -0.1], [-0.15, 0.05, -1.5], [0.9, 0.05, -2.9], [2.1, 0.22, -3.9]];
const mixPoints = (a: P3, b: P3, t: number) => new Vector3(...a).lerp(new Vector3(...b), t);
/** Moves the plug, straight in at the end, and lays the links of the cable behind it without a gap. */
function lead(rig: Rig, pull: number): void {
  const [fly, push] = [ease(pull / 0.8), ease((pull - 0.72) / 0.28)];
  const turn = lerp(PLUG.turn, PLUG.in.turn, fly);
  const jack = rig.get('jack');
  const before = 0.34 * (1 - push);
  const door: P3 = [PLUG.in.at[0] - Math.cos(PLUG.in.turn) * before, PLUG.in.at[1], PLUG.in.at[2] + Math.sin(PLUG.in.turn) * before];
  jack.position.copy(mixPoints(PLUG.loose, door, fly));
  jack.position.y += Math.sin(fly * Math.PI) * 0.12;
  jack.rotation.set(0, turn, 0);
  const back = (out: number, down = 0) => new Vector3(-out, -down, 0).applyEuler(jack.rotation).add(jack.position);
  const line = new CatmullRomCurve3([...LOOSE.map((p, i) => mixPoints(p, HUNG[i], fly)), back(PLUG.k * 1.18, 0.05 * fly), back(PLUG.k * 0.72)], false, 'centripetal');
  const points = line.getSpacedPoints(PLUG.links);
  for (let i = 0; i < PLUG.links; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const it = rig.get(`link${i}`);
    const way = b.clone().sub(a);
    const long = way.length();
    it.position.copy(a).addScaledVector(way, 0.5);
    it.quaternion.setFromUnitVectors(AHEAD, way.divideScalar(long));
    // A little longer than the gap, so that the links go into each other at the bends.
    it.scale.set(long * 1.18, 1, 1);
  }
}

/** From where the cover is seen: behind the left shoulder of nobody, looking through the two of them into the book. */
const [EYE, EYE_TALL] = [[-5.25, 1.3, 1.62], [-6.55, 1.55, 1.95]] as const;
const [AIM, AIM_TALL] = [0.53, 0.36];
const [PITCH, PITCH_TALL] = [0.06, -0.15];
/** The name, in front of the eye: how far, how big, and where its left lower corner is from the middle of the picture. */
const SIGN = { far: 6.2, size: 0.6, left: -4.16, low: 0.3 } as const;
const SIGN_TALL = { far: 5.2, size: 0.25, left: -0.945, low: 1.0 } as const;
/** Where the letters go: into the light, through the way in. */
const INTO = new Vector3(PORTAL.x + 1.2, 2.1, PORTAL.z);
const UP = new Vector3(0, 1, 0);
/** The last two pages: how far each one is from the middle when almost closed, and when it is open. */
export const LAST = { gap: 0.13, open: 2.4 } as const;
/** One of them calls who is looking with a hand, and shows the way in with the other. */
function invites(r: Row, rig: Rig, time: number, gui: boolean, k: number): Row {
  const b = rig.person.build;
  const s = r.slice() as Row;
  const y = b.leg + b.torso;
  const long = b.arm + b.fore;
  const wave = Math.sin(time * 5.2 + (gui ? 0 : 1.6));
  const [call, show] = gui ? [PART.ARM1, PART.ARM0] : [PART.ARM0, PART.ARM1];
  const c = gui ? -1 : 1;
  if (gui) { put(s, call, c * (b.shoulder + long * 0.52 + wave * 0.03), y + long * 0.6, 0.07); put(s, call + 1, c, -0.6, -0.1); } else { put(s, call, c * (b.shoulder + long * 0.42), y + long * (0.62 + 0.05 * wave), 0.05); put(s, call + 1, c, -0.4, -0.1); }
  put(s, show, -c * (b.shoulder + long * 0.8), y + long * (gui ? 0.08 : 0.18), -0.05); put(s, show + 1, -c, -0.8, 0.1);
  s[PART.SPINE * 3 + 2] += c * 0.05 + wave * 0.015;
  s[PART.NECK * 3 + 2] -= c * 0.09;
  s[PART.HIPS * 3 + 1] += Math.abs(Math.sin(time * 2.6)) * 0.012;
  return mixRows(r, s, k);
}

export const titulo: Act = {
  length: track.length,
  camera({ x, tall }) {
    const walk = side(x, 0, tall);
    // It goes with them, and passes beside the portal to their side.
    const go = Math.max(0, x);
    const eye = EYE.map((v, i) => lerp(v, EYE_TALL[i], tall)) as unknown as P3;
    const aim = lerp(AIM, AIM_TALL, tall);
    const pitch = lerp(PITCH, PITCH_TALL, tall);
    const cover: Shot = { at: [eye[0] + go, eye[1], eye[2]], look: [eye[0] + go + Math.cos(aim) * 8, eye[1] + pitch * 8, eye[2] - Math.sin(aim) * 8], fov: lerp(44, 47, tall), focus: [lerp(7, 8, tall), 12, 0.45] };
    // It goes behind them through the pages, sees the sheets one behind the other, and only then walks by their side.
    const behind: Shot = { at: [go - 4.7, 1.95, -0.55], look: [go + 3.3, 1.12, -1.0], fov: lerp(40, 56, tall), focus: [6, 11, 0.4] };
    const turn = ramp(x, 9.8, lerp(14.2, 13.6, tall));
    const shot = mixShots(mixShots(cover, behind, ramp(x, 0.9, 5.2)), walk, turn);
    // While it turns, it keeps the two of them in the picture.
    const [lx, ly, lz] = shot.look;
    return { ...shot, look: [lx - 4 * turn * (1 - turn) * lerp(0.9, 2.6, tall), ly, lz] };
  },
  dress(set, air, fine) {
    set.loose['magic'] = magic(set, air, fine);
  },
  play(set, m) {
    const { x, state, tall, pulse } = m;
    const on = lit(x, state['on']);
    // On the cover the two of them look at who arrives. With the first step they turn to the book, and go in.
    const greets = 1 - ramp(x, 0.15, 1.1);
    const gui = set.rig('gui-natal');
    const rafa = set.rig('rafa-natal');
    travel(gui, track, x, { ...m, rest: Math.max(m.rest, greets) }, { z: 0.05, size: 1.22, then: (r, rig) => (greets ? invites(r, rig, pulse.time, true, greets) : r) });
    travel(rafa, track, x - 0.86, { ...m, rest: Math.max(m.rest, greets) }, { z: -0.62, size: 1.22, shift: 0.31, then: (r, rig) => (greets ? invites(r, rig, pulse.time, false, greets) : r) });
    if (x - 0.86 < 0) { rafa.visible = true; }
    gui.root.rotation.y = lerp(gui.root.rotation.y, -1.02, greets);
    rafa.root.rotation.y = lerp(rafa.root.rotation.y, -0.92, greets);
    // Behind the last two pages there is a light, and nobody says of what. It opens when the two of them get there.
    const opens = ramp(x, 12.4, 16.2);
    for (const [curtain, s] of [['cortina-longe', -1], ['cortina-perto', 1]] as const) {
      const it = set.rig(curtain);
      // The half on the side of the camera leaves before it could hide them.
      const away = s > 0 ? Math.max(opens, ramp(x, 9.8, 12.8)) : opens;
      it.visible = s < 0 || away < 0.98;
      it.root.position.z = PORTAL.z + s * lerp(LAST.gap + 0.02 * Math.sin(pulse.time * 0.8), LAST.open, away);
      it.root.scale.z = lerp(1, 0.55, away);
    }
    const glow = set.rig('luz');
    const down = 1 - ramp(x, 8.8, 10.6);
    glow.visible = down > 0.01;
    glow.root.scale.set(1, 1, Math.max(0.01, down));
    // The name stands in front of who is looking. With the first steps its letters let go, one by one, and the book takes them.
    const name = set.rig('nome');
    const flown = 4.3;
    name.visible = x < flown;
    if (name.visible) {
      name.reset();
      const aim = lerp(AIM, AIM_TALL, tall);
      const pitch = lerp(PITCH, PITCH_TALL, tall);
      const [far, size, left, low] = (['far', 'size', 'left', 'low'] as const).map((k) => lerp(SIGN[k], SIGN_TALL[k], tall));
      const eye = EYE.map((v, i) => lerp(v, EYE_TALL[i], tall));
      const turn = aim - Math.PI / 2 + 0.05;
      name.root.position.set(eye[0] + Math.cos(aim) * far + Math.sin(aim) * left, eye[1] + pitch * far + low, eye[2] - Math.sin(aim) * far + Math.cos(aim) * left);
      name.root.rotation.set(0, turn, 0);
      name.root.scale.setScalar(size);
      const into = INTO.clone().sub(name.root.position).applyAxisAngle(UP, -turn).divideScalar(size);
      for (let i = 0; i < 14; i++) {
        const it = name.get(`letra${i}`);
        const from = 0.3 + ((i * 5) % 14) * 0.13;
        const t = ramp(x, from, from + 2.2);
        const s = t * t * (3 - 2 * t);
        it.position.y += Math.sin(pulse.time * 1.15 + i * 0.7) * 0.022 * (1 - s);
        it.position.lerp(into, s ** 1.35);
        const swing = Math.sin(s * Math.PI);
        it.position.y += swing * (2.2 + (i % 3) * 0.9);
        it.position.x += swing * Math.cos(i * 2.4) * 1.5;
        it.rotation.set(s * (i % 2 ? 3.4 : -2.8), s * 5.2 + Math.sin(pulse.time * 0.8 + i) * 0.03 * (1 - s), swing * (i % 2 ? 1 : -1));
        it.scale.setScalar(t >= 1 ? 0.0001 : lerp(1, 0.16, s));
      }
    }
    // The pages turn when the cable is in, and the loose sheets go in with the two of them.
    const magic: Magic = set.loose['magic'];
    magic.group.visible = x < 8;
    magic.turn.value = on;
    magic.pull.value = ramp(x, 0.8, 4.8);
    magic.shine.value = on * (0.55 + 0.75 * window(x, -1, 5.6, 1.6));
    // The plug goes to its place, by hand or because somebody pressed the button.
    lead(set.rig('plug'), clamp(Math.max(state['pull'] ?? 0, on * 3)));
    const spark = on > 0.02 && on < 0.4 ? 1 - on / 0.4 : 0;
    // Before the cable is plugged there is little light, but the way in already shines.
    return { exposure: lerp(0.8, 1.04, on), flash: spark * 0.14, tint: [lerp(0.94, 1, on), lerp(0.97, 1, on), lerp(1.08, 1, on)] };
  },
};
