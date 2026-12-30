import { Vector3 } from 'three';
import { strike } from '../../src/world/puppet.ts';
import type { Look } from '../../src/world/look.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { touch } from '../sculpt/sdf.ts';
import { group, hoop, hose, piece } from '../sculpt/shapes.ts';
import { feet, fret, strum, wield } from './guests.ts';
import { type Figure, hold, makePerson, plain } from './people.ts';
import { LEATHER } from './wardrobe.ts';
import { twelve } from './yamaha.ts';

const cloth = (color: string, color2 = color): Look => ({ kind: 'cloth', color, color2, rough: 0.9 });

/** The father of the brothers: grey T-shirt with his glasses hanging from it, and denim shorts. */
export function father(): Figure {
  const it = makePerson({
    age: 'adult', face: 'grin', skin: '#EDB291', full: 0.42, wide: 1.07, hair: { cut: 'cropped', color: '#2C1C15' }, hands: ['open', 'relaxed'],
    build: { head: 0.316, leg: 0.71, torso: 0.53, shoulder: 0.236, depth: 0.15, belly: 0.03, limb: 0.062, neck: 0.055 },
    outfit: { top: cloth('#B9BDC4', '#A9AEB7'), sleeves: 'short', bottom: { kind: 'cloth', color: '#7FA9D8', color2: '#6B97CA', rough: 0.9 }, shorts: 'knee', shoes: '#1F2C4A', sole: '#E9ECEF' },
  });
  it.root.name = 'pai';
  // One lens above the other, as glasses hang from a collar.
  const T = it.build.torso;
  const own = group();
  const dark = plain('#17181C', 0.2, { coat: 1 });
  const on = (x: number, y: number): P3 => [x, y, touch(it.shirt, x, y, 0.5) + 0.009];
  for (const [x, y] of [[0.012, T * 0.8], [0.02, T * 0.8 - 0.078]] as const) own.add(piece(hoop(0.031, 0.0034, 30), dark, on(x, y), [-0.14, 0.1, 0]));
  own.add(piece(hose([on(-0.012, T * 0.8 - 0.03), on(-0.016, T * 0.8 - 0.039), on(-0.009, T * 0.8 - 0.05)], 0.0032, 8, 6), dark), piece(hose([on(0.03, T * 0.8 + 0.026), on(0.034, T * 0.9), [0.03, T * 0.985, touch(it.shirt, 0.03, T * 0.9, 0.5) - 0.005]], 0.003, 10, 6), dark));
  it.spine.add(own);
  // An arm around her, and the other one up.
  strike(it, { hips: { at: [0, it.build.leg * 0.985, 0], turn: [0, 0, 0] }, spine: [0.0, 0, 0.02], neck: [-0.02, 0, -0.04], legs: feet(it, 0.13, 0.25) });
  hold(it, 1, { at: new Vector3(-0.57, 1.02, 0.02), axis: new Vector3(0, 0.2, 1), palm: [0, -1, 0.1], bend: [-0.4, -0.7, -0.6], flat: true });
  return it;
}
/** And the mother: her hair pulled back, two pearls, and a blouse full of leaves. */
export function mother(): Figure {
  const it = makePerson({
    age: 'adult', face: 'grin', teeth: true, earrings: '#F7F2EA', lips: '#B8434A', skin: '#D99B74', full: 0.5, hair: { cut: 'tied', color: '#15110F' }, hands: ['relaxed', 'open'],
    build: { head: 0.258, leg: 0.62, thigh: 0.3, torso: 0.46, shoulder: 0.2, depth: 0.142, belly: 0.018, arm: 0.235, fore: 0.215, limb: 0.055, hand: 0.062, foot: 0.1, hipW: 0.1 },
    outfit: { top: plain('#FFFFFF', 0.9), leaves: ['#F4EDDD', '#C9202F', '#2C7A47', '#17211D', '#D63B45', '#3F8F58'], low: true, sleeves: 'short', bottom: cloth('#1B1C21', '#15161A'), shorts: 'knee', shoes: '#17181C', sole: '#F7F5EE' },
  });
  it.root.name = 'mae';
  strike(it, { hips: { at: [0, it.build.leg * 0.985, 0], turn: [0, 0, 0] }, spine: [0.0, 0, -0.03], neck: [-0.03, 0, 0.1], legs: feet(it, 0.11, 0.25) });
  return it;
}
/** The grandmother: shorter than all of them, with her large glasses, two gold hoops and the lighter strands in her hair. */
export function grandmother(): Figure {
  const it = makePerson({
    age: 'adult', face: 'smile', earrings: { hoop: '#E2AE4C' }, lips: '#C4636B', skin: '#E3AD88', full: 0.36, wide: 1.05,
    hair: { cut: 'layered', color: '#7B5232', light: '#BD9160', brows: '#7B563A' }, glasses: { color: '#241C22', shape: 'large', fleck: '#8A6E78' }, hands: ['open', 'relaxed'],
    build: { head: 0.264, leg: 0.5, thigh: 0.235, torso: 0.45, shoulder: 0.21, depth: 0.176, belly: 0.03, arm: 0.212, fore: 0.195, limb: 0.064, hand: 0.061, foot: 0.09, hipW: 0.106, neck: 0.04 },
    outfit: { top: cloth('#F0E3A6', '#E7D891'), sleeves: 'short', loose: true, bottom: cloth('#22242B', '#1A1C22'), shoes: '#B98D68', sole: '#B98D68', boots: true },
  });
  it.root.name = 'vo';
  strike(it, { hips: { at: [0, it.build.leg * 0.985, 0], turn: [0, 0, 0] }, spine: [0, 0, 0.02], neck: [-0.03, 0, -0.06], legs: feet(it, 0.11, 0.25) });
  return it;
}
/** The grandfather, with the twelve strings that everybody knew him by. */
export function grandfather(): Figure {
  const it = makePerson({
    age: 'elder', face: 'smile', hair: { cut: 'grey', color: '#D9D4CC' }, moustache: '#F1EEE6', skin: '#E3A37E', hands: ['fist', 'relaxed'],
    outfit: { top: { kind: 'plaid', color: '#EEE7D3', color2: '#C2B48E', color3: '#8FA6A0', rough: 0.85, scale: 7 }, sleeves: 'short', collar: true, bottom: { kind: 'cloth', color: '#3F5F8C', color2: '#5D7FAE', rough: 0.9 }, shoes: '#3A2A20', hat: { shape: 'flat', look: { kind: 'cloth', color: '#24262C', color2: '#2E3139', rough: 0.95 } } },
  });
  it.root.name = 'avo';
  const axe = twelve(1.06);
  strike(it, { hips: { at: [0, it.build.leg * 0.985, 0], turn: [0, 0, 0] }, spine: [0.02, 0, 0], neck: [0, 0, 0], legs: feet(it, 0.13, 0.25) });
  wield(it, axe, LEATHER, { tilt: 1.14, at: [0.0, 0.0, 0.07], turn: 0.05 });
  fret(it, axe, 0.44);
  strum(it, axe, -0.03);
  return it;
}
