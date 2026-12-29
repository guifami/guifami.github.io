import { type Group, Vector3 } from 'three';
import { drumming } from '../../src/world/acts/band.ts';
import type { Look } from '../../src/world/look.ts';
import { wear } from '../../src/world/puppet.ts';
import { metal } from '../kit.ts';
import { ball, group, piece, pill, rod } from '../sculpt/shapes.ts';
import { type Figure, type Person, type Recipe, makePerson, plain } from './people.ts';
import { fasten } from './strap.ts';
import { LEATHER } from './wardrobe.ts';

const cloth = (color: string, color2 = color): Look => ({ kind: 'cloth', color, color2, rough: 0.88 });
const pants = [cloth('#2B3244', '#232A3A'), cloth('#4A4E58', '#3D414B'), cloth('#C9B791', '#BCA981')];
const who = (skin: string, cut: Recipe['hair']['cut'], hair: string, i: number, outfit: Partial<Recipe['outfit']> & { top: Look }, more: Partial<Recipe> = {}): Recipe => ({
  age: 'adult', face: i % 2 ? 'grin' : 'smile', skin, hair: { cut, color: hair }, hands: ['relaxed', 'relaxed'],
  outfit: { sleeves: 'long', collar: true, bottom: pants[i % 3], tailored: true, shoes: i % 2 ? '#3A2A20' : '#23252B', sole: '#17181C', ...outfit }, ...more,
});
/** A jacket without a tie, as people wear it in a bank that makes software. */
const blazer = (color: string, color2: string, shirt: string) => ({ top: cloth(color, color2), suit: { shirt: cloth(shirt), notch: 0.13, buttons: 2, lapels: true } });

/** The eight whom Gui leads. They have no names, and they are not portraits of anybody. */
export const SQUAD: readonly { id: string; part: 'java' | 'ios' | 'android' | 'qa'; recipe: Recipe }[] = [
  { id: 'java', part: 'java', recipe: who('#8D5A3C', 'short', '#1B1614', 0, blazer('#2A3550', '#222C44', '#F6F6F3')) },
  { id: 'ios-1', part: 'ios', recipe: who('#F1C3A0', 'left', '#8A5A30', 1, { top: cloth('#CFE0F2', '#BFD3EA') }) },
  { id: 'ios-2', part: 'ios', recipe: who('#C98A62', 'right', '#1B1614', 2, { top: cloth('#F6F6F3', '#E6E8E8') }, { glasses: '#17181C' }) },
  { id: 'android-1', part: 'android', recipe: who('#6B432C', 'short', '#120E0D', 3, blazer('#5B6068', '#4D525A', '#DCE8F4')) },
  { id: 'android-2', part: 'android', recipe: who('#E9AE86', 'right', '#C9A25C', 4, { top: cloth('#7E93B5', '#6F84A8') }) },
  { id: 'qa-1', part: 'qa', recipe: who('#D79A70', 'left', '#2A1A14', 5, { top: cloth('#F6F6F3', '#E6E8E8') }, { glasses: '#17181C' }) },
  { id: 'qa-2', part: 'qa', recipe: who('#8D5A3C', 'right', '#1B1614', 6, blazer('#6E2F36', '#5F272E', '#F6F6F3')) },
  { id: 'qa-3', part: 'qa', recipe: who('#F1C3A0', 'short', '#7A3E1E', 7, { top: cloth('#3F6B62', '#365E56') }) },
];

/** The clothes of those who work on a stage. */
const black = (i: number): Recipe['outfit'] => ({ top: cloth(['#1B1C21', '#23252C', '#2B2D35'][i % 3]), sleeves: i % 2 ? 'short' : 'rolled', bottom: cloth('#26282F', '#1D1F25'), shoes: '#F3EFE4', sole: '#FFFFFF' });
/** Puts an instrument in front of somebody, with the neck to the left hand, on a strap over the left shoulder. */
export function inFront(person: Figure, it: Group, tilt = -1.12): void {
  const { depth, torso } = person.build;
  it.position.set(-0.06, torso * 0.24, depth + 0.075);
  it.rotation.set(0, 0, tilt);
  person.spine.add(it);
  fasten(person, it, LEATHER, 1, false);
}
export function player(name: string, recipe: Recipe): Person {
  const it = makePerson(recipe);
  it.root.name = name;
  return it;
}
/** The drummer of the last show, sitting, with a stick in each hand. */
export function onDrums(): Figure {
  const it = makePerson({ age: 'adult', face: 'grin', skin: '#C98A62', hair: { cut: 'short', color: '#1B1614' }, hands: ['fist', 'fist'], outfit: { ...black(1), sleeves: 'short' } });
  it.root.name = 'bateria';
  wear(it, drumming(it.build, 0));
  it.root.updateMatrixWorld(true);
  const hickory = plain('#E8C891', 0.5);
  for (const i of [0, 1] as const) {
    const hand = it.root.worldToLocal(it.arms[i].end.getWorldPosition(new Vector3()));
    const tip = new Vector3(i ? -0.08 : 0.1, hand.y + 0.05, hand.z + 0.3);
    const stick = group();
    stick.add(piece(rod(0.0085, 0.4, 8, 0.006), hickory, [0, 0.12, 0]), piece(ball(0.011, 8), hickory, [0, 0.325, 0]));
    stick.position.copy(hand).add(new Vector3(0, -0.045, 0.02));
    stick.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), tip.sub(stick.position).normalize());
    it.root.add(stick);
    stick.updateMatrixWorld(true);
    it.arms[i].end.attach(stick);
  }
  return it;
}
/** Who plays the keys, standing. */
export function onKeys(): Figure {
  const it = makePerson({ age: 'adult', face: 'smile', skin: '#F1C3A0', hair: { cut: 'right', color: '#6B3A1E' }, hands: ['open', 'open'], outfit: { ...black(2), sleeves: 'rolled' } });
  it.root.name = 'teclas';
  return it;
}

/** A drum kit in the size of the figures, looking to +Z. */
export function drums(skin: string): Group {
  const it = group();
  const shell = plain(skin, 0.3, { coat: 0.8 });
  const Q = Math.PI / 2;
  const drum = (r: number, h: number, at: [number, number, number], turn: [number, number, number]) => { const d = group(at); d.rotation.set(...turn); d.add(piece(rod(r, h, 30), shell), piece(rod(r * 1.03, 0.035, 30), metal(), [0, h / 2, 0]), piece(rod(r * 1.03, 0.035, 30), metal(), [0, -h / 2, 0]), piece(rod(r * 0.96, 0.01, 30), plain('#F6F1E4', 0.6), [0, h / 2 + 0.02, 0])); it.add(d); };
  drum(0.42, 0.42, [0, 0.42, 0.22], [Q, 0, 0]);
  drum(0.18, 0.2, [-0.25, 0.98, 0.18], [0.35, 0, 0]); drum(0.18, 0.2, [0.25, 0.98, 0.18], [0.35, 0, 0]);
  drum(0.23, 0.34, [0.66, 0.42, 0], [0.1, 0, 0]); drum(0.2, 0.16, [-0.6, 0.62, 0], [0.12, 0, 0]);
  const brass = metal('#E2B65A', 0.25);
  for (const [x, y, r] of [[-0.78, 1.32, 0.3], [0.8, 1.38, 0.33], [-0.95, 0.95, 0.2]] as const) it.add(piece(rod(0.014, y, 6), metal(), [x, y / 2, 0]), piece(pill(r, 0.03, 0.9, 30, r * 0.3), brass, [x, y, 0], [0.22, 0, x < 0 ? 0.12 : -0.12]));
  return it;
}
