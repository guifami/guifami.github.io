import type { SkillGroup } from './content.ts';
import { PARTS, PHONE, type SetId } from './journey.ts';

/**
 * The soundtrack: one original theme of a few notes, and one movement for each time of his life. Each movement has its own tempo,
 * key, harmony and instruments. A second voice comes in with his brother, goes away at the goodbye, and is back in the last show.
 */
export const TICKS_PER_BAR = 16;

/** A note of the tune, in degrees of the major scale of the movement: when it starts, how high it is, and for how long, in sixteenths. */
export type Note = readonly [tick: number, semitones: number, length: number, degree: number];
const SCALE = [0, 2, 4, 5, 7, 9, 11] as const;
/** The height of a degree, counted from the first note of the scale. The degrees go on over the octave: 8 is the 1 above. */
export const height = (degree: number): number => { const i = degree - 1; return SCALE[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7); };

/** Reads bars such as `5,:6 1:2 3:8`: degree, octave below (`,`) or above (`'`), and length. `_` is a rest, and `|` ends a bar. */
export function readTune(text: string): Note[] {
  const out: Note[] = [];
  text.split('|').forEach((bar, n) => {
    let at = 0;
    for (const [, name, octave, length] of bar.matchAll(/([1-7_])([,']?):(\d+)/g)) {
      const degree = +name + (octave === ',' ? -7 : octave === "'" ? 7 : 0);
      if (name !== '_') out.push([n * TICKS_PER_BAR + at, height(degree), +length, degree]);
      at += +length;
    }
    if (at !== TICKS_PER_BAR) throw new Error(`Bar ${n + 1} has ${at} sixteenths: ${bar}`);
  });
  return out;
}

export interface Chord { /** The lowest note, counted from the first one of the scale. */ bass: number; /** The other notes, within one octave. */ tones: readonly number[] }
const DEGREES: Record<string, number> = { I: 1, ii: 2, iii: 3, IV: 4, V: 5, vi: 6 };
/** Reads `ii7`, `Vsus`, `IVmaj9` or `I/3`: every note belongs to the scale, so nothing is ever out of place. */
export function readChord(name: string): Chord {
  const [, root, kind, , under] = /^(iii|ii|IV|I|vi|V)(maj7|maj9|add9|sus|7|9|)(\/([1-7]))?$/.exec(name) ?? [];
  if (!root) throw new Error(`Unknown chord: ${name}`);
  const d = DEGREES[root];
  const steps = { '': [0, 2, 4], sus: [0, 3, 4], add9: [0, 2, 4, 8], 7: [0, 2, 4, 6], maj7: [0, 2, 4, 6], 9: [2, 4, 6, 8], maj9: [2, 4, 6, 8] }[kind as '' | 'sus' | 'add9' | '7' | 'maj7' | '9' | 'maj9'];
  const low = height(under ? +under : d);
  return { bass: low > 6 ? low - 12 : low, tones: steps.map((s) => ((height(d + s) % 12) + 12) % 12).sort((a, b) => a - b) };
}

export type Singer = 'bells' | 'nylon' | 'piano' | 'keys' | 'strings' | 'lead';
export interface Movement {
  bpm: number;
  /** The first note of the scale, as a MIDI number, in the height of the tune. */
  key: number;
  /** One for each half bar. */
  chords: readonly Chord[];
  tune: readonly Note[];
  bars: number;
  /** Who sings the tune, and who sings the second voice, a third below it. */
  sings: readonly Singer[];
  second: Singer;
  /** How late the even sixteenths come, in parts of a sixteenth. */
  swing: number;
  /** The fingers on the strings: 0 is the bass, and the others go up the chord. -1 is silence. */
  pick: readonly number[];
  /** When the hands on the keys (or on the electric guitar) play the chord, and how strong. */
  comp: readonly number[];
  /** The left hand of the piano, one note at a time, as in `pick`. */
  broken: readonly number[];
  bass: readonly (readonly [tick: number, step: 'low' | 'high' | 'fifth', length: number])[];
  arp: readonly number[];
  kick: readonly number[]; snare: readonly number[]; hat: readonly number[];
  /** Soft brushes in place of the sticks. */
  brush?: boolean;
  /** Makes up for what sounds louder or softer. */
  gain: number;
}
const beat = (text: string): number[] => [...text.replaceAll(' ', '')].map((c) => (c === '.' ? 0 : +c / 9));
const steps = (text: string): number[] => [...text.replaceAll(' ', '')].map((c) => (c === '.' ? -1 : +c));
const NOTHING = beat('.... .... .... ....');
const NOBODY = steps('.... .... .... ....');
type Plan = Omit<Partial<Movement>, 'chords' | 'tune'> & Pick<Movement, 'bpm' | 'key' | 'sings' | 'gain'> & { chords: string; tune: string };
function movement({ chords, tune, ...more }: Plan): Movement {
  // `ii7 V` in a bar is one chord for each half of it.
  const list = chords.split('|').flatMap((bar) => { const [a, b = a] = bar.trim().split(/\s+/); return [readChord(a), readChord(b)]; });
  return { second: 'nylon', swing: 0, pick: NOBODY, comp: NOTHING, broken: NOBODY, bass: [[0, 'low', 14]], arp: NOBODY, kick: NOTHING, snare: NOTHING, hat: NOTHING, ...more, chords: list, tune: readTune(tune), bars: list.length / 2 };
}

/** The theme: a question that goes up from the fifth, and its answer. All the movements remember it. */
const THEME = '5,:6 1:2 3:8 | 2:6 1:2 5,:8 | 6,:6 1:2 4:6 3:2 | 2:12 _:4 | 5,:6 1:2 3:8 | 2:6 3:2 5:8 | 6:6 5:2 4:4 2:4 | 1:12 _:4';
const THEME_CHORDS = 'I | V/7 | IV | Vsus V | I | iii7 | ii7 V7 | I';
const BRIDGE = "6:6 5:2 3:8 | 5:6 3:2 1:8 | 4:4 3:4 2:4 1:4 | 2:12 _:4 | 6:6 5:2 1':8 | 7:4 5:4 3:8 | 4:6 3:2 2:4 7,:4 | 1:12 _:4";
const BRIDGE_CHORDS = 'vi7 | I/3 | IVmaj7 | Vsus V | IVmaj7 | iii7 | ii7 V7 | I';

export const MOVEMENTS = {
  /** The city at night, before anything: pieces of the theme, far away. */
  noite: movement({
    bpm: 66, key: 62, sings: ['bells'], gain: 1.1,
    chords: 'vi9 | vi9 | IVmaj9 | IVmaj9 | ii9 | ii9 | Vsus | Vsus', tune: '_:16 | 5,:6 1:2 3:8 | _:16 | 6,:6 1:2 5:8 | _:16 | 6,:6 1:2 4:8 | 2:16 | _:16',
    bass: [[0, 'low', 12], [12, 'fifth', 4]], arp: steps('1..3 ..2. 4..3 ..1.'), kick: beat('4... .... ..2. ....'),
  }),
  /** A music box, and the first strings. */
  infancia: movement({
    bpm: 84, key: 62, sings: ['bells'], second: 'bells', gain: 1.15,
    chords: `${THEME_CHORDS} | ${BRIDGE_CHORDS}`, tune: `${THEME} | ${BRIDGE}`,
    pick: steps('0.2. 3.2. 1.2. 4.2.'), bass: [[0, 'low', 8], [8, 'fifth', 7]], hat: beat('..2. ..3. ..2. ..3.'), brush: true,
  }),
  /** Two violões, played with the fingers, at home and in the theatre. */
  violao: movement({
    bpm: 94, key: 67, sings: ['nylon', 'lead'], second: 'nylon', gain: 0.95,
    chords: `I | V/7 | IVmaj7 | Vsus V | I | vi7 | ii7 V7 | I | ${BRIDGE_CHORDS}`,
    tune: `5,:2 1:2 3:6 2:2 1:4 | 2:6 1:2 5,:8 | 6,:2 1:2 4:6 3:2 1:4 | 2:12 _:4 | 5,:2 1:2 3:6 4:2 5:4 | 6:4 5:2 3:10 | 4:4 3:2 2:6 7,:4 | 1:12 _:4 | ${BRIDGE}`,
    pick: steps('0.32 1.42 0.32 1.43'), comp: beat('5... .... 4... ....'), bass: [[0, 'low', 7], [8, 'fifth', 5], [14, 'low', 2]],
    kick: beat('6... .... 5... ....'), snare: beat('.... 4... .... 4..1'), hat: beat('4.2. 4.3. 4.2. 4.3.'), brush: true,
  }),
  /** On the air: the band of the duo. */
  noar: movement({
    bpm: 116, key: 69, sings: ['lead'], second: 'lead', gain: 0.88,
    chords: 'I | vi7 | IV | V | I | I/3 | IV V | I | I | iii7 | IVmaj7 | Vsus V | I/3 | iii7 | ii7 V7 | I',
    tune: "3:3 3:3 5:4 3:2 2:4 | 1:6 2:2 3:8 | 4:3 4:3 3:4 2:2 1:4 | 2:12 5,:2 1:2 | 3:3 3:3 5:4 6:2 5:4 | 1':6 7:2 5:8 | 6:3 5:3 4:4 3:2 2:4 | 1:10 _:6 | 5:4 1':6 7:2 6:4 | 5:12 3:4 | 4:4 6:6 5:2 3:4 | 2:12 _:4 | 5:4 1':6 2':2 1':4 | 7:4 5:8 3:4 | 4:3 3:3 2:4 1:2 7,:4 | 1:12 _:4",
    pick: steps('0.3. 2.4. 1.3. 2.4.'), comp: beat('9..6 ..7. ..8. 6.5.'), bass: [[0, 'low', 3], [3, 'low', 3], [6, 'low', 2], [8, 'low', 2], [10, 'fifth', 2], [12, 'high', 2], [14, 'fifth', 2]],
    kick: beat('9... ..6. 9.5. ....'), snare: beat('.... 9... .... 9..2'), hat: beat('7.4. 7.4. 7.4. 7.5.'),
  }),
  /** The goodbye. The second voice is still there at the start. */
  despedida: movement({
    bpm: 70, key: 62, sings: ['piano'], second: 'strings', gain: 0.95,
    chords: 'vi7 | V/7 | IVmaj7 | Vsus V | I | iii7 | ii7 V7 | Iadd9', tune: THEME,
    broken: steps('0.1. 2.3. 4.3. 2.1.'), pick: steps('0... 2... 3... 2...'), bass: [[0, 'low', 15]],
  }),
  /** The years of code: clean, electric, and always moving on. */
  cidade: movement({
    bpm: 102, key: 65, sings: ['keys'], gain: 0.9,
    chords: 'IVmaj9 | V | vi7 | I/3 | IVmaj7 | V | iii7 vi7 | ii7 Vsus',
    tune: "3:3 2:3 1:2 5:8 | 2:3 1:3 2:2 5,:8 | 3:3 2:3 1:2 3:8 | 1:3 2:3 1:2 5,:8 | 6,:3 1:3 3:10 | 2:3 3:3 2:2 5:8 | 5:6 3:2 1':8 | 6:4 4:4 2:8",
    comp: beat('6..4 ..5. ..4. ....'), bass: [[0, 'low', 3], [3, 'low', 2], [6, 'high', 2], [10, 'fifth', 2], [14, 'low', 2]], arp: steps('1.32 .4.3 1.32 .423'),
    kick: beat('8... .... 7.3. ....'), snare: beat('.... 6... .... 6...'), hat: beat('4.2. 5.2. 4.2. 5.23'),
  }),
  /** The workshop: the same city, with more play in it. */
  oficina: movement({
    bpm: 108, key: 65, sings: ['keys'], gain: 0.92,
    chords: 'vi7 | IVmaj7 | I | V | vi7 | IVmaj7 | ii7 | Vsus V', tune: '6,:2 1:2 3:4 5:8 | 3:6 1:10 | 5,:2 1:2 3:4 5:8 | 2:16 | 6,:2 1:2 3:4 6:8 | 5:6 3:10 | 4:4 2:4 1:8 | 2:8 5:8',
    comp: beat('..5. ..4. ..5. ..4.'), bass: [[0, 'low', 3], [4, 'high', 2], [6, 'low', 3], [11, 'fifth', 2], [14, 'high', 2]], arp: steps('1323 4323 1323 4342'),
    kick: beat('8... ..4. ..7. ....'), snare: beat('.... 6... .... 6..2'), hat: beat('3.4. 3.4. 3.4. 3.44'),
  }),
  /** The room where the payments cannot stop. It holds its breath until the end. */
  pulso: movement({
    bpm: 118, key: 65, sings: ['keys'], gain: 0.88,
    chords: 'vi7 | vi7 | IVmaj7 | V | vi7 | iii7 | IVmaj7 | V', tune: "6,:4 _:4 6,:4 5,:4 | 3:12 _:4 | 4:4 _:4 4:4 3:4 | 2:12 _:4 | 6,:4 _:4 1:4 7,:4 | 5:12 _:4 | 4:4 6:4 1':8 | 7:12 _:4",
    comp: beat('5... .... ..4. ....'), bass: [[0, 'low', 2], [2, 'low', 2], [4, 'low', 2], [6, 'low', 2], [8, 'low', 2], [10, 'low', 2], [12, 'fifth', 2], [14, 'low', 2]], arp: steps('1.2. 3.2. 1.2. 4.3.'),
    kick: beat('8... 6... 8... 6...'), snare: beat('.... 5... .... 5...'), hat: beat('..4. ..4. ..4. ..42'),
  }),
  /** The gates of the schools: strings, slow and proud. */
  formatura: movement({
    bpm: 78, key: 70, sings: ['strings', 'piano'], gain: 0.95,
    chords: 'I | V/7 | vi7 | iii7 | IV | I/3 | ii7 V7 | I | I | IVmaj7 | ii7 | iii7 | V7 | vi7 | IV V | I',
    tune: "5,:4 1:4 3:8 | 2:6 3:2 5:8 | 6:6 5:2 3:8 | 5:6 3:2 2:8 | 1:4 3:4 4:8 | 5:6 3:2 1:8 | 4:4 3:4 2:4 7,:4 | 1:16 | 5:4 1':8 7:4 | 6:12 5:4 | 4:4 6:8 5:4 | 3:12 _:4 | 2:4 4:8 3:4 | 1:4 3:8 2:4 | 4:4 3:4 2:8 | 1:16",
    broken: steps('0.1. 2.1. 3.1. 2.1.'), bass: [[0, 'low', 8], [8, 'fifth', 7]], kick: beat('6... .... ..3. ....'), snare: beat('.... .... .... ..12'), hat: beat('.... 2... .... 2...'), brush: true,
  }),
  /** The library: an evening with books and warm keys. */
  biblioteca: movement({
    bpm: 76, key: 67, sings: ['nylon'], gain: 1.05, swing: 0.3,
    chords: 'ii9 | V7 | Imaj9 | vi7 | ii9 | V7 | iii7 vi7 | ii7 V7',
    tune: '_:4 4:4 3:2 2:2 6,:4 | 2:6 7,:2 5,:8 | _:4 3:4 5:2 3:2 7,:4 | 1:12 _:4 | _:4 4:4 6:2 5:2 4:4 | 5:6 4:2 2:8 | 3:4 2:4 1:8 | 2:6 1:2 7,:8',
    comp: beat('6... ..4. ...3 ....'), bass: [[0, 'low', 6], [6, 'fifth', 2], [8, 'high', 4], [14, 'fifth', 2]],
    kick: beat('6... .... ..4. ....'), snare: beat('.... 5... .... 5...'), hat: beat('3.2. 3.2. 3.2. 3.2.'), brush: true,
  }),
  /** Alone at the piano. */
  hino: movement({
    bpm: 68, key: 62, sings: ['piano'], gain: 1.1,
    chords: `I | V/7 | IVadd9 | Vsus V | I | iii7 | ii7 V7 | Iadd9 | ${BRIDGE_CHORDS}`, tune: `${THEME} | ${BRIDGE}`,
    broken: steps('0.2. 3.2. 4.2. 3.2.'), bass: [[0, 'low', 15]],
  }),
  /** The last show: everybody is back. */
  final: movement({
    bpm: 112, key: 62, sings: ['lead', 'strings'], second: 'lead', gain: 0.86,
    chords: `I | V/7 | IV | Vsus V | I | vi7 | ii7 V7 | I | I | iii7 | IVmaj7 | Vsus V | I/3 | iii7 | ii7 V7 | I`,
    tune: "5,:3 1:3 3:6 2:2 1:2 | 2:3 1:3 5,:10 | 6,:3 1:3 4:6 3:2 1:2 | 2:12 _:4 | 5,:3 1:3 3:6 4:2 5:2 | 6:3 5:3 3:10 | 4:3 3:3 2:6 7,:4 | 1:12 _:4 | 5:4 1':6 7:2 6:4 | 5:12 3:4 | 4:4 6:6 5:2 3:4 | 2:12 _:4 | 5:4 1':6 2':2 1':4 | 7:4 5:8 3:4 | 4:3 3:3 2:4 1:2 7,:4 | 1:12 _:4",
    pick: steps('0.32 1.42 0.32 1.43'), comp: beat('9..5 ..7. ..7. 5.5.'), broken: steps('0... 2... 3... 2...'), bass: [[0, 'low', 3], [3, 'low', 3], [6, 'fifth', 2], [8, 'low', 4], [12, 'high', 2], [14, 'fifth', 2]], arp: steps('1.3. 2.4. 1.3. 2.4.'),
    kick: beat('9... ..5. 9... ..3.'), snare: beat('.... 9... .... 9..2'), hat: beat('7.4. 7.4. 7.4. 7.55'),
  }),
} satisfies Record<string, Movement>;
export type MovementId = keyof typeof MOVEMENTS;
const ALL: Readonly<Record<MovementId, Movement>> = MOVEMENTS;

const HOMES: Readonly<Record<SetId, MovementId>> = {
  titulo: 'noite', infancia: 'infancia', natal: 'violao', troca: 'violao', teatro: 'violao', tv: 'noar', programas: 'noar', telas: 'noar',
  conversor: 'despedida', cidade: 'cidade', paineis: 'oficina', pix: 'cidade', formacao: 'formatura', loja: 'biblioteca', piano: 'hino', show: 'final',
};
/** After the hills, the way becomes digital, and the music too. */
const DIGITAL = 34;
const alarmed = (x: number, state: Readonly<Record<string, number>>): boolean => (state['fixed'] ?? 0) <= 0.5 && x > PHONE.breaks - 1 && x < 52;
/** What is played at each place. */
export function movementAt(set: SetId, x: number, state: Readonly<Record<string, number>> = {}): MovementId {
  if (set === 'conversor' && x > DIGITAL) return 'cidade';
  if (set === 'pix' && alarmed(x, state)) return 'pulso';
  return HOMES[set];
}

export const chordAt = (id: MovementId, tick: number): Chord => { const { chords } = ALL[id]; return chords[Math.floor((((tick / 8) % chords.length) + chords.length) % chords.length)]; };
/** The notes of the chord on an instrument, from its lowest one: they stay close to each other when the chord changes. */
export function voicing(id: MovementId, tick: number, low: number): number[] {
  const { tones } = chordAt(id, tick);
  return tones.map((t) => { const n = ALL[id].key + t; return n + 12 * Math.ceil((low - n) / 12); }).sort((a, b) => a - b);
}
/** The bass of the chord, in the octave of a bass. */
export const bassAt = (id: MovementId, tick: number): number => { let n = ALL[id].key + chordAt(id, tick).bass; while (n > 40) n -= 12; while (n < 28) n += 12; return n; };
/** Notes for the steps of the visitor: always inside the chord of the moment. */
export function stepNote(id: MovementId, tick: number, step: number): number {
  const notes = voicing(id, tick, 62);
  return notes[[0, 2, 1, notes.length - 1][((step % 4) + 4) % 4]];
}

/** Holds the place in the music. A new movement always waits for the next half bar, so that nothing is ever cut in the middle. */
export class Conductor {
  id: MovementId;
  want: MovementId;
  /** Sixteenths since the movement began, and since everything began. */
  at = 0;
  all = 0;
  constructor(first: MovementId = 'noite') { this.id = this.want = first; }
  /** Goes on for some seconds. True when a new sixteenth begins. */
  go(seconds: number): boolean {
    const before = Math.floor(this.at);
    const step = (seconds * ALL[this.id].bpm) / 15;
    this.at += step;
    this.all += step;
    if (Math.floor(this.at) === before) return false;
    if (this.want !== this.id && Math.floor(this.at / 8) !== Math.floor(before / 8)) { this.id = this.want; this.at %= 1; }
    return true;
  }
}

export interface Mix {
  /** Music box, violão, piano, electric piano, strings, a soft bed. */
  bells: number; nylon: number; piano: number; keys: number; strings: number; pad: number;
  /** The electric guitar that sings, and the one that keeps the rhythm. */
  lead: number; rhythm: number;
  bass: number; drums: number; synth: number;
  /** The second voice of the tune: his brother. */
  duo: number;
  /** Coarse samples, from 0 (none) to 1 (very few). */
  crush: number;
  /** How open the sound is. */
  open: number;
  /** Something is wrong: the music loses pieces. */
  fault: number;
  /** How many people shout. */
  crowd: number;
}
export const SILENCE: Readonly<Mix> = { bells: 0, nylon: 0, piano: 0, keys: 0, strings: 0, pad: 0, lead: 0, rhythm: 0, bass: 0, drums: 0, synth: 0, duo: 0, crush: 0, open: 1, fault: 0, crowd: 0 };
const mix = (it: Partial<Mix>): Mix => ({ ...SILENCE, ...it });

type Marks = readonly (readonly [x: number, mix: Mix])[];
function between(marks: Marks, x: number): Mix {
  const i = marks.findIndex(([at]) => at > x);
  if (i < 0) return marks.at(-1)![1];
  if (i === 0) return marks[0][1];
  const [[a, from], [b, to]] = [marks[i - 1], marks[i]];
  const t = (x - a) / (b - a);
  return Object.fromEntries((Object.keys(from) as (keyof Mix)[]).map((k) => [k, from[k] + (to[k] - from[k]) * t])) as unknown as Mix;
}
/** The years of television, in the metres of the whole studio. Each part takes its own stretch. */
const STUDIO: Marks = [
  [0, mix({ nylon: 0.6, rhythm: 0.4, bass: 0.9, drums: 0.6, lead: 0.5, duo: 0.6 })], [6, mix({ nylon: 0.3, rhythm: 0.7, bass: 1, drums: 0.85, lead: 0.8, duo: 0.8 })], [14, mix({ nylon: 0.4, rhythm: 0.6, bass: 1, drums: 0.8, lead: 0.8, duo: 0.8 })],
  // The recording: first the strings, and then the whole band.
  [18, mix({ nylon: 0.9, bass: 0.4, drums: 0.1, lead: 0.3, duo: 0.7, open: 0.75 })], [22.5, mix({ nylon: 0.7, bass: 0.9, drums: 0.4, rhythm: 0.3, lead: 0.6, duo: 0.8, open: 0.9 })], [25, mix({ nylon: 0.4, rhythm: 0.8, bass: 1, drums: 0.9, lead: 1, duo: 0.9 })],
  [33.4, mix({ bass: 1, drums: 1, lead: 1, rhythm: 0.9, duo: 0.9 })], [34.9, mix({ nylon: 0.7, pad: 0.5, lead: 0.5, duo: 0.7, open: 0.8 })], [38, mix({ nylon: 0.7, pad: 0.4, bass: 0.5, lead: 0.6, duo: 0.7, open: 0.9 })], [41, mix({ bass: 1, drums: 1, lead: 0.95, rhythm: 0.9, duo: 0.9 })],
  [46, mix({ nylon: 0.3, rhythm: 0.9, bass: 1, drums: 1, lead: 1, duo: 0.9 })], [61, mix({ nylon: 0.6, rhythm: 0.6, bass: 1, drums: 0.75, lead: 0.85, duo: 0.9 })], [68, mix({ nylon: 0.6, rhythm: 0.5, bass: 1, drums: 0.7, lead: 0.8, duo: 0.9 })],
  [74, mix({ nylon: 0.7, rhythm: 0.3, keys: 0.5, bass: 1, drums: 0.5, lead: 0.7, duo: 0.8, open: 0.9 })], [80, mix({ nylon: 0.6, rhythm: 0.5, bass: 1, drums: 0.65, lead: 0.8, duo: 0.8 })], [85, mix({ bass: 1, drums: 1, lead: 1, rhythm: 1, duo: 1 })],
  [110, mix({ bass: 1, drums: 0.9, lead: 0.9, rhythm: 0.8, nylon: 0.4, duo: 0.9 })], [117, mix({ nylon: 1, bass: 0.7, drums: 0.35, lead: 0.5, duo: 0.9, open: 0.85 })],
  // The film: an organ under the two instruments of wood.
  [128, mix({ nylon: 1, bass: 0.8, drums: 0.35, pad: 0.4, lead: 0.4, duo: 0.8, open: 0.85 })], [133, mix({ nylon: 1, bass: 1, drums: 0.55, pad: 0.8, lead: 0.55, duo: 0.9 })], [138, mix({ nylon: 1, bass: 0.9, drums: 0.45, pad: 0.6, lead: 0.5, duo: 0.9 })], [144.5, mix({ nylon: 1, bass: 0.6, drums: 0.1, lead: 0.35, duo: 0.8, open: 0.7 })],
];
function cut(id: (typeof PARTS)[number]['id']): Marks {
  const { from, to } = PARTS.find((p) => p.id === id)!;
  return [[0, between(STUDIO, from)], ...STUDIO.filter(([x]) => x > from && x < to).map(([x, m]) => [x - from, m] as const), [to - from, between(STUDIO, to)]];
}
/** What is heard at each place. Between two marks the sound goes smoothly from one to the other. */
export const MARKS: Record<SetId, Marks> = {
  titulo: [[0, mix({ pad: 0.7, bells: 0.55, open: 0.75 })], [9, mix({ pad: 0.8, bells: 0.8, synth: 0.45, bass: 0.6, strings: 0.2, drums: 0.3, open: 0.9 })], [17, mix({ pad: 0.6, bells: 0.8, synth: 0.2, strings: 0.2 })]],
  // At first he is alone. The second voice comes when his brother does.
  infancia: [[0, mix({ bells: 0.9, pad: 0.25 })], [9, mix({ bells: 0.9, nylon: 0.45, pad: 0.25 })], [23, mix({ bells: 0.9, nylon: 0.6, pad: 0.3 })], [27, mix({ bells: 0.85, nylon: 0.75, bass: 0.5, duo: 0.8, drums: 0.3, pad: 0.25 })], [41, mix({ bells: 0.6, nylon: 0.9, bass: 0.4, duo: 0.9, drums: 0.2, strings: 0.15 })]],
  natal: [[0, mix({ nylon: 0.9, bells: 0.35, bass: 0.35, duo: 0.7, strings: 0.15 })], [39, mix({ nylon: 1, bells: 0.4, bass: 0.5, duo: 0.85, strings: 0.3 })]],
  // The bass and the electric guitar come in when each one gets his own.
  troca: [[0, mix({ nylon: 1, duo: 0.8, strings: 0.2 })], [4, mix({ nylon: 0.9, bass: 0.5, duo: 0.8, drums: 0.3 })], [8.6, mix({ nylon: 0.9, bass: 0.7, duo: 0.8, drums: 0.45 })], [10, mix({ nylon: 0.7, bass: 1, lead: 0.4, rhythm: 0.4, drums: 0.7, duo: 0.9 })], [12.6, mix({ nylon: 1, bass: 0.7, drums: 0.4, duo: 0.9, strings: 0.2 })]],
  teatro: [[0, mix({ nylon: 1, duo: 0.9, strings: 0.25 })], [6, mix({ nylon: 1, bass: 0.6, duo: 0.9, strings: 0.45, piano: 0.3 })], [16, mix({ nylon: 1, bass: 0.8, drums: 0.55, duo: 0.9, strings: 0.5, piano: 0.3 })]],
  tv: cut('tv'), programas: cut('programas'), telas: cut('telas'),
  conversor: [
    [0, mix({ piano: 0.8, nylon: 0.5, pad: 0.4, strings: 0.3, duo: 0.7, open: 0.8 })], [14.6, mix({ piano: 0.9, nylon: 0.4, strings: 0.5, pad: 0.4, bass: 0.5, duo: 0.9 })],
    // The two of them say goodbye, and from here on there is only one voice.
    [18.5, mix({ piano: 0.9, strings: 0.6, pad: 0.4, bass: 0.5, duo: 0.9 })], [21.5, mix({ piano: 1, strings: 0.5, pad: 0.4, bass: 0.4 })], [29, mix({ piano: 0.9, strings: 0.6, pad: 0.5, bass: 0.6 })],
    // The measure begins, and for a moment the sound is a drawing of itself.
    [34, mix({ piano: 0.5, keys: 0.4, pad: 0.6, bass: 0.7, synth: 0.3, crush: 0.25 })], [41, mix({ keys: 0.6, bass: 0.8, drums: 0.5, synth: 0.7, pad: 0.4, crush: 0.6 })], [45, mix({ keys: 0.7, bass: 0.9, drums: 0.7, synth: 0.8, pad: 0.4, crush: 0.25 })],
    [51, mix({ keys: 0.8, bass: 1, drums: 0.8, synth: 0.7, pad: 0.5 })], [61, mix({ keys: 0.9, bass: 1, drums: 0.8, synth: 0.6, pad: 0.5 })],
  ],
  cidade: [[0, mix({ keys: 0.9, bass: 0.9, drums: 0.7, synth: 0.4, pad: 0.5 })], [30, mix({ keys: 1, bass: 1, drums: 0.8, synth: 0.6, pad: 0.5, strings: 0.2 })], [60, mix({ keys: 1, bass: 1, drums: 0.9, synth: 0.65, pad: 0.5, strings: 0.4 })]],
  paineis: [[0, mix({ keys: 0.9, bass: 0.9, drums: 0.7, synth: 0.6, pad: 0.35 })], [52, mix({ keys: 0.9, bass: 1, drums: 0.8, synth: 0.7, pad: 0.4, strings: 0.2 })]],
  pix: [[0, mix({ keys: 0.9, bass: 1, drums: 0.8, synth: 0.6, pad: 0.4 })], [36, mix({ keys: 0.9, bass: 1, drums: 0.9, synth: 0.8, pad: 0.5, strings: 0.3 })], [56, mix({ keys: 1, bass: 1, drums: 0.9, synth: 0.6, pad: 0.6, strings: 0.6 })]],
  formacao: [[0, mix({ strings: 0.6, piano: 0.7, bass: 0.5, pad: 0.4 })], [9, mix({ strings: 0.9, piano: 0.8, bass: 0.7, pad: 0.4, drums: 0.4 })], [20, mix({ strings: 0.9, piano: 0.7, bass: 0.7, pad: 0.4, drums: 0.5, nylon: 0.3 })], [35, mix({ strings: 0.7, piano: 0.8, bass: 0.6, pad: 0.4, drums: 0.3 })]],
  loja: [[0, mix({ keys: 0.7, nylon: 0.7, bass: 0.7, drums: 0.4, pad: 0.2, open: 0.8 })], [6, mix({ keys: 0.9, nylon: 0.9, bass: 0.9, drums: 0.7, pad: 0.2, open: 0.88 })], [60, mix({ keys: 0.9, nylon: 0.9, bass: 0.9, drums: 0.7, pad: 0.25, strings: 0.25, open: 0.92 })], [88, mix({ keys: 0.7, nylon: 0.9, bass: 0.6, drums: 0.4, pad: 0.3, strings: 0.3, open: 0.9 })]],
  piano: [[0, mix({ piano: 0.6, pad: 0.4, open: 0.85 })], [8, mix({ piano: 0.85, pad: 0.4 })], [15, mix({ piano: 1, pad: 0.45, strings: 0.2 })], [25, mix({ piano: 1, pad: 0.4, strings: 0.45, bass: 0.4 })]],
  show: [
    // Behind the curtain the band and the people sound far away. The door of the stage opens everything.
    [0, mix({ nylon: 0.6, piano: 0.8, strings: 0.4, bass: 0.6, open: 0.7 })], [3, mix({ nylon: 0.5, bass: 0.9, drums: 0.7, lead: 0.6, rhythm: 0.4, strings: 0.4, crowd: 0.4, open: 0.42 })], [10, mix({ nylon: 0.4, bass: 1, drums: 0.9, lead: 0.8, rhythm: 0.7, strings: 0.5, duo: 0.5, crowd: 0.55, open: 0.45 })],
    [14.5, mix({ nylon: 0.5, bass: 1, lead: 1, rhythm: 0.9, drums: 1, piano: 0.6, strings: 0.7, synth: 0.3, duo: 0.9, crowd: 0.8 })], [19, mix({ nylon: 0.6, bass: 1, lead: 1, rhythm: 0.9, drums: 1, piano: 0.7, strings: 0.7, synth: 0.35, duo: 1, crowd: 0.35 })],
    [28, mix({ nylon: 0.6, bass: 1, lead: 1, rhythm: 0.9, drums: 1, piano: 0.7, strings: 0.8, synth: 0.35, duo: 1, crowd: 0.3 })], [33, mix({ nylon: 0.6, bass: 1, lead: 1, rhythm: 1, drums: 1, piano: 0.8, strings: 0.9, synth: 0.4, duo: 1, crowd: 0.75 })],
  ],
};

export const mixAt = (set: SetId, x: number): Mix => between(MARKS[set], x);

/** Each panel of skills pulls the sound its own way. */
const PANELS: Record<SkillGroup, Partial<Mix>> = {
  linguagens: { keys: 1, synth: 0.25 }, frameworks: { bass: 1, drums: 1, rhythm: 0.35 }, aws: { pad: 1, strings: 0.5, drums: 0.35 },
  outras: { synth: 1, drums: 0.6 }, observabilidade: { bells: 0.6, synth: 0.5, pad: 0.6 }, ia: { synth: 0.9, crush: 0.2, bells: 0.4, bass: 1 },
};
/** What the visitor does changes the music of the place: the lit panel, and the Incident, which takes pieces out of the band. */
export function touched(mix: Mix, set: SetId, x: number, state: Readonly<Record<string, number>> = {}, panel?: SkillGroup): Mix {
  if (set === 'paineis' && panel) return { ...mix, ...PANELS[panel] };
  if (set !== 'pix' || (state['fixed'] ?? 0) > 0.5) return mix;
  const near = Math.max(0, Math.min(1, x - PHONE.breaks, 51.6 - x));
  return { ...mix, fault: near * 0.6, open: mix.open - near * 0.22, strings: mix.strings * (1 - near) };
}

/** What the scenery feels of the music at a moment. It needs no sound, so that the silent game also has a beat. */
export function pulseAt(id: MovementId, tick: number): { kick: number; snare: number; tune: number } {
  const { bpm, kick, snare, tune, bars } = ALL[id];
  const fall = (pattern: readonly number[], speed: number) => {
    let best = 0;
    for (let back = 0; back < 8; back++) {
      const at = Math.floor(tick) - back;
      const hit = pattern[((at % 16) + 16) % 16];
      if (hit) best = Math.max(best, hit * Math.exp(((at - tick) * 15 * speed) / bpm));
    }
    return best;
  };
  const loop = bars * TICKS_PER_BAR;
  const place = ((tick % loop) + loop) % loop;
  let sung = 0;
  for (const [at, , length] of tune) if (place >= at && place < at + length) sung = Math.exp((-(place - at) / length) * 1.6);
  return { kick: fall(kick, 9), snare: fall(snare, 11), tune: sung };
}
