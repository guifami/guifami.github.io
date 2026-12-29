import { CylinderGeometry, Group, type Object3D, Shape, Vector3 } from 'three';
import type { Look } from '../../src/world/look.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { ball, block, group, hoop, piece, pill, rod, slab } from '../sculpt/shapes.ts';
import { type Figure, type Recipe, hold, makePerson, plain, spot, strike } from './people.ts';
import { carry, fasten } from './strap.ts';
import { lespaul, rickenbacker, tennessean, viola, violin } from './vintage.ts';
import { plaid } from './wardrobe.ts';

/**
 * Who was on the stage in the programs: the two of them and the cover band at the Raul Gil, after the picture that Gui
 * sent, and the two hosts. All of them are dolls, as everybody else here, and not portraits.
 */
const cloth = (color: string, color2 = color): Look => ({ kind: 'cloth', color, color2, rough: 0.88 });
const BLACK = plain('#17181B', 0.6);
const FADED = cloth('#8FB3D3', '#7299C0');

const child = (cut: 'left' | 'right', outfit: Recipe['outfit']): Recipe => ({ age: 'nine', face: 'sing', likeness: cut === 'left' ? 'gui' : 'rafa', hair: { cut, color: '#2E1A12' }, hands: ['fist', 'relaxed'], outfit });
export const RAUL = {
  gui: child('left', { top: cloth('#D4182B', '#BE1123'), sleeves: 'short', collar: true, polo: plain('#F6F4EF', 0.6), bottom: FADED, shoes: '#F4F2EC', sole: '#FFFFFF' }),
  rafa: child('right', { top: plaid('#EEF1F3', '#8E9CAA', '#15171C', 13), sleeves: 'short', collar: true, bottom: FADED, shoes: '#FBFBF8', sole: '#FFFFFF', stripes: '#15161A' }),
} as const;

/** What was put on the body of somebody becomes a part that can be hidden. */
export function part(person: Figure, name: string, make: () => void): void {
  const before = new Set<Object3D>(person.spine.children);
  make();
  const own = group();
  own.name = name;
  own.userData.joint = true;
  own.add(...(person.spine.children.filter((it) => !before.has(it)) as Group[]));
  person.spine.add(own);
}
/** Puts an instrument in front of somebody. `side` is the hand that holds the neck: 1 is the left one. */
export function wield(person: Figure, it: Group, strap: Look, { tilt, side = 1, at = [0, 0, 0], turn = 0 }: { tilt: number; side?: 1 | -1; at?: P3; turn?: number }): void {
  const { depth, torso } = person.build;
  it.position.set(-0.06 * side + at[0], torso * 0.24 + at[1], depth + 0.078 + at[2]);
  it.rotation.set(0, turn, -tilt * side, 'YXZ');
  person.spine.add(it);
  fasten(person, it, strap, side, false);
}
/** The place of a point of the instrument, in the space of the whole figure. */
function on(person: Figure, it: Group, x: number, y: number, z: number): { at: Vector3; axis: Vector3 } {
  person.root.updateMatrixWorld(true);
  const { at } = spot(it, 0, 0, 0);
  void at;
  const p = person.root.worldToLocal(it.localToWorld(new Vector3(x, y, z)));
  const q = person.root.worldToLocal(it.localToWorld(new Vector3(x, y + 0.1, z)));
  return { at: p, axis: q.sub(p).normalize() };
}
export const fret = (person: Figure, it: Group, y: number, side: 1 | -1 = 1): void => { const { at, axis } = on(person, it, 0, y, 0.016); hold(person, side === 1 ? 0 : 1, { at, axis, palm: [0, 0.45, 1], bend: [side, -0.9, -0.1] }); };
export const strum = (person: Figure, it: Group, y: number, side: 1 | -1 = 1): void => { const { at } = on(person, it, 0.012 * side, y, 0.085); hold(person, side === 1 ? 1 : 0, { at, axis: new Vector3(0.75 * side, 0.6, 0), palm: [0, 0, -1], bend: [-side, 0.1, -0.35], flat: true }); };

/** A microphone that is held in the hand. It points up. */
export function microphone(cord = false): Group {
  const it = group();
  it.add(piece(rod(0.0135, 0.17, 12, 0.02), plain('#1B1C20', 0.4), [0, 0, 0]), piece(rod(0.0225, 0.016, 14), plain('#2A2C31', 0.35), [0, 0.09, 0]), piece(ball(0.034, 14), { kind: 'metal', color: '#C6C9CF', rough: 0.42, metal: 0.4 }, [0, 0.118, 0]));
  if (cord) it.add(piece(rod(0.012, 0.05, 8), plain('#1B1C20', 0.5), [0, -0.1, 0]));
  return it;
}
/** The straight black stand of the picture, with three flat legs. */
export function stand(height: number, reach: number): Group {
  const it = group();
  const dark = plain('#121317', 0.4);
  it.add(piece(rod(0.0135, height - 0.09, 10), dark, [0, (height - 0.09) / 2 + 0.05, 0]), piece(rod(0.019, height * 0.45, 10), dark, [0, height * 0.225 + 0.05, 0]), piece(rod(0.03, 0.09, 12, 0.022), dark, [0, 0.1, 0]), piece(rod(0.026, 0.04, 12), dark, [0, height * 0.46, 0]));
  for (const a of [Math.PI / 2 + 0.06, -Math.PI / 2 - 0.06, Math.PI - 0.12]) { const leg = group([0, 0.045, 0]); leg.rotation.y = a; leg.add(piece(rod(0.0105, 0.36, 8), dark, [0, 0, 0.18], [Math.PI / 2 + 0.06, 0, 0]), piece(ball(0.018, 8), dark, [0, -0.014, 0.36])); it.add(leg); }
  // The microphone looks at who sings.
  const mic = microphone();
  mic.position.set(0, height, -reach * 0.5);
  mic.rotation.x = -0.95;
  it.add(mic, piece(block(0.05, 0.035, 0.06, 0.01, 1), dark, [0, height - 0.055, 0]));
  return it;
}
/** A hand closes around a microphone near the mouth, and takes it wherever it goes. */
export function sings(person: Figure, i: 0 | 1, at: P3, axis: P3): void {
  const s = i ? -1 : 1;
  const mic = microphone(true);
  const up = new Vector3(...axis).normalize();
  mic.position.set(...at).addScaledVector(up, 0.05);
  mic.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), up);
  person.root.add(mic);
  hold(person, i, { at: new Vector3(...at), axis: up, palm: [-s * 0.75, 0, -0.65], bend: [s, -0.8, -0.1] });
  person.root.updateMatrixWorld(true);
  person.arms[i].end.attach(mic);
}
export const feet = (person: Figure, wide: number, turn = 0.35, ahead: [number, number] = [0, 0]): NonNullable<Parameters<typeof strike>[1]['legs']> => {
  const y = person.build.foot * 1.22;
  return [{ to: [wide, y, ahead[0]], bend: [0.25, 0, 1], turn: [0, turn, 0] }, { to: [-wide, y, ahead[1]], bend: [-0.25, 0, 1], turn: [0, -turn, 0] }];
};

/** One of the two at the Raul Gil: with the instrument on the back while they run, and in front at the microphone. */
export function performer(name: string, recipe: Recipe, make: () => Group, strap: Look, { tilt, at, turn, neck, spine, frets, strums }: { tilt: number; at: P3; turn: number; neck: P3; spine: P3; frets: number; strums: number }): Figure {
  const it = makePerson(recipe);
  it.root.name = name;
  part(it, 'behind', () => carry(it, make(), strap));
  const axe = make();
  part(it, 'ahead', () => wield(it, axe, strap, { tilt, at, turn }));
  strike(it, { hips: { at: [0, it.build.leg * 0.985, 0], turn: [0, 0, 0] }, spine, neck, legs: feet(it, 0.115, 0.3) });
  fret(it, axe, frets);
  strum(it, axe, strums);
  return it;
}
export function raulDuo(): [Figure, Figure] {
  return [
    performer('gui-raul', RAUL.gui, () => viola(0.86), BLACK, { tilt: 0.84, at: [0.015, -0.03, 0.012], turn: 0.1, neck: [0.02, 0.06, 0.05], spine: [0.02, -0.04, 0.02], frets: 0.5, strums: -0.07 }),
    performer('rafa-raul', RAUL.rafa, () => lespaul(0.86), BLACK, { tilt: 1.06, at: [0.01, -0.04, 0.012], turn: 0.08, neck: [0.03, 0.2, 0], spine: [0.02, 0.1, -0.02], frets: 0.42, strums: -0.03 }),
  ];
}

const GREY = cloth('#A9ACB3', '#999CA4');
const suit = (hair: string, face: Recipe['face'], skin: string): Recipe => ({
  age: 'adult', face, skin, hair: { cut: 'mop', color: hair }, hands: ['fist', 'fist'],
  outfit: { top: GREY, sleeves: 'long', suit: { shirt: plain('#F7F7F4', 0.75), tie: plain('#121318', 0.6), notch: 0.6, buttons: 3, collar: plain('#101116', 0.95, { soft: 0.12 }) }, bottom: GREY, tailored: true, shoes: '#131317', sole: '#0C0C0F', boots: true },
});
/** Where the tambourine is while he plays, and how big it is. */
const TAMBOURINE = { at: [-0.1, 1.06, 0.38] as P3, turn: [0.1, 0.55, 0.16] as P3, r: 0.125 };
/** A tambourine: a ring of pale wood with a white skin, and pairs of little cymbals in its windows. */
export function tambourine(): Group {
  const it = group();
  const { r } = TAMBOURINE;
  const [wide, thick, windows] = [0.05, 0.008, 7];
  const wood: Look = { kind: 'wood', color: '#E2B171', color2: '#B07A3E', rough: 0.35, scale: 9, axis: 'x', coat: 0.6 };
  const brass: Look = { kind: 'metal', color: '#E9C873', rough: 0.3, metal: 0.6 };
  const gap = 0.36;
  // Two thin hoops all around, and full wood between one window and the next.
  for (const z of [-1, 1]) it.add(piece(new CylinderGeometry(r, r, 0.013, 48, 1, true).rotateX(Math.PI / 2), wood, [0, 0, z * (wide / 2 - 0.0065)]), piece(new CylinderGeometry(r - thick, r - thick, 0.013, 48, 1, true).rotateX(Math.PI / 2).scale(-1, 1, 1), wood, [0, 0, z * (wide / 2 - 0.0065)]));
  for (let i = 0; i < windows; i++) {
    const from = (i / windows) * Math.PI * 2 + gap / 2;
    const to = ((i + 1) / windows) * Math.PI * 2 - gap / 2;
    const arc = new Shape();
    arc.absarc(0, 0, r, from, to, false);
    arc.absarc(0, 0, r - thick, to, from, true);
    arc.closePath();
    it.add(piece(slab(arc, wide, 0.001, 1, 10), wood));
    const a = (i / windows) * Math.PI * 2;
    const pin = group([Math.cos(a) * (r - thick / 2), Math.sin(a) * (r - thick / 2), 0]);
    pin.rotation.z = a - Math.PI / 2;
    pin.add(piece(rod(0.0018, wide * 0.8, 6), metalPin, [0, 0, 0], [Math.PI / 2, 0, 0]));
    // Each pair is a little apart, as when they ring.
    for (const s of [-1, 1]) pin.add(piece(pill(0.021, 0.006, 0.5, 20, 0.012), brass, [0, 0, s * 0.0045], [s * Math.PI / 2 + s * 0.08, 0, 0]));
    it.add(pin);
  }
  it.add(piece(pill(r - 0.0005, 0.004, 0.5, 44), plain('#F4EEDF', 0.6), [0, 0, wide / 2 - 0.001], [Math.PI / 2, 0, 0]));
  it.add(piece(hoop(r, 0.004, 48), brass, [0, 0, wide / 2 - 0.003]));
  return it;
}
const metalPin: Look = { kind: 'metal', color: '#C6C9CF', rough: 0.35, metal: 0.6 };

/** The special guests: All You Need Is Love, in the grey suits and with the instruments of the picture. */
export function band(): Figure[] {
  const named = (name: string, recipe: Recipe) => { const it = makePerson(recipe); it.root.name = name; return it; };
  // Left-handed, with the violin bass, looking to the side while he sings.
  const paul = named('banda-baixo', suit('#3A2014', 'sing', '#EBB491'));
  const low = violin(0.98);
  strike(paul, { hips: { at: [0, 0.69, 0], turn: [0, 0.08, 0] }, spine: [0, -0.06, 0], neck: [-0.02, -0.5, 0.03], legs: feet(paul, 0.15) });
  wield(paul, low, plain('#2A1D16', 0.6), { tilt: 1.12, side: -1, turn: -0.06 });
  fret(paul, low, 0.47, -1);
  sings(paul, 0, [0.015, 1.2, 0.36], [-0.16, 1, -0.28]);
  // The one who looks at the neck of his guitar while he plays.
  const george = named('banda-guitarra', suit('#4A2618', 'smile', '#EDB994'));
  const red = tennessean(0.98);
  strike(george, { hips: { at: [0, 0.69, 0], turn: [0, -0.05, 0] }, spine: [0.03, 0.05, -0.02], neck: [0.16, 0.36, -0.04], legs: feet(george, 0.13) });
  wield(george, red, plain('#C0182B', 0.5), { tilt: 1.26, at: [0, 0.06, 0], turn: 0.06 });
  fret(george, red, 0.5);
  strum(george, red, -0.02);
  // The drummer had no drums there: he laughs, and keeps the time with a tambourine.
  const ringo = named('banda-pandeiro', { ...suit('#3E2417', 'howl', '#EBB491'), hands: ['open', 'fist'] });
  strike(ringo, { hips: { at: [0, 0.685, 0], turn: [0, 0.05, 0.02] }, spine: [-0.05, 0, 0.03], neck: [-0.14, 0.05, 0.08], legs: feet(ringo, 0.16, 0.4, [0.03, -0.02]) });
  const jingle = tambourine();
  jingle.position.set(...TAMBOURINE.at);
  jingle.rotation.set(...TAMBOURINE.turn);
  ringo.root.add(jingle);
  ringo.root.updateMatrixWorld(true);
  const grip = ringo.root.worldToLocal(jingle.localToWorld(new Vector3(0, -TAMBOURINE.r, 0)));
  hold(ringo, 1, { at: grip, axis: new Vector3(1, 0.12, 0.1), palm: [0, 0.9, -0.3], bend: [-1, -0.8, -0.1] });
  ringo.root.updateMatrixWorld(true);
  ringo.arms[1].end.attach(jingle);
  hold(ringo, 0, { at: new Vector3(0.085, 1.05, 0.36), axis: new Vector3(0, 1, -0.35), palm: [-1, 0, 0.15], bend: [1, -0.7, -0.2], flat: true });
  // The one with the short black guitar, and a microphone at the mouth.
  const john = named('banda-voz', suit('#3E2316', 'sing', '#EDB994'));
  const short = rickenbacker(1);
  strike(john, { hips: { at: [0, 0.69, 0], turn: [0, -0.06, -0.02] }, spine: [-0.03, 0.02, 0.02], neck: [-0.08, -0.08, -0.1], legs: feet(john, 0.17, 0.35, [-0.03, 0.05]) });
  wield(john, short, BLACK, { tilt: 1.34, at: [0, -0.01, 0], turn: 0.06 });
  fret(john, short, 0.33);
  sings(john, 1, [-0.035, 1.21, 0.36], [0.12, 1, -0.3]);
  return [paul, george, ringo, john];
}

/** The host of the late show, behind his desk. */
export function jo(): Figure {
  const it = makePerson({
    age: 'elder', face: 'smile', skin: '#EDB797', full: 1, hair: { cut: 'combed', color: '#E4E1DB', brows: '#A9A39B' }, glasses: { color: '#4A1518', shape: 'round' }, beard: { color: '#E9E6E0', thick: 0.026 }, hands: ['relaxed', 'open'],
    build: { torso: 0.54, shoulder: 0.268, depth: 0.205, belly: 0.11, limb: 0.076, hand: 0.08, neck: 0.025, head: 0.275, arm: 0.26 },
    outfit: { top: cloth('#CDB48F', '#BFA37C'), sleeves: 'long', suit: { shirt: plain('#8D79B8', 0.75), tie: plain('#7A1220', 0.5), wide: 0.021, notch: 0.42, buttons: 1, lapels: true, square: plain('#8C1424', 0.55) }, bottom: cloth('#4A4038', '#3C332C'), tailored: true, shoes: '#1C1512', sole: '#120D0B', boots: true },
  });
  it.root.name = 'jo';
  const y = it.build.foot * 1.22;
  strike(it, { hips: { at: [0, 0.62, 0], turn: [0, 0, 0] }, spine: [0.05, 0, 0], neck: [0.02, -0.36, 0.03], arms: [{ to: [0.34, 0.9, 0.46], bend: [1, -0.5, -0.4] }, { to: [-0.4, 1.06, 0.42], bend: [-1, -0.7, -0.2] }], legs: [{ to: [0.16, y, 0.3], bend: [0.2, 0.7, 1], turn: [0, 0.2, 0] }, { to: [-0.16, y, 0.3], bend: [-0.2, 0.7, 1], turn: [0, -0.2, 0] }] });
  return it;
}
/** The host of the noisy show, with his moustache and a microphone. */
export function ratinho(): Figure {
  const it = makePerson({
    age: 'adult', face: 'grin', skin: '#EDB48E', full: 0.45, hair: { cut: 'swept', color: '#1D1412' }, glasses: { color: '#2A2B30', shape: 'slim' }, moustache: '#1A1110', hands: ['open', 'fist'],
    build: { shoulder: 0.236, depth: 0.158, belly: 0.045, limb: 0.062 },
    outfit: { top: cloth('#2B2D35', '#22242B'), sleeves: 'long', suit: { shirt: plain('#E9E4F2', 0.75), tie: plain('#A81E2E', 0.5), stripes: ['#A81E2E', '#A81E2E', '#25356E', '#C9CCD6'], wide: 0.018, notch: 0.56, buttons: 3, lapels: true }, bottom: cloth('#2B2D35', '#22242B'), tailored: true, shoes: '#141316', sole: '#0E0D10', boots: true },
  });
  it.root.name = 'ratinho';
  strike(it, { hips: { at: [0, 0.69, 0], turn: [0, 0, 0.02] }, spine: [-0.03, 0.06, 0.02], neck: [-0.06, -0.2, 0.04], legs: feet(it, 0.16) });
  sings(it, 1, [-0.05, 1.2, 0.37], [0.18, 1, -0.28]);
  hold(it, 0, { at: new Vector3(0.62, 1.22, 0.24), axis: new Vector3(0, 0.2, 1), palm: [-0.2, 0.7, 0.6], bend: [0.5, -1, -0.1], flat: true });
  return it;
}
