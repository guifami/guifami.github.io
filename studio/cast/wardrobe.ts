import { Vector3 } from 'three';
import type { Look } from '../../src/world/look.ts';
import { backpack } from './backpack.ts';
import { cort } from './cort.ts';
import { acoustic } from './instruments.ts';
import { stingray } from './stingray.ts';
import { carry } from './strap.ts';
import { whiteStrat } from './strat.ts';
import { type Person, type Recipe, hold, makePerson, plain, spot, strike } from './people.ts';

/** Who wears what. Orange is Gui's and green is Rafa's, in every age. */
const cloth = (color: string, color2 = color): Look => ({ kind: 'cloth', color, color2, rough: 0.88 });
export const ORANGE = cloth('#FF7A2A', '#FA6A1C');
export const GREEN = cloth('#2E9E4F', '#268A44');
const JEANS = cloth('#2F3E57', '#43587A');
const BLACK = cloth('#24262C', '#1B1D22');
const HAIR = '#3A2116';
const light = { shoes: '#F3EFE4', sole: '#FFFFFF' };
/** What he wears for the whole working life: a navy cable-knit quarter-zip with a small red mark, beige tailored trousers, white trainers. */
const OFFICE: Recipe['outfit'] = {
  top: cloth('#1D2B4F', '#16213F'), sleeves: 'long', under: plain('#F6F6F2', 0.85), quarterZip: { teeth: plain('#0F1730', 0.35), mark: plain('#E3182D', 0.5) },
  bottom: cloth('#D9C4A0', '#CDB68F'), tailored: true, shoes: '#FBFBF8', sole: '#FFFFFF',
};
const TAN = '#E9AE86';
/** He is young: the beard is thin, and it stays so until the end. */
const THIN = { color: '#B07F61', thick: 0.01 };

/** From the apprentice to today: the glasses come first, then the beard. The clothes of work go until the end of the career. */
export const GUI: Record<'apprentice' | 'intern' | 'junior' | 'lead' | 'today', Recipe> = {
  apprentice: {
    age: 'teen', face: 'grin', hair: { cut: 'left', color: HAIR }, hands: ['relaxed', 'relaxed'],
    outfit: OFFICE,
  },
  intern: {
    age: 'teen', face: 'grin', hair: { cut: 'swept', color: HAIR }, glasses: '#17181C', hands: ['relaxed', 'relaxed'],
    outfit: OFFICE,
  },
  junior: {
    age: 'adult', face: 'grin', hair: { cut: 'swept', color: HAIR }, skin: TAN, glasses: '#17181C', beard: THIN, hands: ['relaxed', 'relaxed'],
    outfit: OFFICE,
  },
  lead: {
    age: 'adult', face: 'smile', hair: { cut: 'swept', color: HAIR }, skin: TAN, glasses: '#17181C', beard: THIN, hands: ['relaxed', 'relaxed'],
    outfit: OFFICE,
  },
  today: {
    age: 'adult', face: 'smile', hair: { cut: 'swept', color: HAIR }, skin: TAN, glasses: '#17181C', beard: THIN, hands: ['relaxed', 'relaxed'],
    outfit: { top: ORANGE, under: BLACK, sleeves: 'rolled', collar: true, bottom: JEANS, ...light },
  },
};

const KID = { hair: '#34201A', light };
export const plaid = (color: string, color2: string, color3: string, scale = 9): Look => ({ kind: 'plaid', color, color2, color3, rough: 0.85, scale });
const DENIM = cloth('#5C7FA8', '#48678C');
const DARK = cloth('#4A4238', '#6A6050');
/** Darker than in the video, as it was on the couch of the Jô. */
const dark = (it: Recipe): Recipe => ({ ...it, hair: { ...it.hair, color: '#2A1813' } });
const kid = (who: 'gui' | 'rafa', age: 'five' | 'nine', face: Recipe['face'], outfit: Recipe['outfit'], hands: Recipe['hands'] = ['relaxed', 'relaxed']): Recipe => ({ age, face, likeness: who, hair: { cut: who === 'gui' ? 'left' : 'right', color: KID.hair }, hands, outfit });

/** The two of them, by occasion. */
export const DUO = {
  natal: {
    gui: kid('gui', 'five', 'grin', { top: cloth('#FF8A2E', '#FA7A20'), sleeves: 'long', bottom: JEANS, ...light }, ['open', 'open']),
    rafa: kid('rafa', 'five', 'grin', { top: GREEN, sleeves: 'long', bottom: cloth('#5A5346', '#6E6656'), ...light }, ['open', 'open']),
  },
  /** Between the lessons and the first festival, with the violões on their backs. */
  licao: {
    gui: kid('gui', 'nine', 'grin', { top: ORANGE, sleeves: 'short', bottom: JEANS, ...light }),
    rafa: kid('rafa', 'nine', 'grin', { top: GREEN, sleeves: 'short', bottom: DARK, ...light }),
  },
  festival: {
    gui: kid('gui', 'nine', 'grin', { top: plaid('#4F7FC0', '#2C4C86', '#E8EEF6', 10), sleeves: 'rolled', collar: true, under: plain('#FF6A1F', 0.8), bottom: JEANS, ...light }),
    rafa: kid('rafa', 'nine', 'grin', { top: cloth('#F4F4F0', '#E6E8E6'), sleeves: 'rolled', collar: true, under: plain('#2E9E4F', 0.8), bottom: DARK, ...light }),
  },
  tv: {
    gui: kid('gui', 'nine', 'grin', { top: DENIM, sleeves: 'rolled', collar: true, under: plain('#FF6A1F', 0.8), bottom: DARK, ...light }),
    rafa: kid('rafa', 'nine', 'grin', { top: cloth('#B8231C', '#9C1C16'), sleeves: 'rolled', collar: true, under: plain('#2E9E4F', 0.8), bottom: DARK, ...light }),
  },
  /** At the Programa do Jô, after a picture of the day: Gui in white with leather tabs, Rafa in a black cardigan over a white shirt. */
  jo: {
    gui: dark(kid('gui', 'nine', 'grin', { top: cloth('#F6F6F3', '#E9EAE8'), sleeves: 'long', under: plain('#EDB48E', 0.5, { soft: 0.35 }), toggles: plain('#7A4A28', 0.6), bottom: cloth('#22314F', '#2F4468'), shoes: '#23252B', sole: '#F3EFE4' })),
    rafa: dark(kid('rafa', 'nine', 'grin', { top: cloth('#1C1D21', '#141519'), sleeves: 'long', collar: true, cardigan: true, under: plain('#F6F6F3', 0.8), bottom: cloth('#7F848C', '#5F646D'), shoes: '#23252B', sole: '#F3EFE4' })),
  },
  clipe: {
    gui: kid('gui', 'nine', 'grin', { top: ORANGE, sleeves: 'rolled', collar: true, bottom: JEANS, ...light }),
    rafa: kid('rafa', 'nine', 'grin', { top: GREEN, sleeves: 'rolled', collar: true, bottom: DARK, ...light }),
  },
  capa: {
    gui: kid('gui', 'nine', 'scream', { top: cloth('#9C9B95', '#86857F'), sleeves: 'rolled', collar: true, braces: plain('#FF5A1F', 0.55), bottom: DARK, shoes: '#1F2024', hat: { shape: 'cap', look: cloth('#7C7A6B', '#66655A'), tilt: -0.3 } }, ['fist', 'fist']),
    rafa: kid('rafa', 'nine', 'howl', { top: cloth('#2A2B30', '#1E1F23'), sleeves: 'rolled', collar: true, strap: plain('#2E9E4F', 0.5), bottom: cloth('#55503F', '#716A55'), shoes: '#1F2024', hat: { shape: 'army', look: cloth('#67694C', '#53553D'), tilt: -0.26 } }, ['fist', 'relaxed']),
  },
} as const;

/** Leather that is seen on the navy jumper of work and on the orange shirt of today. Rafa has a green one, as on the cover, where his T-shirt is not green too. */
export const LEATHER = plain('#8A5530', 0.55);
export const GREEN_STRAP = plain('#2E9E4F', 0.5);
export type Load = 'violao' | 'cort' | 'strat' | 'stingray' | 'backpack';
/** Who carries an instrument in the journey has it on the back, on a strap. At work it is a backpack. */
export function dressed(name: string, recipe: Recipe, load?: Load, strap: Look = LEATHER): Person {
  const it = makePerson(recipe);
  it.root.name = name;
  if (load === 'backpack') backpack(it);
  else if (load) carry(it, load === 'violao' ? acoustic(0.94) : load === 'stingray' ? stingray(1.08) : load === 'cort' ? cort(0.84) : whiteStrat(0.86), strap, load === 'violao' ? 0.075 : undefined);
  return it;
}

/** The pose of the cover of Rock Touché. */
export function coverDuo(): { gui: Person; rafa: Person } {
  const gui = makePerson(DUO.capa.gui);
  gui.root.name = 'gui-capa';
  strike(gui, {
    hips: { at: [0, 0.445, 0], turn: [0, 0, 0.03] }, spine: [-0.13, 0.42, 0.1], neck: [-0.34, -0.22, 0.14],
    legs: [{ to: [0.27, 0.112, 0.03], bend: [0.35, 0, 1], turn: [0, 0.65, 0] }, { to: [-0.3, 0.112, 0.02], bend: [-0.35, 0, 1], turn: [0, -0.55, 0] }],
  });
  const low = cort(1.14);
  low.position.set(0.06, 0.3, 0.35);
  low.rotation.set(-0.16, 0.1, -0.33);
  gui.root.add(low);
  const a = spot(low, 0, 0.32, 0.03);
  const b = spot(low, 0, 0.56, 0.03);
  hold(gui, 1, { at: a.at, axis: a.axis, palm: [0.3, 0, -1], bend: [-1, -0.7, 0.1] });
  hold(gui, 0, { at: b.at, axis: b.axis, palm: [-1, 0, 0.35], bend: [1, -0.8, 0.1] });
  const rafa = makePerson(DUO.capa.rafa);
  rafa.root.name = 'rafa-capa';
  strike(rafa, {
    hips: { at: [-0.05, 0.335, 0], turn: [-0.1, 0.05, 0.12] }, spine: [-0.12, 0.05, 0.24], neck: [-0.42, 0.34, -0.2],
    legs: [{ to: [0.25, 0.112, 0.14], bend: [0.7, 0.4, 1], turn: [0, 0.6, 0] }, { to: [-0.375, 0.112, -0.05], bend: [-0.4, 0.5, 1], turn: [0, -0.75, 0] }],
  });
  const axe = whiteStrat(0.98);
  axe.position.set(-0.13, 0.43, 0.3);
  axe.rotation.set(-0.12, -0.1, -0.98);
  rafa.root.add(axe);
  const c = spot(axe, 0, 0.4, 0.02);
  const d = spot(axe, 0.02, -0.01, 0.07);
  hold(rafa, 0, { at: c.at, axis: c.axis, palm: [0, 0.45, 1], bend: [1, -0.6, -0.2] });
  hold(rafa, 1, { at: d.at, axis: new Vector3(0.75, 0.6, 0), palm: [0, 0, -1], bend: [-1, 0.2, -0.3], flat: true });
  return { gui, rafa };
}
