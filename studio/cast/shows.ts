import { type Group, Vector3 } from 'three';
import { COUCH } from '../../src/world/acts/gigs.ts';
import type { Look } from '../../src/world/look.ts';
import type { P3 } from '../sculpt/sdf.ts';
import { ball, group, hose, piece } from '../sculpt/shapes.ts';
import { cort } from './cort.ts';
import { feet, part, performer } from './guests.ts';
import { type Figure, type Recipe, hold, makePerson, plain, strike } from './people.ts';
import { carry } from './strap.ts';
import { whiteStrat } from './strat.ts';
import { lespaul } from './vintage.ts';
import { DUO, GREEN_STRAP, LEATHER } from './wardrobe.ts';

/** The two of them at the Jô, at the Ratinho and at the Teleton, in the clothes of those days, and who works in the bar. */
const cloth = (color: string, color2 = color): Look => ({ kind: 'cloth', color, color2, rough: 0.88 });
const BLACK = plain('#17181B', 0.6);
const child = (who: 'gui' | 'rafa', outfit: Recipe['outfit'], face: Recipe['face'] = 'sing'): Recipe => ({ age: 'nine', face, likeness: who, hair: { cut: who === 'gui' ? 'left' : 'right', color: '#2A1813' }, hands: ['fist', 'relaxed'], outfit });

/** On the couch: one hand on the knee, and the other one in the air, that tells the story. */
export function joDuo(): [Figure, Figure] {
  const sits = (name: string, recipe: Recipe, make: () => Group, strap: Look, turn: number): Figure => {
    const it = makePerson({ ...recipe, hands: ['relaxed', 'open'] });
    it.root.name = name;
    part(it, 'behind', () => carry(it, make(), strap));
    const y = COUCH.seat;
    strike(it, {
      hips: { at: [0, y + 0.1, 0], turn: [-0.05, 0, 0] }, spine: [0.05, 0, turn * 0.06], neck: [0.0, turn, -0.04],
      legs: [{ to: [0.105, y - 0.07, 0.268], bend: [0.1, 1, 0.6], turn: [0.25, 0.12, 0] }, { to: [-0.105, y - 0.06, 0.262], bend: [-0.1, 1, 0.6], turn: [0.2, -0.16, 0] }],
    });
    hold(it, 0, { at: new Vector3(0.112, y + 0.172, 0.18), axis: new Vector3(-0.22, -0.12, 1), palm: [-0.1, -1, 0], bend: [0.55, -0.4, -1], flat: true });
    hold(it, 1, { at: new Vector3(-0.2, y + 0.36, 0.3), axis: new Vector3(0.2, 0.75, 0.6), palm: [0.7, 0.4, -0.2], bend: [-0.6, -1, -0.5], flat: true });
    return it;
  };
  return [sits('gui-jo', DUO.jo.gui, () => cort(0.84), LEATHER, 0.34), sits('rafa-jo', DUO.jo.rafa, () => whiteStrat(0.86), GREEN_STRAP, 0.26)];
}
/** The two instruments of the talk, each one on its own stand, beside the couch. */
export function joStands(): Group[] {
  const dark = plain('#17181C', 0.45);
  const one = (name: string, axe: Group, turn: number): Group => {
    const it = group();
    it.name = name;
    it.userData.live = true;
    it.rotation.y = turn;
    const body = group([0, 0.13, 0.03]);
    body.rotation.x = -0.2;
    // The lowest point of the instrument rests on the two arms.
    axe.updateMatrixWorld(true);
    let low = Infinity;
    axe.traverse((n) => { const p = (n as any).geometry?.attributes.position; if (!p) return; const v = new Vector3(); for (let i = 0; i < p.count; i += 3) low = Math.min(low, v.fromBufferAttribute(p, i).applyMatrix4(n.matrixWorld).y); });
    axe.position.y -= low;
    body.add(axe);
    it.add(body);
    for (const s of [-1, 1]) it.add(piece(hose([[s * 0.15, 0.012, 0.16], [s * 0.1, 0.16, 0.02], [s * 0.02, 0.52, -0.16]], 0.011, 18, 8), dark), piece(hose([[s * 0.1, 0.15, 0.0], [s * 0.1, 0.12, 0.12], [s * 0.1, 0.16, 0.15]], 0.011, 14, 8), dark));
    it.add(piece(hose([[0, 0.5, -0.16], [0, 0.012, -0.3]], 0.011, 8, 8), dark));
    return it;
  };
  return [one('baixo-jo', cort(0.84), -0.35), one('guitarra-jo', whiteStrat(0.86), 0.4)];
}

const [PLAYS_BASS, PLAYS_GUITAR] = [
  { tilt: 0.98, at: [0.015, -0.03, 0.012] as P3, turn: 0.1, neck: [0.02, -0.34, 0.05] as P3, spine: [0.02, -0.06, 0.02] as P3, frets: 0.5, strums: -0.06 },
  { tilt: 1.06, at: [0.01, -0.03, 0.012] as P3, turn: 0.08, neck: [0.06, 0.12, -0.04] as P3, spine: [0.02, 0.08, -0.02] as P3, frets: 0.42, strums: -0.03 },
];
/** At the Ratinho: Gui with a black jacket over a white shirt, and red trousers. Rafa with a grey shirt over a black T-shirt, and jeans. */
export function ratinhoDuo(): [Figure, Figure] {
  return [
    performer('gui-ratinho', child('gui', { top: cloth('#1B1C21', '#131418'), sleeves: 'long', cardigan: true, collar: true, under: plain('#F6F6F3', 0.8), bottom: cloth('#B3202B', '#98151F'), shoes: '#2A2B30', sole: '#F6F4EE' }), () => cort(0.84), BLACK, PLAYS_BASS),
    performer('rafa-ratinho', child('rafa', { top: cloth('#77839B', '#667189'), sleeves: 'rolled', collar: true, under: plain('#1B1C21', 0.8), bottom: cloth('#35568A', '#2A4670'), shoes: '#7A5236', sole: '#E9E0CF' }), () => whiteStrat(0.86), BLACK, PLAYS_GUITAR),
  ];
}
/** At the Teleton of 2015: a pale shirt open over a white T-shirt and a black bass, and an olive shirt with a black guitar. */
export function teletonDuo(): [Figure, Figure] {
  const night: [number, string][] = [[0, '#050506'], [8, '#0B0B0D'], [30, '#121215'], [90, '#17181C']];
  return [
    performer('gui-teleton', child('gui', { top: cloth('#DDE6EE', '#CBD6E1'), sleeves: 'rolled', collar: true, under: plain('#FFFFFF', 0.8), bottom: cloth('#7FA3C8', '#6489B1'), shoes: '#E9E6DE', sole: '#FFFFFF' }), () => cort(0.84, plain('#141519', 0.24, { coat: 0.8 })), BLACK, { ...PLAYS_BASS, neck: [0.02, 0.06, 0.05] }),
    performer('rafa-teleton', child('rafa', { top: cloth('#6E7566', '#5C6355'), sleeves: 'rolled', collar: true, under: plain('#1D5F66', 0.8), bottom: cloth('#2B3854', '#394A6B'), shoes: '#1B1C20', sole: '#F6F4EE' }), () => lespaul(0.86, night), BLACK, PLAYS_GUITAR),
  ];
}

/** Two waiters behind the counter of the bar: a white shirt, a black vest and a bow tie. They are nobody in particular. */
export function waiters(): Figure[] {
  return ([['short', '#2A1A14', '#D59B73', 1], ['slick', '#15110F', '#EDB48E', -1]] as const).map(([cut, color, skin, s]) => {
    const it = makePerson({ age: 'adult', face: 'smile', skin, hair: { cut, color }, hands: ['relaxed', 'open'], outfit: { top: cloth('#F7F7F4', '#ECECE8'), sleeves: 'long', collar: true, vest: cloth('#17181C', '#101114'), bottom: cloth('#17181C', '#101114'), shoes: '#111214', boots: true } });
    strike(it, { hips: { at: [0, 0.69, 0], turn: [0, 0, 0] }, spine: [0, 0, s * 0.03], neck: [0.03, s * 0.35, 0], legs: feet(it, 0.13), arms: [{ to: [0.3, 1.0, 0.26], bend: [1, -0.4, -0.5] }, { to: [-0.32, 1.02, 0.26], bend: [-1, -0.4, -0.5] }] });
    const y = it.build.torso * 0.97;
    const bow = plain('#C3202C', 0.55);
    for (const k of [-1, 1]) it.spine.add(piece(ball(0.03, 12), bow, [k * 0.033, y, it.build.depth + 0.035], [0, 0, k * 0.2], [1.25, 0.8, 0.5]));
    it.spine.add(piece(ball(0.014, 10), bow, [0, y, it.build.depth + 0.045]));
    return it;
  });
}
