import { JOURNEY, SWAP } from '../../app/domain/journey.ts';
import type { Shot } from '../look.ts';
import { plays } from '../puppet.ts';
import type { Act, Moment, Rig } from '../world.ts';
import { ease, lerp, mixShots, ramp, side, travel, window } from './common.ts';

const { track } = JOURNEY.find((s) => s.id === 'troca')!;
/** Where the instruments wait, and how big they are there. */
export const REST = { z: -1.62, y: 0.62, k: 1.3 } as const;

/** One of the two: he stops in front of the stand, the instrument comes to his back while he turns around, and the violão goes to the stand. */
function swap(before: Rig, after: Rig, fresh: Rig, old: Rig, m: Moment, at: number, mark: number, z: number, late: number, shift: number): void {
  const x = m.x - late;
  const near = ramp(x, SWAP.from - 0.9, SWAP.from) * (1 - ramp(x, SWAP.to + 0.1, SWAP.to + 1.3));
  const comes = ease((x - SWAP.from) / (SWAP.half - SWAP.from));
  const goes = ease((x - SWAP.half) / (SWAP.to - SWAP.half));
  const done = x >= SWAP.half;
  const who = done ? after : before;
  (done ? before : after).visible = false;
  const place = lerp(at, mark, near);
  const turn = ramp(x, SWAP.half - 0.42, SWAP.half + 0.42);
  travel(who, track, place, { ...m, rest: Math.max(m.rest, near) }, { z: lerp(z, 0.12, near), shift, aside: lerp(0.74, 0.3, near) });
  who.root.rotation.y += turn * Math.PI * 2;
  who.root.position.y += Math.sin(turn * Math.PI) * 0.16;
  // From the stand to the back, and from the back to the stand.
  const fly = (it: Rig, t: number): void => {
    it.root.position.set(lerp(mark, place, t), lerp(REST.y, 0.62, t) + Math.sin(t * Math.PI) * 0.75, lerp(REST.z, 0.0, t));
    it.root.rotation.set(lerp(-0.16, 0.05, t), t * Math.PI * 2, lerp(0, -0.55, t));
    it.root.scale.setScalar(lerp(REST.k, 0.86, t));
  };
  fresh.visible = !done;
  if (!done) fly(fresh, comes);
  old.visible = done;
  if (done) fly(old, 1 - goes);
}

export const troca: Act = {
  length: track.length,
  camera({ x, tall }) {
    const walk = side(x, 0, tall, { height: 1.6 });
    // The picture on the wall first, and then the two of them with their new instruments.
    const picture: Shot = { at: [SWAP.picture + 0.2, lerp(2.3, 2.7, tall), lerp(8.0, 10.6, tall)], look: [SWAP.picture + 0.1, lerp(1.95, 2.1, tall), -2.6], fov: lerp(31, 34, tall), focus: [lerp(10.6, 13, tall), 5.5, 0.5] };
    const middle = (SWAP.gui + SWAP.rafa) / 2;
    const both: Shot = { at: [middle + 0.1, lerp(1.75, 2.2, tall), lerp(7.6, 9.8, tall)], look: [middle + 0.05, lerp(1.35, 1.65, tall), -0.6], fov: lerp(28, 34, tall), focus: [lerp(7.9, 10, tall), 4.2, 0.55] };
    return mixShots(mixShots(walk, picture, window(x, 2.6, 5.9, 1.1)), both, window(x, SWAP.from - 0.3, SWAP.to + 0.3, 0.8));
  },
  play(set, m) {
    const { x, pulse } = m;
    swap(set.rig('gui-licao'), set.rig('gui-festival'), set.rig('baixo'), set.rig('violao-gui'), m, x, SWAP.gui, 0.08, 0, 0);
    swap(set.rig('rafa-licao'), set.rig('rafa-festival'), set.rig('guitarra'), set.rig('violao-rafa'), m, x - 1.05, SWAP.rafa, -0.5, 0.22, 0.31);
    // The grandfather, young again, keeps the beat with his whole body, and looks at who passes.
    const old = set.rig('avo-jovem');
    old.reset();
    old.visible = true;
    const beat = pulse.tick / 4;
    old.get('neck').rotation.y += lerp(-0.4, 0.45, ramp(x, 1.5, 7.5));
    old.get('neck').rotation.x += Math.sin(beat * Math.PI * 2) * 0.05;
    old.get('spine').rotation.z += Math.sin(beat * Math.PI) * 0.035;
    plays(old.person, pulse.tick, 1, { bass: true });
  },
};
