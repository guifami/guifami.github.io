import { JOURNEY, LEADS, PHONE, SERVICES } from '../../app/domain/journey.ts';
import { type SceneInfo, type Shot, mixInfo } from '../look.ts';
import { PART, type Row, mixRows, put, sit, stand, wear } from '../puppet.ts';
import type { Act, Moment, Rig } from '../world.ts';
import { clamp, ease, hide, lerp, mixShots, office, ramp, side, travel, window } from './common.ts';

const { track } = JOURNEY.find((s) => s.id === 'pix')!;
const frac = (v: number) => v - Math.floor(v);

/** Daylight, for the floor where the squad works. */
const DAY: Partial<SceneInfo> = {
  key: { from: [6, 9, 9], to: [0, 0.8, -1.8], color: '#FFF3E0', power: 0.95, reach: 9, soft: 3 },
  rim: { from: [0.6, 0.6, -0.9], color: '#CFE6FF', power: 1.0 },
  sky: { top: '#C9DCEE', horizon: '#EEF1F3', ground: '#A9B2BE', power: 0.5 },
  fog: { color: '#D5DFEA', from: 18, to: 60 },
  exposure: 0.74, bloom: 0.06,
};

const [SEATED, BENCH] = [['ios-1', 'ios-2', 'java', 'android-1', 'android-2'], ['qa-1', 'qa-2', 'qa-3']];
const AGENTS = ['procura', 'conserta', 'confere'] as const;

/** Values that a click changes at once, and that the eye follows: they get to their goal in a third of a second. */
const seen = new Map<string, number>();
let clock = 0;
let dt = 0;
function follow(key: string, goal: number, speed = 5): number {
  const v = dt <= 0 || !seen.has(key) ? goal : lerp(seen.get(key)!, goal, 1 - Math.exp(-dt * speed));
  seen.set(key, v);
  return v;
}

/** The squad listens to who leads it: heads turn, somebody takes notes, and the QAs go on with their work. */
function team(set: Parameters<Act['play']>[0], m: Moment, gx: number, gz: number): void {
  const { pulse } = m;
  [...SEATED, ...BENCH].forEach((id, i) => {
    const it = set.rig(id);
    it.visible = m.x < 24;
    if (!it.visible) return;
    const b = it.person.build;
    const { x, z } = it.root.position;
    const turn = it.root.rotation.y;
    const works = Math.sin(pulse.tick * (Math.PI / (i % 2 ? 2 : 3)) + i * 1.7);
    const seated = i < SEATED.length;
    const r = seated ? sit(b, 0.62) : stand(b, Math.sin(pulse.time * 1.6 + i));
    const top = seated ? 0.95 : 1.1;
    const [near, far] = seated ? [0.17, 0.36] : [0.15, 0.4];
    for (const s of [1, -1]) {
      const hand = PART.ARM0 + (s > 0 ? 0 : 2);
      // One of them asks for the floor, and another one thinks with a hand on the chin.
      if (id === 'ios-2' && s > 0) { put(r, hand, 0.24, b.leg * 0.2 + 1.42 + works * 0.02, 0.12); put(r, hand + 1, 1, -0.4, -0.4); }
      else if (id === 'java' && s < 0) { put(r, hand, -0.05, 0.98 + b.torso * 0.16, 0.24); put(r, hand + 1, -1, -0.8, 0); }
      else { put(r, hand, s * near + works * 0.015, top + Math.max(0, works * s) * 0.03, far); put(r, hand + 1, s, -0.7, -0.4); }
    }
    let look = Math.atan2(gx - x, gz - z) - turn;
    look = Math.atan2(Math.sin(look), Math.cos(look));
    const care = seated ? 1 : 0.35;
    r[PART.NECK * 3 + 1] += clamp(look * 0.72, -0.95, 0.95) * care;
    r[PART.SPINE * 3 + 1] += clamp(look * 0.24, -0.32, 0.32) * care;
    r[PART.NECK * 3] += 0.04 + 0.05 * Math.max(0, Math.sin(pulse.time * 1.9 + i * 2.1)) + (seated ? 0 : 0.14);
    wear(it.person, r);
  });
}

/** He explains: one hand shows the board, and the other one goes with the words. */
function explains(r: Row, rig: Rig, m: Moment): Row {
  const b = rig.person.build;
  const s = r.slice() as Row;
  const y = b.leg + b.torso;
  const long = b.arm + b.fore;
  const say = Math.sin(m.pulse.time * 2.3);
  const next = 0.5 + 0.5 * Math.sin(m.x * 1.9);
  put(s, PART.ARM0, b.shoulder + long * 0.66, y + lerp(0.05, 0.3, next) + say * 0.02, 0.12); put(s, PART.ARM0 + 1, 0.3, -1, -0.2);
  put(s, PART.ARM1, -0.16 - 0.05 * say, y - 0.24 + 0.06 * Math.max(0, say), 0.36); put(s, PART.ARM1 + 1, -1, -0.7, -0.2);
  s[PART.NECK * 3] += say * 0.04;
  s[PART.NECK * 3 + 1] += lerp(0.1, 0.42, next);
  s[PART.SPINE * 3 + 1] += say * 0.05;
  return s;
}

export const pix: Act = {
  length: track.length,

  light: (m, info) => mixInfo({ ...info, ...DAY }, info, ramp(m.x, 10.4, 14)),

  camera({ x, tall, state }) {
    const walk = side(x, 0, tall, { wide: 10.2, fov: 32 });
    // The board, the table, and who leads.
    const c = lerp(6.0, 6.5, tall);
    const floor: Shot = { at: [c, lerp(2.35, 5.0, tall), lerp(10.2, 14.2, tall)], look: [c, lerp(2.05, 4.55, tall), -3], fov: lerp(31, 36, tall), focus: [lerp(13.2, 17.4, tall), 6, 0.6] };
    // On a phone that stands up, the camera goes from the telephone to the services with the agents.
    const trace = tall * clamp(state['pan'] ?? seen.get('pan') ?? 0);
    const px = lerp(lerp(lerp(x, 44.4, 0.9), PHONE.x + 0.3, tall), 48.75, trace);
    const boss: Shot = { at: [px, lerp(2.5, 5.7, tall), lerp(12.6, 13.6, tall)], look: [px, lerp(2.35, lerp(5.25, 5.6, trace), tall), PHONE.z], fov: lerp(34, 40, tall), focus: [lerp(15, 16.2, tall), 6, 0.5] };
    return mixShots(mixShots(walk, floor, window(x, 3.0, 9.8, 1.5)), boss, window(x, 40.6, 50.9, 1.7));
  },

  play(set, m) {
    const { x, pulse, state } = m;
    dt = Math.min(0.1, pulse.time - clock);
    clock = pulse.time;
    const fixed = state['fixed'] ?? 0;
    const at = state['at'] ?? 0;

    // The office.
    const leads = window(x, LEADS.from - 0.3, LEADS.to + 0.25, 0.3);
    const gx = x < LEADS.from ? x : x < LEADS.to ? LEADS.at : x < LEADS.back ? lerp(LEADS.at, LEADS.back, ramp(x, LEADS.to, LEADS.back)) : x;
    // And the telephone: he goes to it, pays, and steps back when it breaks.
    const pays = window(x, PHONE.pay - 0.75, PHONE.breaks, 0.6);
    const press = window(x, PHONE.pay - 0.2, PHONE.breaks - 0.1, 0.18);
    const scare = window(x, PHONE.breaks + 0.05, PHONE.breaks + 1.5, 0.35);
    const gz = lerp(lerp(0.1, LEADS.z, ramp(x, LEADS.from - 1.7, LEADS.from) * (1 - ramp(x, LEADS.to, LEADS.to + 1.15))), PHONE.z + 0.78, pays);
    hide(set.rig('gui-hoje'), set.rig('gui-lider'));
    const speaks = leads > 0.5;
    const gui = set.rig(speaks ? 'gui-lider' : 'gui-hoje');
    travel(gui, track, gx, { ...m, rest: Math.max(m.rest, leads, press) }, {
      ...office(m), z: gz,
      then: (r, rig) => {
        if (leads > 0) return mixRows(r, explains(r, rig, m), leads);
        const b = rig.person.build;
        const y = b.leg + b.torso;
        const long = b.arm + b.fore;
        let out = r;
        if (press > 0) { const s = r.slice() as Row; put(s, PART.ARM0, b.shoulder * 0.5, PHONE.foot + 0.92, long * 0.92); put(s, PART.ARM0 + 1, 1, -0.7, 0); s[PART.NECK * 3] -= 0.12; out = mixRows(out, s, press); }
        if (scare > 0) { const s = r.slice() as Row; for (const k of [1, -1]) { put(s, k > 0 ? PART.ARM0 : PART.ARM1, k * (b.head * 0.95), y + b.head * 1.1, 0.06); put(s, (k > 0 ? PART.ARM0 : PART.ARM1) + 1, k, 0.1, 0.2); } s[PART.NECK * 3] -= 0.22; out = mixRows(out, s, scare); }
        return out;
      },
    });
    const turn = gui.root.rotation;
    const goes = window(x, LEADS.from - 1.4, LEADS.from - 0.45, 0.35);
    const comes = window(x, LEADS.to + 0.2, LEADS.to + 0.9, 0.3);
    if (m.way >= 0) turn.y = lerp(lerp(lerp(turn.y, 2.45, goes), 0.72, leads), 0.35, comes * (1 - leads));
    else turn.y = lerp(lerp(lerp(turn.y, -0.5, goes), 0.72, leads), -2.6, comes * (1 - leads));
    turn.y = lerp(turn.y, Math.PI * 0.93, window(x, PHONE.pay - 0.6, PHONE.breaks - 0.1, 0.35));
    turn.y = lerp(turn.y, 2.35, window(x, PHONE.breaks + 0.2, PHONE.breaks + 2.2, 0.5));
    set.rig('mochila').visible = speaks;
    team(set, m, gx, gz);

    // Pix Automático.
    const on = ramp(x, 10.6, 11.7);
    set.rig('botao').root.position.y = lerp(1.14, 1.02, on);
    for (let i = 0; i < 4; i++) {
      const a = (pulse.tick / 16 + i / 4) * Math.PI * 2;
      const it = set.rig(`volta${i}`).root;
      it.position.set(14.2 + Math.sin(a) * 1.42, 2.46 + Math.cos(a) * 1.42, -1.7);
      it.rotation.y = a * 2;
      it.scale.setScalar(on + 0.001);
    }
    // MED 2.0.
    const back = x * 1.4 + pulse.time * 1.2;
    for (const name of ['rolo-a', 'rolo-b']) set.rig(name).root.rotation.z = back;
    for (let i = 0; i < 4; i++) {
      const t = frac(-(x - 16) * 0.16 - pulse.time * 0.05 + i / 4);
      const it = set.rig(`resgate${i}`).root;
      it.position.set(lerp(18.2, 23.6, t), 1.2 + Math.sin(t * Math.PI) * 1.9, -0.95);
      it.rotation.y = t * 9;
      it.scale.setScalar(clamp(Math.min(t, 1 - t) * 8) * window(x, 16.8, 24.4, 0.8) + 0.001);
    }
    // Limits: it asks, waits, and goes up.
    const yes = ramp(x, 24.7, 25);
    set.rig('fader').root.position.y = lerp(1.0, 1.2, ramp(x, 23.2, 24)) + ramp(x, 25, 27) * 2.05;
    set.rig('pede').visible = yes < 0.5; set.rig('pode').visible = yes >= 0.5;
    // The gate closes on the message, that goes back where it came from.
    const come = ramp(x, 29.2, 31.4);
    const away = ramp(x, 31.5, 34);
    set.rig('grade').root.position.y = lerp(2.3, 0, ramp(x, 30, 31.1));
    const die = set.rig('dado').root;
    die.position.set(33.3 + away * 1.1, 0.55 + Math.abs(Math.sin((come + away * 1.4) * Math.PI * 2.5)) * 0.75, lerp(lerp(1.7, -1.1, come), 2.3, away));
    die.rotation.set(come * 5 - away * 7, come * 2, away * 3);
    set.rig('dado').visible = x > 28.6 && x < 34.4;

    // The payment: it asks, it waits, and it breaks. Only the approval of the visitor makes it whole.
    const broken = x > PHONE.breaks && fixed < 0.5;
    const paid = x > PHONE.breaks && fixed >= 0.5;
    const waiting = !broken && !paid && x > PHONE.pay + 0.1;
    // The place alone says that there is something wrong; the approval of the visitor takes it away.
    const wrong = ramp(x, PHONE.breaks, PHONE.breaks + 0.35) * (1 - ramp(x, 50.4, 52)) * (1 - fixed) * lerp(0.75, 1, state['trouble'] ?? 1);
    const hit = broken ? Math.exp(-Math.max(0, x - PHONE.breaks) * 2.2) : 0;
    const shake = hit * Math.sin(pulse.time * 46) * 0.05 + wrong * Math.sin(pulse.time * 19) * 0.007;
    const tilt = broken ? -0.035 * ease((x - PHONE.breaks) * 3) : 0;
    const joy = follow('joy', paid ? 1 : 0, 6);
    const shown: Record<string, boolean> = { telefone: true, 'tela-pagar': !waiting && !broken && !paid, 'tela-botao': !waiting && !broken && !paid, 'tela-espera': waiting, 'tela-roda': waiting, 'tela-erro': broken, 'tela-certa': paid, 'tela-trinca': broken };
    for (const [name, visible] of Object.entries(shown)) {
      const it = set.rig(name);
      it.visible = visible && x > 28;
      const up = name === 'tela-botao' ? 0.92 : name === 'tela-roda' ? 1.75 : 0;
      const out = name === 'telefone' ? 0 : name === 'tela-botao' ? 0.03 - press * 0.03 : name === 'tela-roda' ? 0.04 : name === 'tela-trinca' ? 0.075 : 0.012;
      it.root.position.set(PHONE.x + shake - Math.sin(tilt) * up, PHONE.foot + up + joy * 0.06 * Math.abs(Math.sin(pulse.tick * (Math.PI / 8))), PHONE.z + out);
      it.root.rotation.z = tilt + (name === 'tela-roda' ? -pulse.time * 4 : 0);
    }

    const cause = at === 4 && (state['trouble'] ?? 1) < 0.6;
    SERVICES.forEach((_, i) => {
      const sick = x > PHONE.breaks && fixed < 0.5 && i !== 4;
      const blink = i === 3 ? 1 : 0.5 + 0.5 * Math.sin(pulse.time * 5 + i);
      set.rig(`mal${i}`).visible = sick && blink > 0.25;
      set.rig(`bem${i}`).visible = !sick;
      set.rig(`bem${i}`).root.scale.y = 1 + pulse.kick * 0.5;
    });
    // Orders run along the net. When there is trouble they pile up before the balance, and nothing gets through.
    const way = [[PHONE.x + PHONE.w / 2, 3.6], ...SERVICES] as const;
    for (let i = 0; i < 5; i++) {
      const it = set.rig(`pacote${i}`);
      it.visible = x > PHONE.pay && x < 56;
      const free = frac(pulse.time * 0.16 + i / 5) * 5;
      const stuck = 3.45 - i * 0.42 + Math.sin(pulse.time * 9 + i * 2) * 0.03;
      const t = clamp(broken ? follow(`pacote${i}`, stuck, 3) : free, 0, 4.999);
      seen.set(`pacote${i}`, t);
      const k = Math.floor(t);
      it.root.position.set(lerp(way[k][0], way[k + 1][0], t - k), lerp(way[k][1], way[k + 1][1], t - k), -2.62);
    }

    // The agents wait near the net, run to the telephone when it breaks, and then follow the trail.
    const goal = at ? SERVICES[Math.round(at) - 1] : null;
    AGENTS.forEach((kind, i) => {
      const it = set.rig(`agente-${kind}`);
      it.visible = x > 35 && x < 54;
      let [gx_, gy, yaw]: [number, number, number] = [47.3 + i * 1.45, 3.25 - (i % 2) * 0.35, -0.35];
      if (broken && !goal) [gx_, gy, yaw] = [45.62 + (i % 2) * 0.35, 4.95 - i * 1.15, -0.75];
      if (broken && goal) [gx_, gy, yaw] = i === 0 ? [goal[0] - 0.05, goal[1] + 0.98, 0] : cause ? [goal[0] + (i === 1 ? -1.05 : 1.05), goal[1] + 0.12, i === 1 ? 0.6 : -0.6] : [goal[0] - 0.55 - i * 0.72, goal[1] + 0.98 - i * 0.12, 0.5];
      if (paid) [gx_, gy, yaw] = [[41.35, 45.75, 46.0][i], [4.7, 5.0, 3.1][i], i ? -0.35 : 0.35];
      const [ax, ay] = [follow(`${kind}x`, gx_, 4.2 - i * 0.7), follow(`${kind}y`, gy, 4.2 - i * 0.7)];
      const alarm = broken && !goal ? 1 : 0;
      it.root.position.set(ax, ay + Math.sin(pulse.time * 2.3 + i * 1.9) * 0.07 + joy * 0.18 * Math.abs(Math.sin(pulse.tick * (Math.PI / 8) + i)) + alarm * Math.sin(pulse.time * 12 + i) * 0.015, -1.55 + i * 0.05);
      // It leans to where it flies.
      it.root.rotation.set(0, follow(`${kind}r`, yaw, 5), clamp((ax - gx_) * 0.35, -0.5, 0.5) + (cause && i === 1 ? Math.sin(pulse.time * 6) * 0.16 : 0) + Math.sin(pulse.time * 1.3 + i) * 0.04);
      it.root.scale.setScalar(1 + joy * 0.08);
    });
    follow('pan', broken && goal ? 1 : 0, 3.4);

    for (let i = 0; i < 4; i++) {
      const it = set.rig(`msg${i}`);
      const slow = lerp(1, 0.12, wrong);
      const t = frac(x * 0.05 + pulse.time * (0.24 + i * 0.021) * slow + i * 0.37);
      it.root.position.set(x - 11 + t * 22, 1.25 + i * 1.5, -6.55);
      it.root.scale.set(lerp(2.4, 1, wrong), 0.7, 0.7);
      it.visible = it.root.position.x > 13.6 && it.root.position.x < track.length - 1.6;
    }
    return { fault: wrong * 0.5, colour: lerp(1, 0.72, wrong), exposure: lerp(1, 0.82, wrong) * (1 + hit * 0.25), tint: [lerp(1, 1.08, wrong), lerp(1, 0.93, wrong), lerp(1, 0.9, wrong)], shake: hit * 0.02 };
  },
};
