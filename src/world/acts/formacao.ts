import { GATES, GRAD, JOURNEY } from '../../app/domain/journey.ts';
import { PART, type Row, mixRows, put } from '../puppet.ts';
import type { Act } from '../world.ts';
import { clamp, hide, lerp, mixShots, ramp, side, travel, window } from './common.ts';

const { track } = JOURNEY.find((s) => s.id === 'formacao')!;
export const CAPS = 5;
/** The stage at USCS, and the step in front of it. */
export const STAGE = { wide: 4.9, step: 0.98 } as const;
/** Who takes the picture: beside the stage, turned to it. */
export const CAMERA = { x: 1.55, z: 1.0 } as const;
/** The five balls of MIT, from the middle of its gate. */
export const CRADLE = { x: -0.95, z: -1.35, high: 1.78, wide: 2.5, deep: 0.8, long: 1.16 } as const;
/** Business, at Insper: columns of coins that go up from one year to the next, a line over them, and the case of who works with it. */
export const TRADE = { x: -0.95, z: -1.5, base: 0.16, gap: 0.5, r: 0.205, coin: 0.085, columns: [3, 5, 8, 12, 17] } as const;
export const topOf = (c: number): number => TRADE.base + TRADE.columns[c] * TRADE.coin;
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
    const c = GRAD.x + lerp(-0.85, 0.5, tall);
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
    // He passes, and the first ball falls. What it does arrives at the last one.
    const swing = Math.sin(pulse.time * 2.7) * 0.72 * ramp(gx, GATES[1] - 4.2, GATES[1] - 2.8);
    const balls = set.rig('pendulo');
    balls.get('bola0').rotation.z = -Math.max(0, swing);
    balls.get('bola4').rotation.z = Math.max(0, -swing);

    // The coins fall into their columns, from the lowest to the highest one, and then the line goes up over them.
    const near = clamp((gx - GATES[2] + 5.4) / 3.2);
    const coins = set.rig('moedas');
    let n = 0;
    const all = TRADE.columns.reduce((a, b) => a + b, 0);
    for (const [c, high] of TRADE.columns.entries()) for (let i = 0; i < high; i++, n++) {
      const t = clamp((near * 1.18 - (n / all) * 0.86) / 0.14);
      const it = coins.get(`moeda${c}-${i}`);
      it.position.y = TRADE.base + (i + 0.5) * TRADE.coin + (1 - t * t) * 1.3;
      it.scale.setScalar(Math.max(0.001, ramp(t, 0, 0.25)));
    }
    const line = set.rig('alta');
    for (let i = 0; i < TRADE.columns.length; i++) line.get(`trecho${i}`).scale.setScalar(Math.max(0.001, ramp(near, 0.62 + i * 0.075, 0.72 + i * 0.075)));
    // The months of the course that is still going on. The last one is the one of today.
    const months = set.rig('meses');
    const done = started();
    for (let i = 0; i < COURSE; i++) {
      const on = i < done ? ramp(gx, GATES[2] - 3.6 + i * 0.13, GATES[2] - 3.2 + i * 0.13) : 0;
      months.get(`mes${i}`).scale.set(1, 1, Math.max(0.0001, on * (i === done - 1 && done < COURSE ? 1.5 + Math.sin(pulse.time * 3) : 1)));
      months.get(`mes${i}`).position.z = on > 0 ? 0 : -0.06;
    }
    return { flash: since > -0.12 && since < 0.8 ? (since < 0 ? 1 + since / 0.12 : clamp(1 - since / 0.8) ** 2) * 0.6 : 0 };
  },
};
