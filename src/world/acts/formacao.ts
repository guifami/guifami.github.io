import { GATES, GRAD, JOURNEY } from '../../app/domain/journey.ts';
import { PART, type Row, mixRows, put } from '../puppet.ts';
import type { Act } from '../world.ts';
import { clamp, hide, lerp, mixShots, ramp, side, travel, window } from './common.ts';

const { track } = JOURNEY.find((s) => s.id === 'formacao')!;
export const CAPS = 5;
/** The front of the stage at USCS: one byte, in tiles that turn. */
export const BYTE = { wide: 4.9, step: 0.98, tile: 0.43 } as const;
/** From the middle of the stage to the middle of each bit, the biggest one first. */
export const bitAt = (i: number): number => (i < 4 ? -1 : 1) * (BYTE.step / 2 + 0.055 + (BYTE.wide - BYTE.step) / 8 * ((i < 4 ? 3 - i : i - 4) + 0.45));
/** What the byte says at the end: the letter G. */
const NAME = 'G'.charCodeAt(0);
/** The five balls of MIT, from the middle of its gate. */
export const CRADLE = { x: -0.95, z: -1.35, high: 1.78, wide: 2.5, deep: 0.8, long: 1.16 } as const;
/** The sheets of Insper, and how high the chart goes in each column. */
export const SHEETS = { cols: 7, rows: 5, cell: 0.29, x: -0.95, y: 1.13, z: -1.6, chart: [1, 2, 2, 3, 3, 4, 5] } as const;
/** What came out of each gate, on its right. */
export const FRAME = { x: 2.06, y: 1.5, z: -2.2, w: 2.5 } as const;
/** From June 2026 to December 2027, in months, and how many of them have already started for who visits today. */
export const COURSE = 19;
const started = (now = new Date()): number => clamp((now.getFullYear() - 2026) * 12 + now.getMonth() - 5 + 1, 0, COURSE);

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
    // On the stage it comes near, a little below his eyes.
    const c = GRAD.x + lerp(-0.25, 1.4, tall);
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
    // He turns around once, and comes back dressed for the day. After the caps he does it again.
    const spin = ramp(x, robe - 0.5, robe + 0.5) + ramp(x, plain - 0.5, plain + 0.5);
    const { rotation } = gui.root;
    rotation.y = lerp(rotation.y, 0.16, on) + spin * Math.PI * 2;
    // The degree is done: the caps go up, and stay in the air.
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
    // The byte counts with his steps. It stops at the first letter of his name.
    const count = NAME * clamp((x - 4.6) / (click - 4.6));
    const byte = set.rig('byte');
    for (let i = 0; i < 8; i++) {
      const bit = (n: number) => (Math.min(NAME, n) >> (7 - i)) & 1;
      byte.get(`bit${i}`).rotation.x = Math.PI * lerp(bit(Math.floor(count)), bit(Math.floor(count) + 1), ramp(count % 1, 0.62, 1));
    }

    // He passes, and the first ball falls. What it does arrives at the last one.
    const swing = Math.sin(pulse.time * 2.7) * 0.72 * ramp(gx, GATES[1] - 4.2, GATES[1] - 2.8);
    const balls = set.rig('pendulo');
    balls.get('bola0').rotation.z = -Math.max(0, swing);
    balls.get('bola4').rotation.z = Math.max(0, -swing);

    // One column after the other, the paper turns into the screen.
    const sheets = set.rig('folhas');
    const turned = clamp((gx - GATES[2] + 4.4) / 3.6) * (SHEETS.cols + 2.4);
    for (let c = 0; c < SHEETS.cols; c++) for (let r = 0; r < SHEETS.rows; r++) sheets.get(`folha${c}-${r}`).rotation.y = Math.PI * ramp(turned, c + r * 0.22, c + r * 0.22 + 1.3);
    // The months of the course that is still going on. The last one is the one of today.
    const months = set.rig('meses');
    const done = started();
    for (let i = 0; i < COURSE; i++) {
      const on = i < done ? ramp(gx, GATES[2] - 3.6 + i * 0.13, GATES[2] - 3.2 + i * 0.13) : 0;
      months.get(`mes${i}`).scale.set(1, 1, Math.max(0.0001, on * (i === done - 1 && done < COURSE ? 1.5 + Math.sin(pulse.time * 3) : 1)));
      months.get(`mes${i}`).position.z = on > 0 ? 0 : -0.06;
    }
  },
};
