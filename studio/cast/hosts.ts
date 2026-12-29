import { type Group, Vector3 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { type P3, type Sdf, carve, common, ellipsoid, inflate, join, melt, mesh, touch } from '../sculpt/sdf.ts';
import { ball, block, group, hose, piece, pill, rod } from '../sculpt/shapes.ts';
import { cort } from './cort.ts';
import { feet, performer, sings } from './guests.ts';
import { type Figure, type Recipe, hold, makePerson, plain, strike } from './people.ts';
import { whiteStrat } from './strat.ts';
import { acousticBass, sunburst } from './unplugged.ts';
import { GREEN, ORANGE, plaid } from './wardrobe.ts';

/**
 * Who is in the scenes that came with the pictures of Gui: the producer at his console, the host of the Todo Seu, the
 * preacher of the film, the twins of the soap opera, and the two brothers in each of these places. All of them are dolls,
 * as everybody else here, and not portraits.
 */
const cloth = (color: string, color2 = color): Look => ({ kind: 'cloth', color, color2, rough: 0.88 });
const BLACK = plain('#17181B', 0.6);
const named = (name: string, recipe: Recipe): Figure => { const it = makePerson(recipe); it.root.name = name; return it; };
const child = (who: 'gui' | 'rafa', color: string, outfit: Recipe['outfit']): Recipe => ({ age: 'nine', face: 'sing', likeness: who, hair: { cut: who === 'gui' ? 'left' : 'right', color }, hands: ['fist', 'relaxed'], outfit });

/** Headphones of a studio, that go over any hair. They are a joint, so that they are only there while somebody records. */
function phones(it: Figure): void {
  const own = group([0, -it.build.head * 0.14, 0.01]);
  own.name = 'phones';
  own.userData.joint = true;
  const k = it.build.head;
  const dark = plain('#1B1C20', 0.4);
  const arch: P3[] = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.cos(a) * 1.17, 0.95 + Math.sin(a) * 1.3, -0.12]; });
  own.add(piece(hose(arch, 0.055, 40, 8), dark, [0, 0, 0], [0, 0, 0], k), piece(hose(arch.slice(3, 10).map(([x, y, z]): P3 => [x * 0.985, y - 0.03, z]), 0.085, 30, 8), plain('#2E3036', 0.7), [0, 0, 0], [0, 0, 0], k));
  for (const s of [-1, 1]) own.add(piece(pill(0.3, 0.17, 0.5, 26), dark, [s * 1.2 * k, 0.86 * k, -0.08 * k], [0, 0, Math.PI / 2], k), piece(pill(0.285, 0.13, 0.6, 26), plain('#3A3C43', 0.8), [s * 1.1 * k, 0.86 * k, -0.08 * k], [0, 0, Math.PI / 2], k), piece(rod(0.17, 0.02, 24), { kind: 'metal', color: '#C6C9CF', rough: 0.35, metal: 1 }, [s * 1.292 * k, 0.86 * k, -0.08 * k], [0, 0, Math.PI / 2], k));
  it.neck.add(own);
}

const [CORT, STRAT] = [
  { tilt: 0.9, at: [0.015, -0.02, 0.012] as P3, turn: 0.1, neck: [0.02, 0.06, 0.05] as P3, spine: [0.02, -0.04, 0.02] as P3, frets: 0.5, strums: -0.06 },
  { tilt: 1.02, at: [0.01, -0.03, 0.012] as P3, turn: 0.08, neck: [0.03, 0.14, 0] as P3, spine: [0.02, 0.08, -0.02] as P3, frets: 0.42, strums: -0.03 },
];
/** They record in the T-shirts of every day, with headphones. */
export function studioDuo(): [Figure, Figure] {
  const gui = performer('gui-estudio', child('gui', '#34201A', { top: ORANGE, sleeves: 'short', bottom: cloth('#2F3E57', '#43587A'), shoes: '#F3EFE4', sole: '#FFFFFF' }), () => cort(0.84), plain('#8A5530', 0.55), CORT);
  const rafa = performer('rafa-estudio', child('rafa', '#34201A', { top: GREEN, sleeves: 'short', bottom: cloth('#4A4238', '#6A6050'), shoes: '#F3EFE4', sole: '#FFFFFF' }), () => whiteStrat(0.86), plain('#8A5530', 0.55), STRAT);
  phones(gui); phones(rafa);
  return [gui, rafa];
}
/** At the Todo Seu, after the picture: Gui with a denim vest over a white T-shirt with a blue band, Rafa with an open black shirt. */
export function todoDuo(): [Figure, Figure] {
  const white = cloth('#F6F6F3', '#ECEDEB');
  return [
    performer('gui-todo', child('gui', '#2A1813', { top: white, sleeves: 'short', stripe: plain('#3F6FB5', 0.8), vest: cloth('#5E82AE', '#46658F'), bottom: cloth('#27344B', '#33435F'), shoes: '#8B8F96', sole: '#F6F4EE' }), () => cort(0.84), BLACK, CORT),
    performer('rafa-todo', child('rafa', '#2A1813', { top: cloth('#1C1D21', '#141519'), sleeves: 'short', collar: true, under: plain('#F6F6F3', 0.8), stripe: plain('#22305A', 0.8), bottom: cloth('#7B8089', '#5C616A'), shoes: '#1B1C20', sole: '#F6F4EE' }), () => whiteStrat(0.86), BLACK, STRAT),
  ];
}
/** On the stage of the film: small checks, black vests of leather, and the two instruments of wood. */
export function filmDuo(): [Figure, Figure] {
  const leather = plain('#141519', 0.35, { coat: 0.3 });
  const look = (who: 'gui' | 'rafa', a: string, b: string, c: string) => child(who, '#2A1813', { top: plaid(a, b, c, 15), sleeves: 'long', collar: true, vest: leather, bottom: cloth('#2B3854', '#394A6B'), shoes: '#1B1C20', sole: '#2A2B30' });
  return [
    performer('gui-filme', look('gui', '#EDEFF4', '#5E76B4', '#A8323C'), () => acousticBass(0.88), BLACK, { tilt: 0.78, at: [0.015, -0.03, 0.03], turn: 0.1, neck: [-0.02, 0.16, 0.04], spine: [0.02, -0.02, 0.02], frets: 0.56, strums: -0.03 }),
    performer('rafa-filme', look('rafa', '#EEF0F3', '#6B7FB8', '#8E3040'), () => sunburst(0.88), BLACK, { tilt: 0.98, at: [0.01, -0.03, 0.03], turn: 0.08, neck: [-0.04, 0.05, -0.05], spine: [0.02, 0.06, -0.02], frets: 0.44, strums: -0.02 }),
  ];
}

/** The host of the Todo Seu: a velvet jacket the colour of wine over an open white shirt, and his arms open for who comes. */
export function ronnie(): Figure {
  const it = named('ronnie', {
    age: 'adult', face: 'smile', skin: '#E2A27C', full: 0.12, hair: { cut: 'slick', color: '#1E1411' }, hands: ['open', 'open'],
    build: { leg: 0.74, thigh: 0.36, shoulder: 0.222, depth: 0.142 },
    outfit: { top: { kind: 'cloth', color: '#5E1830', color2: '#4A1024', rough: 0.95, soft: 0.5 }, sleeves: 'long', suit: { shirt: plain('#FBFAF6', 0.75), notch: 0.46, buttons: 1, lapels: true, square: plain('#F3EFE8', 0.6) }, bottom: cloth('#2C3E63', '#22314F'), tailored: true, shoes: '#6A4327', sole: '#2A1A10', boots: true },
  });
  // The shirt is open at the neck: a little of the chest is seen.
  strike(it, { hips: { at: [0, 0.728, 0], turn: [0, 0, 0] }, spine: [0.02, 0, 0], neck: [0.06, 0, 0], legs: feet(it, 0.13), arms: [{ to: [0.55, 0.98, 0.24], bend: [0.6, -1, -0.3] }, { to: [-0.55, 0.98, 0.24], bend: [-0.6, -1, -0.3] }] });
  return it;
}

/** The preacher of the film: slick hair, a goatee, a dark suit, a stole the colour of wine, and a microphone. */
export function murilo(): Figure {
  const it = named('murilo', {
    age: 'adult', face: 'sing', skin: '#DFA27E', hair: { cut: 'slick', color: '#1A1210' }, beard: { color: '#3A271E', thick: 0.013, goatee: true }, hands: ['open', 'fist'],
    build: { shoulder: 0.228, depth: 0.142 },
    outfit: { top: cloth('#1E2333', '#171B28'), sleeves: 'long', suit: { shirt: plain('#0F1118', 0.7), notch: 0.52, buttons: 2, lapels: true }, bottom: cloth('#1E2333', '#171B28'), tailored: true, shoes: '#101014', sole: '#0B0B0E', boots: true },
  });
  const { spine, build, shirt } = it;
  const T = build.torso;
  // The stole: it goes around the neck, lies on the chest, and hangs down to the knees.
  const wine = cloth('#7A1430', '#650F27');
  const trim = plain('#EFE6DA', 0.6);
  const on = inflate(shirt, 0.012);
  const across = (y: number) => 0.074 + Math.max(0, y - T * 0.72) * 0.12 - Math.max(0, 0.05 - y) * 0.02;
  const [low, high] = [-0.34, T * 0.985];
  const surface = Array.from({ length: 60 }, (_, i) => { const y = low + ((high - low) * i) / 59; return touch(on, across(y), Math.max(0.03, y), 0.6); });
  const deep = (y: number) => { const t = Math.max(0, Math.min(58.999, ((y - low) / (high - low)) * 59)); const i = Math.floor(t); return surface[i] + (surface[i + 1] - surface[i]) * (t - i) + Math.max(0, 0.03 - y) * 0.03; };
  const strip = (wide: number, thick: number): Sdf => (x, y, z) => Math.max(Math.abs(Math.abs(x) - across(y)) - wide, Math.abs(z - deep(y)) - thick, low - y, y - high) * 0.8;
  const area = { from: [-0.22, -0.4, -0.05] as P3, to: [0.22, 0.6, 0.34] as P3 };
  spine.add(piece(mesh(strip(0.036, 0.006), area, 0.0075), wine), piece(mesh(carve(0.001, strip(0.0415, 0.0045), strip(0.034, 0.02)), area, 0.0055), trim));
  const collar: Sdf = (x, y, z) => { const r = Math.hypot(x, (z + 0.004) * 1.02); return Math.max(Math.abs(r - 0.128 - (T * 0.99 - y) * 0.7) - 0.007, Math.abs(y - T * 0.95) - 0.04, z - 0.06); };
  spine.add(piece(mesh(collar, { from: [-0.24, 0.3, -0.24], to: [0.24, 0.62, 0.12] }, 0.0075), wine));
  // An ornament on each side, three times: a flower between two scrolls.
  for (const s of [-1, 1]) for (const y of [T * 0.62, T * 0.2, -0.16]) {
    const [x, z] = [s * across(y), deep(y) + 0.0065];
    const petal = (dx: number, dy: number, rx: number, ry: number) => ellipsoid([dx, dy, 0], [rx, ry, 0.004]);
    const flower = join(petal(0, 0.022, 0.0052, 0.018), petal(0, -0.022, 0.0052, 0.018), petal(0.011, 0.004, 0.009, 0.0065), petal(-0.011, 0.004, 0.009, 0.0065), petal(0, 0, 0.0085, 0.0085), petal(0.01, 0.03, 0.0065, 0.0042), petal(-0.01, 0.03, 0.0065, 0.0042), petal(0.01, -0.03, 0.0065, 0.0042), petal(-0.01, -0.03, 0.0065, 0.0042));
    spine.add(piece(mesh(flower, { from: [-0.03, -0.05, -0.008], to: [0.03, 0.05, 0.008] }, 0.0028), trim, [x, y, z], [0, 0, 0], [1.3, 1.3, 1.2]));
  }
  strike(it, { hips: { at: [0, 0.69, 0], turn: [0, 0, 0] }, spine: [-0.03, 0.05, 0.02], neck: [-0.1, 0.06, 0.04], legs: feet(it, 0.15) });
  sings(it, 1, [-0.05, 1.2, 0.37], [0.16, 1, -0.3]);
  hold(it, 0, { at: new Vector3(0.6, 1.3, 0.2), axis: new Vector3(0, 0.2, 1), palm: [-0.3, 0.8, 0.5], bend: [0.5, -1, -0.1], flat: true });
  return it;
}

/** Where the seat of the producer is, and how high. */
export const SEAT = 0.5;
/** The producer, at his desk: short hair, a beard, a grey jumper and jeans. One hand is on the faders, and the other one on his chin. */
export function producer(): Figure {
  const it = named('cersosimo', {
    age: 'adult', face: 'smile', skin: '#E2AC88', hair: { cut: 'cropped', color: '#4B3728', brows: '#4B3728' }, beard: { color: '#6E5340', thick: 0.018 }, hands: ['relaxed', 'open'],
    outfit: { top: cloth('#4A4D55', '#3D4047'), sleeves: 'long', bottom: cloth('#35496E', '#2A3B5B'), shoes: '#2A2B30', sole: '#E9E6DE' },
  });
  const y = it.build.foot * 1.22;
  strike(it, {
    hips: { at: [0, SEAT + 0.08, 0], turn: [-0.08, 0, 0] }, spine: [0.2, 0, 0], neck: [0.02, 0, 0],
    legs: [{ to: [0.14, y, 0.42], bend: [0.2, 0.8, 1], turn: [0, 0.15, 0] }, { to: [-0.15, y, 0.34], bend: [-0.2, 0.8, 1], turn: [0, -0.2, 0] }],
  });
  // His left hand is on the faders, that are beside him, and the other one on his chin.
  hold(it, 0, { at: new Vector3(0.55, 0.98, 0.2), axis: new Vector3(0.35, 0.1, 1), palm: [0, -1, 0], bend: [0.7, -1, -0.3], flat: true });
  hold(it, 1, { at: new Vector3(-0.05, 1.135, 0.36), axis: new Vector3(0.8, 0.5, 0), palm: [0.15, 0.55, -1], bend: [-0.9, -1, 0.1] });
  return it;
}
/** The chair of who mixes for many hours: a net of black, with a rest for the head. It looks to +Z. */
export function meshChair(): Group {
  const it = group();
  const dark = plain('#17181C', 0.45);
  const net: Look = { kind: 'grille', color: '#3A3D45', color2: '#101114', rough: 0.8, scale: 90 };
  const back = group([0, SEAT + 0.02, -0.27]);
  back.rotation.x = -0.16;
  const rim: P3[] = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * Math.PI * 2; const [c, n] = [Math.cos(a), Math.sin(a)]; const k = (Math.abs(c) ** 4 + Math.abs(n) ** 4) ** -0.25; return [c * k * 0.25, 0.36 + n * k * 0.31, 0.05 * (c * k) ** 2 + 0.03 * Math.sin(n * 2)]; });
  back.add(piece(hose(rim, 0.02, 90, 8), dark), piece(block(0.46, 0.58, 0.012, 0.005, 2), net, [0, 0.36, 0.01]));
  for (const y of [0.1, 0.2]) back.add(piece(block(0.4, 0.035, 0.03, 0.012, 2), dark, [0, y, -0.03]));
  back.add(piece(hose([[0, 0.1, -0.05], [0, 0.4, -0.1], [0, 0.72, -0.06]], 0.024, 24, 8), dark));
  // The rest of the head.
  back.add(piece(hose([[0, 0.7, -0.06], [0, 0.82, -0.05], [0, 0.9, 0.0]], 0.018, 16, 8), dark), piece(mesh(melt(0.02, ellipsoid([0, 0, 0], [0.16, 0.062, 0.035]), ellipsoid([0.1, 0, 0.012], [0.07, 0.055, 0.03]), ellipsoid([-0.1, 0, 0.012], [0.07, 0.055, 0.03])), { from: [-0.2, -0.1, -0.06], to: [0.2, 0.1, 0.07] }, 0.012), plain('#22242A', 0.8), [0, 0.92, 0.02]));
  it.add(back, piece(mesh(common(0.03, ellipsoid([0, 0, 0], [0.29, 0.075, 0.28]), (_x, y) => y - 0.035), { from: [-0.32, -0.1, -0.32], to: [0.32, 0.1, 0.32] }, 0.016), net, [0, SEAT - 0.04, 0]), piece(hose(Array.from({ length: 25 }, (_, i): P3 => { const a = (i / 24) * Math.PI * 2; return [Math.cos(a) * 0.275, 0, Math.sin(a) * 0.265]; }), 0.017, 60, 8), dark, [0, SEAT - 0.03, 0]));
  for (const s of [-1, 1]) it.add(piece(hose([[s * 0.2, SEAT - 0.08, -0.12], [s * 0.33, SEAT - 0.03, -0.1], [s * 0.34, SEAT + 0.2, -0.06]], 0.018, 24, 8), dark), piece(block(0.085, 0.032, 0.27, 0.015, 3), plain('#22242A', 0.6), [s * 0.34, SEAT + 0.215, 0.01]));
  it.add(piece(rod(0.03, SEAT - 0.16, 14), { kind: 'metal', color: '#8A9099', rough: 0.35, metal: 1 }, [0, (SEAT - 0.02) / 2, 0]), piece(rod(0.055, 0.1, 14), dark, [0, 0.15, 0]));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; const leg = group(); leg.rotation.y = a; leg.add(piece(hose([[0, 0.12, 0.03], [0, 0.1, 0.18], [0, 0.07, 0.31]], 0.02, 14, 8), dark), piece(ball(0.036, 12), dark, [0, 0.036, 0.31])); it.add(leg); }
  return it;
}

/** The twins of the soap opera: two girls with the same face, and one wardrobe for each. They are nobody in particular. */
export function twins(): [Figure, Figure] {
  const girl = (name: string, outfit: Recipe['outfit']): Figure => named(name, { age: 'nine', face: 'smile', skin: '#EDB591', hair: { cut: 'long', color: '#5A3521' }, hands: ['relaxed', 'open'], outfit });
  const one = girl('gemea-1', { top: cloth('#F2A7C0', '#EA93B1'), sleeves: 'long', collar: true, cardigan: true, under: plain('#FFFFFF', 0.8), bottom: cloth('#F4EFE6', '#E9E1D4'), shoes: '#E9748F', sole: '#FFFFFF' });
  const two = girl('gemea-2', { top: plaid('#C8342F', '#7E1B20', '#F3EEDF', 12), sleeves: 'rolled', collar: true, vest: cloth('#54759F', '#3F5C85'), bottom: cloth('#31466B', '#43597F'), shoes: '#6A4327', sole: '#3A2416' });
  // One is the mirror of the other.
  for (const [it, s] of [[one, 1], [two, -1]] as const) strike(it, { hips: { at: [0, it.build.leg * 0.985, 0], turn: [0, 0, s * 0.02] }, spine: [0, 0, -s * 0.02], neck: [0.02, 0, s * 0.06], legs: feet(it, 0.1, 0.25), arms: s > 0 ? [{ to: [0.24, 0.92, 0.2], bend: [1, -0.6, -0.3] }, { to: [-0.17, 0.52, 0.11], bend: [-0.7, 0, -1] }] : [{ to: [0.17, 0.52, 0.11], bend: [0.7, 0, -1] }, { to: [-0.24, 0.92, 0.2], bend: [-1, -0.6, -0.3] }] });
  return [one, two];
}
