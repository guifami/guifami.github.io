import { GATES, GRAD, JOURNEY } from '../../app/domain/journey.ts';
import { PART, type Row, mixRows, put } from '../puppet.ts';
import type { Act } from '../world.ts';
import { clamp, hide, lerp, mixShots, ramp, side, travel, window } from './common.ts';

const { track } = JOURNEY.find((s) => s.id === 'formacao')!;
const CAPS = 7;

/** Where he is on the way: he waits at the stage while the visitor sees the picture being taken, and then catches up. */
export function place(x: number): number {
  const { from, up, down, back } = GRAD;
  if (x <= from || x >= back) return x;
  if (x < up) return lerp(from, GRAD.x, (x - from) / (up - from));
  return x < down ? GRAD.x : lerp(GRAD.x, back, (x - down) / (back - down));
}

export const formacao: Act = {
  length: track.length,
  camera({ x, tall }) {
    const gx = place(x);
    const at = GATES.reduce((a, b) => (Math.abs(b - 1.6 - gx) < Math.abs(a - 1.6 - gx) ? b : a));
    const walk = side(gx, 0, tall, { wide: 10.4, fov: 32, height: 1.85 });
    // In front of a gate the camera waits for the eyes to read the name.
    const gate = mixShots(walk, side(lerp(gx, at - 1.4, 0.55), 0, tall, { wide: 10.4, fov: 32, height: 1.9 }), window(gx, at - 3, at - 0.4, 1) * (1 - tall));
    // For the picture it comes near, a little below his eyes.
    const c = GRAD.x + lerp(-1.05, 0.22, tall);
    const near = { at: [c, lerp(1.55, 2.55, tall), lerp(6.5, 8.6, tall)], look: [c, lerp(1.72, 2.75, tall), GRAD.z], fov: lerp(31, 36, tall), focus: [lerp(7.8, 9.9, tall), 4.2, 0.8] } as ReturnType<typeof side>;
    return mixShots(gate, near, window(x, GRAD.up + 0.2, GRAD.down + 0.7, 1.3));
  },
  play(set, m) {
    const { x, pulse } = m;
    const { from, up, down, back, robe, click, plain, z, high } = GRAD;
    const gx = place(x);
    const inside = Math.min(clamp((x - from) / (up - from)), 1 - clamp((x - down) / ((back - down) * 0.24)));
    const gz = lerp(0.12, z, inside);
    // Two steps.
    const step = (at: number) => ramp(-gz, at - 0.07, at + 0.07);
    const gowned = x > robe && x < plain;
    hide(set.rig('gui-hoje'), set.rig('gui-formando'));
    const gui = set.rig(gowned ? 'gui-formando' : 'gui-hoje');
    const on = window(x, up, down, 0.25);
    const poses = window(x, robe + 0.65, plain - 0.55, 0.35);
    const joy = Math.abs(Math.sin(pulse.tick * (Math.PI / 8))) * ramp(x, click + 0.5, click + 1.1);
    travel(gui, track, gx, { ...m, rest: Math.max(m.rest, on) }, {
      z: gz, lift: (high / 2) * (step(0.2) + step(0.55)),
      then: poses ? (r, rig) => {
        const b = rig.person.build;
        const s = r.slice() as Row;
        const y = b.leg + b.torso;
        // The diploma up, and the other hand on the cap.
        put(s, PART.ARM0, b.shoulder + 0.3, y + 0.33 + joy * 0.05, 0.12); put(s, PART.ARM0 + 1, 1, -0.3, 0.15);
        put(s, PART.ARM1, -b.shoulder - 0.13, y + 0.31, 0.13); put(s, PART.ARM1 + 1, -1, 0.1, 0.1);
        s[PART.SPINE * 3 + 2] += 0.05; s[PART.NECK * 3 + 2] -= 0.07;
        return mixRows(r, s, poses);
      } : undefined,
    });
    // He turns around once, and comes back dressed for the day. After the picture he does it again.
    const spin = ramp(x, robe - 0.5, robe + 0.5) + ramp(x, plain - 0.5, plain + 0.5);
    const { rotation } = gui.root;
    rotation.y = lerp(rotation.y, 0.16, on) + spin * Math.PI * 2;
    // The light of the click is seen on the umbrella and then on the whole picture, once.
    const since = x - click;
    set.rig('clarao').visible = since > -0.2 && since < 0.7;

    // The degree is done: after the picture the caps go up, and stay in the air.
    const air = ramp(x, click + 0.25, click + 1.5);
    for (let i = 0; i < CAPS; i++) {
      const it = set.rig(`capelo${i}`).root;
      const [a, b] = [Math.sin(i * 2.4), Math.cos(i * 1.7)];
      const float = Math.sin(pulse.time * 1.1 + i) * 0.07 * air;
      const s = i - (CAPS - 1) / 2;
      it.position.set(GRAD.x + s * lerp(0.3, 0.72, air), lerp(0.7, 2.62 + (i % 3) * 0.36 + a * 0.1 - Math.abs(s) * 0.12, air) + float, -2.0 + b * 0.3);
      it.rotation.set(0.35 * a * air, air * (2 + i) + pulse.time * 0.12, 0.4 * b * air);
      it.scale.setScalar(Math.max(0.001, ramp(air, 0.02, 0.3)));
    }
    // Rings that turn one inside the other: nothing here stands still.
    const turn = x * 0.5 + pulse.time * 0.35;
    set.rig('anel0').root.rotation.set(turn, 0.4, 0);
    set.rig('anel1').root.rotation.set(0.5, turn * 1.3, 0.3);
    set.rig('anel2').root.rotation.set(0.2, 0, -turn * 1.1);
    // The last course is still going on: its last block is on the way.
    const last = set.rig('bloco').root;
    const near = ramp(x, GATES[2] - 4, GATES[2] - 1.2);
    last.position.set(GATES[2] + 1.02, lerp(4.2, 2.32, near) + Math.sin(pulse.time * 1.3) * 0.07, -1.5);
    last.rotation.set(0, lerp(1.4, 0.15, near), lerp(0.5, 0.08, near));
    return { flash: since > -0.12 && since < 0.8 ? (since < 0 ? 1 + since / 0.12 : clamp(1 - since / 0.8) ** 2) * 0.6 : 0 };
  },
};
