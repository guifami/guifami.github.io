import { type Group, Shape, Vector2 } from 'three';
import { PHONE } from '../../src/app/domain/journey.ts';
import type { Look } from '../../src/world/look.ts';
import { Q, lamp, metal, roundedRect, word } from '../kit.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { ball, block, dice, fine, group, hoop, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { plain } from './people.ts';

/** The green of the digital bank, and the dark of its screen. This is a drawing of ours: neither its application nor its mark. */
const [LIME, DARK] = ['#1BE36A', '#10141C'];
const INK = plain('#11151D', 0.4);
const { w: W, h: H } = PHONE;
/** The middle of the button that he presses, on the glass. */
export const BUTTON = 0.92;

const live = (name: string, at: P3 = [0, 0, 0]): Group => { const it = group(at); it.name = name; it.userData.live = true; return it; };
const says = (t: string, size: number, x: number, y: number, look: Look, wdth = 88, z = 0.03): Group => { const it = word(t, size, look, { wdth, depth: 0.02, gap: size * 0.05 }); it.position.set(x, y, z); return it; };
const card = (w: number, h: number, look: Look, at: P3, r = 0.1): Group => group(at, piece(slab(roundedRect(w, h, r), 0.03, 0.006, 2, 8), look));

/** A telephone as big as a house, on a base. Its screens are figures of their own: the page shows one at a time. */
export function telephone(): { body: Group; screens: Group[] } {
  const body = group();
  body.add(piece(fine(slab(roundedRect(W, H, 0.42), 0.3, 0.06, 4, 12), 0.35), plain('#1A1D24', 0.3, { coat: 0.8 }), [0, H / 2, -0.17]));
  const rim = roundedRect(W + 0.05, H + 0.05, 0.44);
  rim.holes.push(new Shape(roundedRect(W - 0.06, H - 0.06, 0.4).getPoints(10)) as any);
  body.add(piece(fine(slab(rim, 0.2, 0.03, 3, 12), 0.35), metal('#AEB4BE', 0.3), [0, H / 2, -0.17]));
  body.add(piece(fine(slab(roundedRect(W - 0.2, H - 0.2, 0.33), 0.02, 0.004, 1, 12), 0.4), lamp(DARK, 0.9, { rough: 0.15 }), [0, H / 2, 0.0]));
  body.add(piece(pill(0.13, 0.5, 0.9, 20, 0.13), plain('#05070A', 0.2), [-0.25, H - 0.32, 0.0], [0, 0, Q], [1, 1, 0.12]));
  for (const [y, h] of [[3.9, 0.7], [3.1, 0.42]] as const) body.add(piece(block(0.06, h, 0.12, 0.02, 2), metal('#AEB4BE', 0.3), [W / 2 + 0.03, y, -0.17]));
  // What does not change: whose it is, that this is a play, and the line of the operation.
  body.add(says('next', 0.34, -W / 2 + 0.82, H - 1.0, lamp(LIME, 1.5), 96), card(1.02, 0.24, lamp('#2A3242', 0.9), [W / 2 - 0.78, H - 0.9, 0.012], 0.1), says('SIMULAÇÃO', 0.115, W / 2 - 0.78, H - 0.94, lamp('#D8E2F0', 1), 92, 0.04));

  const at: P3 = [0, 0, 0.012];
  const pay = live('tela-pagar', at);
  pay.add(says('Pix', 0.62, 0, 3.55, lamp('#FFFFFF', 1.2), 96), says('R$ 150,00', 0.35, 0, 2.86, lamp(LIME, 1.6), 84));
  pay.add(card(2.4, 0.78, lamp('#222A38', 0.95), [0, 2.12, 0.004], 0.14), piece(pill(0.2, 0.03, 0.4, 26), lamp('#FFC45E', 1.1), [-0.85, 2.12, 0.04], [Q, 0, 0]));
  pay.add(piece(ball(0.075, 14), lamp('#3A2A20', 0.8), [-0.85, 2.18, 0.062], [0, 0, 0], [1, 1, 0.3]), piece(pill(0.12, 0.012, 0.4, 18), lamp('#3A2A20', 0.8), [-0.85, 2.03, 0.06], [Q, 0, 0], [1, 1, 0.6]));
  for (const [y, w, c] of [[2.24, 1.2, '#FFFFFF'], [2.02, 0.8, '#8D99AD']] as const) pay.add(card(w, 0.09, lamp(c, 0.95), [-0.45 + w / 2, y, 0.036], 0.04));
  const press = live('tela-botao', [0, BUTTON, 0.03]);
  press.add(card(2.4, 0.62, lamp(LIME, 1.35), [0, 0, 0], 0.26), says('Pagar', 0.3, 0, -0.105, lamp('#07130B', 0.8), 96));

  const wait = live('tela-espera', at);
  wait.add(says('Pix', 0.62, 0, 3.55, lamp('#FFFFFF', 1.2), 96), says('R$ 150,00', 0.35, 0, 2.86, lamp('#8D99AD', 1.1), 84));
  const wheel = live('tela-roda', [0, 1.75, 0.04]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; wheel.add(piece(ball(0.03 + 0.045 * (i / 12), 12), lamp(LIME, 0.5 + 1.6 * (i / 12)), [Math.sin(a) * 0.48, Math.cos(a) * 0.48, 0], [0, 0, 0], [1, 1, 0.4])); }

  const bad = live('tela-erro', at);
  bad.add(card(W - 0.24, 3.55, lamp('#3A0F14', 0.9), [0, 2.35, 0.0], 0.24));
  bad.add(piece(pill(0.62, 0.05, 0.4, 44), lamp('#FF3B30', 1.7), [0, 3.2, 0.045], [Q, 0, 0]));
  for (const s of [-1, 1]) bad.add(piece(block(0.13, 0.74, 0.04, 0.02, 2), lamp('#FFFFFF', 1.4), [0, 3.2, 0.09], [0, 0, (s * Math.PI) / 4]));
  bad.add(says('Pagamento', 0.25, 0, 2.06, lamp('#FFFFFF', 1.2), 82), says('não concluído', 0.25, 0, 1.71, lamp('#FFFFFF', 1.2), 82), card(1.5, 0.34, lamp('#FF3B30', 1.0), [0, 1.18, 0.03], 0.15), says('ERRO 504', 0.18, 0, 1.115, lamp('#FFFFFF', 1.2), 92, 0.06));

  const good = live('tela-certa', at);
  good.add(piece(pill(0.72, 0.05, 0.4, 48), lamp(LIME, 1.5), [0, 3.12, 0.045], [Q, 0, 0]));
  const tick = new Shape(([[-0.4, 0.02], [-0.12, -0.27], [0.42, 0.3], [0.31, 0.41], [-0.12, -0.05], [-0.29, 0.13]] as const).map(([x, y]) => new Vector2(x, y)));
  good.add(piece(slab(tick, 0.05, 0.01, 2), lamp('#07130B', 0.8), [0, 3.08, 0.1]));
  good.add(says('Pagamento', 0.3, 0, 1.92, lamp('#FFFFFF', 1.2), 82), says('concluído', 0.3, 0, 1.51, lamp('#FFFFFF', 1.2), 82), says('R$ 150,00', 0.3, 0, 0.98, lamp(LIME, 1.6), 84));

  // When the payment breaks, the glass breaks with it: lines that go out from the button where he had his hand.
  const crack = live('tela-trinca', [0, 0, 0.075]);
  const rnd = dice(19);
  const glass = lamp('#F4FAFF', 1.7);
  const from: P3 = [0.55, 1.05, 0];
  const inside = (x: number, y: number): P3 => [Math.max(-W / 2 + 0.13, Math.min(W / 2 - 0.13, x)), Math.max(0.14, Math.min(H - 0.14, y)), 0];
  const nodes: P3[][] = [];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + rnd() * 0.3;
    const long = 1.0 + rnd() * 3.4 * Math.max(0.25, Math.cos(a - 1.75));
    const way: P3[] = [from];
    for (let k = 1; k <= 5; k++) { const t = (k / 5) * long; const e = (rnd() - 0.5) * 0.3 * Math.sqrt(t); way.push(inside(from[0] + Math.cos(a) * t - Math.sin(a) * e, from[1] + Math.sin(a) * t + Math.cos(a) * e)); }
    nodes.push(way);
    for (let k = 1; k < way.length; k++) crack.add(segment(way[k - 1], way[k], 0.017 * (1.15 - k * 0.16), glass));
  }
  for (const k of [1, 2, 3]) for (let i = 0; i < nodes.length; i++) if (rnd() > 0.24 * k) crack.add(segment(nodes[i][k], nodes[(i + 1) % nodes.length][k], 0.008, glass));
  return { body, screens: [pay, press, wait, wheel, bad, good, crack] };
}
/** A straight line of light between two points of the glass. */
function segment(a: P3, b: P3, r: number, look: Look): Group {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const it = group([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]);
  it.rotation.z = Math.atan2(dy, dx);
  it.add(piece(block(Math.hypot(dx, dy) + r, r * 2, 0.012, 0.002, 1), look));
  return it;
}

/** One service behind the payment: a white knot of the net with a face that says what it does. */
export function service(i: number): Group {
  const it = group();
  it.add(piece(fine(block(1.16, 1.16, 0.42, 0.14, 4), 0.3), plain('#EEF1F3', 0.5)), piece(fine(block(0.98, 0.98, 0.04, 0.1, 3), 0.3), plain('#1E2E4A', 0.4), [0, 0, 0.21]));
  const g = group([0, 0.12, 0.25]);
  const [ink, blue] = [plain('#F3F5F2', 0.4), plain('#6AC3FF', 0.4)];
  if (i === 0) g.add(piece(block(0.34, 0.48, 0.05, 0.02, 2), blue), piece(ball(0.034, 10), metal('#F5C542'), [0.1, 0, 0.04]));
  if (i === 1) for (let k = 0; k < 4; k++) g.add(piece(block(0.5 - k * 0.07, 0.075, 0.05, 0.015, 1), k % 2 ? ink : blue, [-k * 0.035, 0.19 - k * 0.125, 0]));
  if (i === 2) g.add(piece(hoop(0.22, 0.036, 28), ink), piece(block(0.04, 0.2, 0.04, 0.01, 1), plain('#FF6A4A', 0.4), [0.055, 0.07, 0.02], [0, 0, -0.6]));
  if (i === 3) { g.add(piece(rod(0.022, 0.5, 8), ink), piece(rod(0.018, 0.62, 8), ink, [0, 0.21, 0], [0, 0, Q])); for (const s of [-1, 1]) g.add(piece(pill(0.12, 0.065, 0.5, 20, 0.14), metal('#F5C542'), [s * 0.28, 0.04, 0.03]), piece(rod(0.006, 0.15, 4), ink, [s * 0.28, 0.14, 0.03])); }
  if (i === 4) g.add(piece(pill(0.23, 0.05, 0.3, 30), ink, [0, 0, 0], [Q, 0, 0]), piece(block(0.03, 0.15, 0.02, 0.008, 1), INK, [0, 0.055, 0.045]), piece(block(0.12, 0.03, 0.02, 0.008, 1), INK, [0.045, 0, 0.045]));
  it.add(g);
  return it;
}

/** The agents: three small helpers that float, each one with a tool. One looks for the cause, one writes the fix, and one proves it. */
export function agent(kind: 'procura' | 'conserta' | 'confere'): Group {
  const it = live(`agente-${kind}`);
  const tone = { procura: '#FFD21A', conserta: '#FF7A2A', confere: LIME }[kind];
  const shell = plain('#F6F4EE', 0.3, { coat: 0.7 });
  it.add(piece(ball(0.36, 34), shell, [0, 0, 0], [0, 0, 0], [1.12, 0.92, 0.92]), piece(ball(0.3, 30), plain('#14181F', 0.14, { coat: 1 }), [0, 0.02, 0.13], [0, 0, 0], [1.08, 0.72, 0.78]));
  for (const s of [-1, 1]) it.add(piece(pill(0.042, 0.13, 0.95, 14), lamp(tone, 3.2), [s * 0.115, 0.045, 0.355], [0, 0, 0], [1, 1, 0.35]), piece(pill(0.075, 0.12, 0.6, 18), plain(tone, 0.35, { coat: 0.4 }), [s * 0.4, 0.02, 0], [0, 0, Q]));
  it.add(piece(hoop(0.325, 0.028, 40), plain(tone, 0.35, { coat: 0.4 }), [0, -0.17, 0], [Q, 0, 0], [1.12, 1, 1]), piece(rod(0.014, 0.16, 8), INK, [0, 0.4, 0]), piece(ball(0.045, 14), lamp(tone, 3.6, { react: 'kick' }), [0, 0.5, 0]));
  it.add(piece(pill(0.15, 0.08, 0.5, 22, 0.08), lamp(tone, 1.8, { react: 'tune' }), [0, -0.37, 0]));
  const tool = group([0.52, -0.16, 0.2]);
  tool.rotation.z = -0.35;
  const steel = metal('#C9CED6', 0.3);
  if (kind === 'procura') tool.add(piece(hoop(0.17, 0.028, 32), plain(tone, 0.35, { coat: 0.5 }), [0, 0.2, 0]), piece(rod(0.155, 0.012, 28), lamp('#CFEFFF', 0.55), [0, 0.2, 0], [Q, 0, 0]), piece(rod(0.03, 0.26, 12), INK, [0, -0.09, 0]));
  if (kind === 'conserta') {
    const jaw = new Shape(([[-0.055, -0.22], [0.055, -0.22], [0.055, 0.08], [0.13, 0.17], [0.13, 0.32], [0.055, 0.36], [0.055, 0.22], [0, 0.18], [-0.055, 0.22], [-0.055, 0.36], [-0.13, 0.32], [-0.13, 0.17], [-0.055, 0.08]] as const).map(([x, y]) => new Vector2(x, y)));
    tool.add(piece(slab(jaw, 0.05, 0.012, 2), steel), piece(block(0.12, 0.2, 0.07, 0.02, 2), plain(tone, 0.4), [0, -0.14, 0]));
  }
  if (kind === 'confere') {
    const ok = new Shape(([[-0.1, 0.0], [-0.035, -0.07], [0.1, 0.075], [0.075, 0.1], [-0.035, -0.02], [-0.075, 0.025]] as const).map(([x, y]) => new Vector2(x, y)));
    tool.add(piece(block(0.32, 0.4, 0.035, 0.03, 2), plain('#C89B66', 0.6), [0, 0.06, 0]), piece(block(0.26, 0.31, 0.01, 0.004, 1), plain('#FBFBF8', 0.7), [0, 0.04, 0.022]), piece(slab(ok, 0.012, 0.003, 1), lamp(tone, 1.2), [0, 0.04, 0.03]), piece(block(0.13, 0.05, 0.04, 0.012, 2), steel, [0, 0.255, 0.015]));
  }
  it.add(tool);
  return it;
}
