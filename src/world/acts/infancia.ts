import { FrontSide, Mesh, MeshBasicNodeMaterial, PlaneGeometry, Vector3 } from 'three/webgpu';
import { HOME, JOURNEY, TWIN, inYard } from '../../app/domain/journey.ts';
import { makeTrack } from '../../app/domain/track.ts';
import type { Shot } from '../look.ts';
import { PART, type Row, ankle, cheer, mixRows, put, sit, stand, wear } from '../puppet.ts';
import type { Act, Moment, Rig } from '../world.ts';
import { flight } from './avenida.ts';
import { clamp, hide, lerp, mixShots, ramp, side, travel, window } from './common.ts';

const { track } = JOURNEY.find((s) => s.id === 'infancia')!;
const LONG = JOURNEY.find((s) => s.id === 'titulo')!.track.length;
/** The ground as it lies there, without the wait at the seesaw. */
const YARD = makeTrack(0, [{ to: HOME.end, move: 'walk' }]);
const SIZE = 1.22;
const HAND = new Vector3();

/** The little train goes around the child, all the time. */
export const RAILS = { x: 5.25, z: 0.08, rx: 1.85, rz: 1.12 } as const;
/** The slide, from its top to the grass. `u` goes from 0 to 1. */
export const SLIDE = { x: 19.55, long: 2.75, top: 1.78, foot: 0.36, z: -2.05 } as const;
export const slideAt = (u: number): { x: number; y: number; tilt: number } => {
  const s = (v: number) => SLIDE.top + (SLIDE.foot - SLIDE.top) * v * v * (3 - 2 * v);
  const t = clamp(u);
  return { x: SLIDE.x + SLIDE.long * t, y: s(t), tilt: Math.atan2(s(Math.min(1, t + 0.02)) - s(Math.max(0, t - 0.02)), SLIDE.long * (Math.min(1, t + 0.02) - Math.max(0, t - 0.02))) };
};
/** The seesaw: how high its middle is, and how far it goes down. */
export const PLANK = { y: 0.68, most: 0.27, seat: 0.09 } as const;

/** On the mat, with the legs open around what he builds. */
function plays(rig: Rig, time: number): Row {
  const b = rig.person.build;
  const r = sit(b, b.thigh * 0.52);
  const put_ = Math.max(0, Math.sin(time * 1.1));
  put(r, PART.LEAN, -0.04, 0, 0);
  put(r, PART.SPINE, 0.2 + 0.03 * Math.sin(time * 1.1), 0.12 * put_, 0);
  put(r, PART.NECK, 0.14 - 0.08 * put_, 0.1, 0.03 * Math.sin(time * 0.8));
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    put(r, PART.LEG0 + i * 3, s * b.hipW * 2.3, ankle(b) * 0.82, b.leg * 0.86);
    put(r, PART.LEG0 + i * 3 + 1, s * 0.6, 1, 0.3);
    put(r, PART.LEG0 + i * 3 + 2, -0.75, s * 0.35, 0);
  }
  const y = b.thigh * 0.52 + b.torso * 0.62;
  put(r, PART.ARM0, b.shoulder * 0.55, y - 0.02 + 0.13 * put_, b.depth + (b.arm + b.fore) * 0.66); put(r, PART.ARM0 + 1, 1, -0.7, -0.4);
  put(r, PART.ARM1, -b.shoulder * 0.6, y - 0.1, b.depth + (b.arm + b.fore) * 0.6); put(r, PART.ARM1 + 1, -1, -0.7, -0.4);
  return r;
}
/** On a seat of the seesaw, with both hands on the bar. `up` is how high the seat is. */
function rides(rig: Rig, up: number, joy: number): { r: Row; drop: number } {
  const b = rig.person.build;
  const hips = b.thigh * 1.02;
  const r = sit(b, hips);
  // Where the root goes, so that the hips are on the seat; the feet never go under the grass.
  const drop = hips * SIZE - 0.13;
  const under = Math.max(0, (drop - up) / SIZE);
  for (const i of [0, 1]) {
    const s = i ? -1 : 1;
    put(r, PART.LEG0 + i * 3, s * b.hipW * 1.75, ankle(b) + under, b.thigh * (0.72 + under * 1.3));
    put(r, PART.LEG0 + i * 3 + 1, s * 0.5, 0.5, 1);
    put(r, PART.ARM0 + i * 2, s * b.shoulder * 0.42, hips + b.torso * 0.42, b.depth + (b.arm + b.fore) * 0.6);
    put(r, PART.ARM0 + i * 2 + 1, s, -0.7, -0.3);
  }
  put(r, PART.SPINE, 0.05 - 0.1 * joy, 0, 0);
  put(r, PART.NECK, -0.04 - 0.12 * joy, 0, 0);
  return { r, drop };
}

/** Angle of the plank: his end is on the grass until there is somebody on the other one, and then it goes with the page, and a little by itself. */
function plank(s: number, m: Moment): number {
  const alone = PLANK.most * ramp(s, 0.2, 0.75);
  const two = ramp(s, 3.05, 3.4);
  const rock = PLANK.most * Math.cos((s - 3.05) * 1.95 + Math.sin(m.pulse.time * 1.7) * 0.85 * two);
  return lerp(alone, rock, two) * (1 - ramp(s, 7.4, 8.1));
}

/** Before the violões: a child alone in his room, the garden, and the brother with whom everything else happens. */
export const infancia: Act = {
  length: track.length,
  camera({ x, tall }) {
    const here = Math.max(HOME.seat, inYard(x));
    const low = side(here, 0, tall, { height: 1.7, up: 0.05, fov: 33, wide: 10, near: 11 });
    // In through the window, with the eyes on the child, and then to his side.
    const into = flight(x, LONG, tall);
    const at = ramp(x, -1.2, 2.2);
    const eyes: Shot = { ...into, look: [lerp(into.look[0], HOME.seat + 0.25, at), lerp(into.look[1], 0.75, at), lerp(into.look[2], 0.1, at)], focus: [lerp(into.focus[0], 5, at), 12, 0.5] };
    const mat = side(HOME.seat, 0, tall, { height: 1.35, fov: 30, wide: 8.4, near: 10.2, ahead: 0.5 });
    const room = mixShots(mat, low, ramp(x, HOME.seat - 0.4, HOME.seat + 2.6));
    // The seesaw is as wide as the picture, so the camera goes to its middle.
    const s = x - TWIN.x;
    const mid = TWIN.middle - 0.05;
    const both: Shot = tall > 0.5
      ? { at: [mid, 2.25, 14.2], look: [mid, 2.1, -0.8], fov: 38, focus: [14.6, 5.5, 0.45] }
      : { at: [mid - 1.3, 1.95, 9.4], look: [mid - 1.3, 1.5, -0.8], fov: 33, focus: [10, 5, 0.7] };
    const yard = mixShots(room, both, ramp(s, -2.4, 0.6) * (1 - ramp(s, TWIN.long - 1.4, TWIN.long + 1.6)));
    return mixShots(eyes, yard, ramp(x, 0.9, HOME.seat - 0.2));
  },
  play(set, m) {
    const { x, pulse } = m;
    const { time } = pulse;
    const here = inYard(x);
    const s = x - TWIN.x;
    const gui = set.rig('gui-natal');
    const rafa = set.rig('rafa-natal');
    hide(gui, rafa);
    const there = x < track.length;
    const walk: Moment = { ...m, x: here };
    const angle = plank(s, m);

    // He is on the mat when the window opens. Then he gets up, and goes.
    if (there) {
      const up = ramp(x, HOME.seat - 0.5, HOME.seat + 0.35);
      if (x < HOME.seat + 0.36) {
        const b = gui.person.build;
        gui.visible = true;
        gui.root.scale.setScalar(SIZE);
        gui.root.position.set(HOME.seat, 0, 0.12);
        gui.root.rotation.set(0, lerp(0.55, (Math.PI / 2) * 0.74, up), 0);
        wear(gui.person, mixRows(plays(gui, time), stand(b), up));
      } else {
        const seated = ramp(s, -0.25, 0.55) * (1 - ramp(s, TWIN.long - 1.7, TWIN.long - 0.7));
        const beside = ramp(here, TWIN.x - 3.4, TWIN.x - 1.3) * (s < TWIN.long ? 1 : 1 - ramp(s, TWIN.long, TWIN.long + 2));
        const lift = PLANK.y - Math.sin(angle) * TWIN.half + PLANK.seat;
        const mode = rides(gui, lift, ramp(s, 3.6, 4.4));
        const on = { ...walk, rest: Math.max(m.rest, window(s, 0, TWIN.long - 0.2, 0.3)) };
        travel(gui, YARD, here, on, { z: lerp(0.3, TWIN.z + 0.62 * (1 - seated), beside), size: SIZE, then: (r) => (seated ? mixRows(r, mode.r, seated) : r) });
        // He sits turned to the other end.
        gui.root.position.x += seated * (Math.cos(angle) - 1) * TWIN.half;
        gui.root.position.y = lerp(gui.root.position.y, Math.max(lift - mode.drop, -0.04), seated);
        gui.root.rotation.y = lerp(gui.root.rotation.y, -Math.PI / 2 + 0.34, seated);
      }
    }

    // The other one: first only a head over the rail of the slide, and then down, and running to the empty seat.
    if (x > 15 && there) {
      const b = rafa.person.build;
      const down = clamp((s - 0.95) / 1.25);
      const run = ramp(s, 2.2, 3.15);
      const seat = ramp(s, 3.0, 3.5) * (1 - ramp(s, TWIN.long - 2.1, TWIN.long - 1.3));
      if (s < 2.2) {
        const p = slideAt(down * down * 0.6 + down * 0.4);
        const peek = ramp(x, 18.5, 19.6);
        rafa.visible = true;
        rafa.root.scale.setScalar(SIZE);
        const hips = b.thigh * 0.5;
        const go = ramp(s, 0.35, 0.95);
        rafa.root.position.set(lerp(SLIDE.x - 0.62, p.x, go), lerp(SLIDE.top - 0.4 * (1 - peek), p.y - 0.02, go), SLIDE.z);
        rafa.root.rotation.set(0, lerp(0.75, Math.PI / 2 - 0.12, go), 0);
        // Hidden behind the boards until his brother is near.
        const low = sit(b, b.leg * 0.45);
        put(low, PART.SPINE, 0.5, 0, 0);
        const wave = mixRows(mixRows(low, stand(b), peek), cheer(stand(b), b, 0.9), window(s, -1.6, 0.3, 0.5) * (0.75 + 0.25 * Math.sin(time * 7)));
        const slides = sit(b, hips);
        for (const i of [0, 1]) { put(slides, PART.LEG0 + i * 3, (i ? -1 : 1) * b.hipW * 1.5, ankle(b) + Math.sin(p.tilt) * b.leg * 0.86, b.leg * 0.9); put(slides, PART.LEG0 + i * 3 + 1, 0, 1, 0.3); put(slides, PART.LEG0 + i * 3 + 2, -0.7 - p.tilt, 0, 0); }
        put(slides, PART.LEAN, -p.tilt * -0.5, 0, 0);
        put(slides, PART.SPINE, -0.16, 0, 0);
        wear(rafa.person, mixRows(wave, cheer(slides, b, 0.85), go));
      } else {
        const left = TWIN.middle - Math.cos(angle) * TWIN.half;
        const lift = PLANK.y + Math.sin(angle) * TWIN.half + PLANK.seat;
        const mode = rides(rafa, lift, ramp(s, 3.6, 4.4));
        // After the seesaw he has to run a little, to be one step behind again.
        const back = ramp(s, TWIN.long - 1.4, TWIN.long + 3.4);
        const [from, to] = [lerp(SLIDE.x + SLIDE.long + 0.1, TWIN.middle - TWIN.half, run), here - 0.95];
        const place = s < TWIN.long - 1.4 ? from : lerp(TWIN.middle - TWIN.half, to, back);
        const z = s < TWIN.long - 1.4 ? lerp(SLIDE.z + 0.1, TWIN.z + 0.72 * (1 - seat), ramp(s, 2.2, 2.75)) : lerp(TWIN.z + 0.72 * (1 - seat), -0.45, back);
        const moving = (run > 0.01 && run < 0.99) || (back > 0.01 && s < TWIN.long + 3.4);
        travel(rafa, YARD, place, { ...walk, rest: moving ? 0 : s > TWIN.long + 3 ? m.rest : 1 }, { z, size: SIZE, shift: 0.31, energy: moving ? 1.25 : 1, then: (r) => (seat ? mixRows(r, mode.r, seat) : r) });
        rafa.root.position.x = lerp(place, left, seat);
        rafa.root.position.y = lerp(rafa.root.position.y, Math.max(lift - mode.drop, -0.04), seat);
        rafa.root.rotation.y = lerp(rafa.root.rotation.y, Math.PI / 2 - 0.34, seat);
      }
    }

    const board = set.rig('gangorra');
    board.visible = true;
    board.root.rotation.z = -angle;

    // Two swings, with nobody on them. The wind is the same, but they never go together.
    for (const i of [0, 1]) set.rig(`balanco-${i}`).root.rotation.x = 0.11 * Math.sin(time * 1.5 + i * 1.1) + 0.03 * Math.sin(time * 0.7 + i);

    // The train goes on while there is a child to look at it.
    const train = set.rig('trem');
    for (const [i, name] of ['maquina', 'vagao-0', 'vagao-1'].entries()) {
      const a = time * 0.62 - i * 0.36;
      const [cx, cz] = [Math.cos(a), Math.sin(a)];
      const it = train.get(name);
      it.position.set(RAILS.x + RAILS.rx * cx, 0.05, RAILS.z + RAILS.rz * cz);
      it.rotation.set(0, Math.atan2(-RAILS.rz * cx, -RAILS.rx * cz), 0);
    }
    // The block that he is about to put on the tower. It stays on the mat when he gets up.
    const brick = set.rig('bloco');
    brick.visible = there;
    if (gui.visible && x < HOME.seat + 0.36) {
      const held = 1 - ramp(x, HOME.seat - 0.6, HOME.seat - 0.1);
      gui.person.arms[0].end.getWorldPosition(HAND);
      brick.root.position.set(lerp(HOME.seat + 0.62, HAND.x, held), lerp(0.19, HAND.y + 0.02, held), lerp(0.62, HAND.z + 0.1, held));
      brick.root.rotation.set(0, 0.5, 0.12 * held);
    } else { brick.root.position.set(HOME.seat + 0.62, 0.19, 0.62); brick.root.rotation.set(0, 0.5, 0); }
  },
  dress(set) {
    // The wall in front of the room is only there for who comes in through the window: from the side it has no back.
    const paper = new MeshBasicNodeMaterial({ side: FrontSide });
    paper.color.set('#C4DFE8');
    const front = new Mesh(new PlaneGeometry(HOME.wall, 11), paper);
    front.position.set(HOME.wall / 2, 5.5, 3.3);
    front.rotation.y = Math.PI;
    set.extra.add(front);
  },
};
