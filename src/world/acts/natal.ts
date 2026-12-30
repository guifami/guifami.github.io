import { HALL, JOURNEY, NOEL, SOFA, STRINGS } from '../../app/domain/journey.ts';
import { PART, type Row, mixRows, nudge, plays, put } from '../puppet.ts';
import type { Act, Moment, Rig } from '../world.ts';
import { calm, clamp, ease, lerp, mixShots, ramp, side, travel, window } from './common.ts';

const { track } = JOURNEY.find((s) => s.id === 'natal')!;

/** Where each of the two is when the path is at `x`: they stop in front of Santa, and then catch up. */
export const waits = (x: number, stop: number): number => (x < stop ? x : x < NOEL.to ? stop : x < NOEL.back ? lerp(stop, NOEL.back, (x - NOEL.to) / (NOEL.back - NOEL.to)) : x);

/** They ask as only children do: on the tips of their toes, with both hands, and a hop when the wish comes out. */
function asks(r: Row, rig: Rig, m: Moment, on: number, shift: number): Row {
  if (on <= 0) return r;
  const b = rig.person.build;
  const beat = Math.sin((m.pulse.tick / 4) * Math.PI * 2 + shift * 5);
  const wish = ramp(m.x, NOEL.dream - 0.5, NOEL.dream) * (1 - ramp(m.x, NOEL.send, NOEL.send + 0.6));
  const s = r.slice() as Row;
  const y = b.leg + b.torso * 0.8;
  const long = b.arm + b.fore;
  for (const i of [0, 1]) {
    const k = i ? -1 : 1;
    // Hands together while they ask, and then up, for joy.
    const joy = ramp(m.x, NOEL.send, NOEL.send + 0.5);
    put(s, PART.ARM0 + i * 2, k * lerp(b.shoulder * 0.34, b.shoulder + long * 0.35, joy), y + lerp(0.02 + beat * 0.02, long * (0.72 + 0.12 * beat * k), joy), lerp(b.depth + long * 0.52, 0.12, joy));
    put(s, PART.ARM0 + i * 2 + 1, k, lerp(-0.9, -0.3, joy), -0.3);
  }
  s[PART.NECK * 3] -= 0.2;
  s[PART.NECK * 3 + 2] += beat * 0.05 * wish;
  s[PART.SPINE * 3] -= 0.05;
  return mixRows(r, s, on);
}

export const natal: Act = {
  length: track.length,
  camera({ x, tall }) {
    // Seen by who is five years old: low, and with everything above.
    const low = side(x, calm(track, x) * 0.55, tall, { height: 1.75, up: 0.1, fov: 33, wide: 10, near: 11 });
    const chord = side(lerp(x, HALL + 21.4, 0.55), 0, tall, { height: 1.35, fov: 26, wide: 9.2, near: 10 });
    // The throne, the two of them, and the dream over their heads.
    const t = clamp((x - NOEL.stop) / (NOEL.to - NOEL.stop));
    const throne = side(lerp(NOEL.at - 1.75, NOEL.at - 1.1, t), 0, tall, { height: 1.85, fov: 29, wide: 9.4, near: 11.4, ahead: 0 });
    const ask = tall > 0.5 ? { ...throne, at: [NOEL.at - 1.2, 2.5, 12.6], look: [NOEL.at - 1.2, 2.35, -0.6], fov: 34, focus: [12.6, 5.2, 0.5] } as typeof throne : { ...throne, focus: [10.6, 5.2, 0.7] } as typeof throne;
    return mixShots(mixShots(low, ask, window(x, NOEL.stop - 0.6, NOEL.to + 0.5, 1.1)), chord, window(x, HALL + 20.6, HALL + 24.6, 1.2) * 0.85);
  },
  play(set, m) {
    const { x, pulse } = m;
    const on = window(x, STRINGS.from, STRINGS.to, 0.4);
    const [gx, rx] = [waits(x, NOEL.stop), waits(x, NOEL.stop + 0.4) - 0.95];
    const asking = window(x, NOEL.stop + 0.1, NOEL.to + 0.1, 0.35);
    const hop = (shift: number) => asking * Math.max(0, Math.sin((pulse.tick / 4) * Math.PI * 2 + shift)) * 0.11 * (window(x, NOEL.dream, NOEL.dream + 0.6, 0.3) + ramp(x, NOEL.send, NOEL.send + 0.4));
    const still = { ...m, rest: Math.max(m.rest, asking) };
    travel(set.rig('gui-natal'), track, gx, still, { z: lerp(0.3, STRINGS.z, on), size: 1.22, aside: lerp(0.74, 0.78, asking), chest: 0.3 * asking, lift: hop(0), then: (r, rig) => asks(r, rig, m, asking, 0) });
    travel(set.rig('rafa-natal'), track, rx, still, { z: lerp(-0.45, STRINGS.z - 0.06, window(rx, HALL + 10.8, STRINGS.to + 1.4, 0.4)), size: 1.22, shift: 0.31, aside: lerp(0.74, 0.78, asking), chest: 0.3 * asking, lift: hop(2.2), then: (r, rig) => asks(r, rig, m, asking, 0.31) });

    // Santa bends to listen, laughs with his whole belly, and shows them the way.
    const noel = set.rig('noel');
    noel.visible = x < HALL + 12;
    if (noel.visible) {
      noel.reset();
      const listen = window(x, NOEL.stop - 0.5, NOEL.laugh, 0.5);
      const laugh = window(x, NOEL.laugh, NOEL.send + 0.2, 0.25);
      const send = ramp(x, NOEL.send, NOEL.send + 0.6);
      const ho = Math.sin(pulse.time * 13) * laugh;
      noel.get('spine').rotation.x += listen * 0.14 - laugh * 0.1 + ho * 0.022;
      noel.get('spine').rotation.y += lerp(-0.18, 0.4, send);
      noel.get('neck').rotation.x += listen * 0.1 - laugh * 0.16 + Math.sin(pulse.time * 1.3) * 0.025;
      noel.get('neck').rotation.y += lerp(clamp((gx - NOEL.at) * 0.16, -0.42, 0.42), 0.5, send);
      noel.get('neck').rotation.z += Math.sin(pulse.tick * (Math.PI / 8)) * 0.04;
      nudge(noel.person, 0, [0.12 * send + 0.012 * Math.sin(pulse.time * 1.7), 0.2 * send + 0.014 * Math.sin(pulse.time * 1.3) + ho * 0.012, 0.03 * send], [0, 0, 0.3 * send + 0.05 * Math.sin(pulse.time * 1.7 - 0.5)]);
    }

    // The dream grows from three small clouds, and becomes true when he sends the presents.
    const dream = ramp(x, NOEL.dream, NOEL.dream + 0.45) * (1 - ramp(x, NOEL.send + 0.1, NOEL.send + 0.6));
    const cloud = set.rig('sonho');
    const mid = NOEL.stop - 0.72;
    cloud.visible = dream > 0.01;
    cloud.root.position.set(mid - 0.1, 3.5 + Math.sin(pulse.time * 1.4) * 0.04, -0.5);
    cloud.root.scale.setScalar(Math.max(0.001, dream * (1 + 0.02 * pulse.kick)) * 0.86);
    cloud.root.rotation.z = Math.sin(pulse.time * 0.9) * 0.02;
    for (let i = 0; i < 3; i++) {
      const dot = set.rig(`sonho-${i}`);
      const pop = ramp(x, NOEL.dream - 0.3 + (2 - i) * 0.1, NOEL.dream - 0.1 + (2 - i) * 0.1) * (1 - ramp(x, NOEL.send + 0.1, NOEL.send + 0.5));
      dot.visible = pop > 0.01;
      dot.root.position.set(mid + [0.12, 0.06, 0.0][i], [2.62, 2.38, 2.2][i] + Math.sin(pulse.time * 1.6 + i) * 0.02, -0.35);
      dot.root.scale.setScalar(Math.max(0.001, pop));
    }

    // Two presents fly out of the sack, one after the other, and wait on the couch.
    for (const [i, name, dx, lean] of [[0, 'presente-gui', -0.75, 0.13], [1, 'presente-rafa', 0.8, -0.12]] as const) {
      const it = set.rig(name);
      const t = clamp((x - NOEL.send - 0.25 - i * 0.45) / 4.4);
      const go = ease(t);
      it.visible = t > 0;
      if (!it.visible) continue;
      const [ax, ay, az] = [NOEL.at + 1.95, 1.7, NOEL.z + 0.15];
      it.root.position.set(lerp(ax, HALL + SOFA.x + dx, go), lerp(ay, 2.78, go) + Math.sin(go * Math.PI) * 1.1, lerp(az, SOFA.z + 0.42, go) + Math.sin(go * Math.PI) * 1.2);
      it.root.scale.setScalar(lerp(0.25, 2.45, ease(t * 1.5)));
      it.root.rotation.set(lerp(0, -0.24, go), (1 - go) * Math.PI * 4 + 0.1, lean + Math.sin(go * Math.PI) * 0.5);
    }

    // Grandpa plays without any hurry, and looks at who comes.
    const old = set.rig('avo');
    old.reset();
    old.visible = true;
    old.get('neck').rotation.y += lerp(-0.45, 0.35, ramp(x, HALL + 20.5, HALL + 25)) - 0.2;
    old.get('neck').rotation.x += Math.sin(pulse.tick * (Math.PI / 8)) * 0.05;
    plays(old.person, pulse.tick * 0.5, 1);
  },
};
