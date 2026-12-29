import type { SkillGroup } from './content.ts';
import { PARTS, PHONE, type SetId } from './journey.ts';

/** One song for the whole life. It is original, in D, and each phase puts one more layer on it. */
export const BPM = 96;
export const TICKS_PER_BAR = 16;
export const BARS = 16;
export const LOOP = BARS * TICKS_PER_BAR;
/** Seconds of a sixteenth note. */
export const TICK = 60 / BPM / 4;

export interface Chord { bass: number; notes: readonly number[] }
const CHORDS: Record<string, Chord> = {
  D: { bass: 38, notes: [50, 57, 62, 66, 69] },
  'A/C#': { bass: 37, notes: [49, 57, 64, 69, 73] },
  Bm7: { bass: 35, notes: [47, 57, 62, 66, 71] },
  G: { bass: 31, notes: [43, 55, 59, 62, 67] },
  'F#m': { bass: 30, notes: [42, 57, 61, 66, 69] },
  A: { bass: 33, notes: [45, 57, 61, 64, 69] },
  Gmaj7: { bass: 31, notes: [43, 55, 59, 66, 71] },
  Asus: { bass: 33, notes: [45, 57, 62, 64, 69] },
};
/** One chord for each bar. */
export const PROGRESSION: readonly (keyof typeof CHORDS)[] = ['D', 'D', 'A/C#', 'A/C#', 'Bm7', 'Bm7', 'G', 'G', 'D', 'D', 'F#m', 'F#m', 'Gmaj7', 'G', 'Asus', 'A'];
export const chordAt = (tick: number): Chord => CHORDS[PROGRESSION[Math.floor((((tick % LOOP) + LOOP) % LOOP) / TICKS_PER_BAR)]];

/** The tune: when, which note, and for how long. */
export const TUNE: readonly (readonly [tick: number, note: number, length: number])[] = [
  [0, 66, 6], [6, 69, 4], [10, 74, 10], [22, 73, 2], [24, 71, 4], [28, 69, 4],
  [32, 64, 6], [38, 69, 4], [42, 73, 10], [54, 71, 2], [56, 69, 8],
  [64, 62, 4], [68, 66, 4], [72, 71, 6], [78, 69, 2], [80, 66, 8], [88, 64, 4], [92, 62, 4],
  [96, 59, 6], [102, 62, 4], [106, 67, 10], [118, 66, 2], [120, 64, 8],
  [128, 66, 6], [134, 69, 4], [138, 78, 10], [150, 76, 2], [152, 74, 4], [156, 73, 4],
  [160, 73, 6], [166, 69, 4], [170, 66, 10], [182, 69, 2], [184, 73, 8],
  [192, 71, 4], [196, 74, 4], [200, 78, 8], [208, 76, 4], [212, 74, 4], [216, 71, 8],
  [224, 69, 6], [230, 74, 6], [236, 76, 8], [246, 74, 2], [248, 73, 8],
];
/** The fingers of the right hand: which string of the chord falls on each sixteenth. */
export const PICKING: readonly number[] = [0, -1, 2, -1, 3, -1, 2, 1, 4, -1, 2, -1, 3, -1, 1, -1];
export const KICK: readonly number[] = [1, 0, 0, 0, 0, 0, 0.7, 0, 1, 0, 0.6, 0, 0, 0, 0, 0];
export const SNARE: readonly number[] = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0.35];
export const HAT: readonly number[] = [0.8, 0.2, 0.5, 0.2, 0.8, 0.2, 0.5, 0.3, 0.8, 0.2, 0.5, 0.2, 0.8, 0.2, 0.6, 0.5];
export const BASS: readonly (readonly [tick: number, step: 'low' | 'high' | 'fifth'])[] = [[0, 'low'], [6, 'low'], [8, 'fifth'], [11, 'high'], [14, 'fifth']];
/** The sequencer goes up and down the chord without ever breathing. */
export const ARP: readonly number[] = [1, 3, 2, 4, 1, 3, 4, 2, 1, 4, 3, 2, 4, 3, 1, 2];

export interface Mix {
  /** Acoustic guitar, bass, electric guitar, drums, sequencer, pad, piano. */
  nylon: number; bass: number; lead: number; drums: number; synth: number; pad: number; piano: number;
  /** Coarse samples, from 0 (none) to 1 (very few). */
  crush: number;
  /** How open the sound is. */
  open: number;
  /** Something is wrong: the tune loses pieces. */
  fault: number;
  /** How many people shout. */
  crowd: number;
}
const NONE: Mix = { nylon: 0, bass: 0, lead: 0, drums: 0, synth: 0, pad: 0, piano: 0, crush: 0, open: 1, fault: 0, crowd: 0 };
const mix = (it: Partial<Mix>): Mix => ({ ...NONE, ...it });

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
  [0, mix({ nylon: 0.7, bass: 0.9, drums: 0.7 })], [6, mix({ nylon: 0.6, bass: 1, drums: 0.9, lead: 0.6 })], [14, mix({ nylon: 0.6, bass: 1, drums: 0.8, lead: 0.6 })],
  // The recording: first the strings, and then the whole band.
  [18, mix({ nylon: 0.9, bass: 0.5, drums: 0.15, open: 0.6 })], [22.5, mix({ nylon: 0.8, bass: 0.9, drums: 0.4, lead: 0.4, open: 0.85 })], [25, mix({ nylon: 0.6, bass: 1, drums: 0.9, lead: 0.9 })],
  [33.4, mix({ bass: 1, drums: 1, lead: 1, nylon: 0.5 })], [34.9, mix({ nylon: 0.7, pad: 0.5, open: 0.6 })], [38, mix({ nylon: 0.7, pad: 0.4, open: 0.8 })], [41, mix({ bass: 1, drums: 1, lead: 0.9, nylon: 0.5 })],
  [46, mix({ nylon: 0.6, bass: 1, drums: 1, lead: 1 })], [61, mix({ nylon: 0.8, bass: 1, drums: 0.75, lead: 0.7 })], [68, mix({ nylon: 0.8, bass: 1, drums: 0.7, lead: 0.5 })],
  [74, mix({ nylon: 0.8, bass: 1, drums: 0.45, lead: 0.3, open: 0.75 })], [80, mix({ nylon: 0.7, bass: 1, drums: 0.6, lead: 0.4 })], [85, mix({ bass: 1, drums: 1, lead: 1, nylon: 0.4 })],
  [110, mix({ bass: 1, drums: 0.9, lead: 0.8, nylon: 0.6 })], [117, mix({ nylon: 1, bass: 0.7, drums: 0.35, lead: 0.15, open: 0.7 })],
  // The film: an organ under the two instruments of wood.
  [128, mix({ nylon: 1, bass: 0.8, drums: 0.4, pad: 0.4, open: 0.75 })], [133, mix({ nylon: 1, bass: 1, drums: 0.65, pad: 0.75, piano: 0.3 })], [138, mix({ nylon: 1, bass: 0.9, drums: 0.5, pad: 0.6 })], [144.5, mix({ nylon: 1, bass: 0.6, drums: 0.15, open: 0.55 })],
];
function cut(id: (typeof PARTS)[number]['id']): Marks {
  const { from, to } = PARTS.find((p) => p.id === id)!;
  return [[0, between(STUDIO, from)], ...STUDIO.filter(([x]) => x > from && x < to).map(([x, m]) => [x - from, m] as const), [to - from, between(STUDIO, to)]];
}
/** What is heard at each place. Between two marks the sound goes smoothly from one to the other. */
export const MARKS: Record<SetId, Marks> = {
  // The city: a machine that works at night. In the room of the child only the strings are left, and with two of them the bass comes.
  titulo: [[0, mix({ pad: 0.5, synth: 0.25, open: 0.5 })], [9, mix({ pad: 0.7, synth: 0.6, bass: 0.5, open: 0.8 })], [17, mix({ pad: 0.5, synth: 0.2, nylon: 0.4, open: 0.8 })]],
  infancia: [[0, mix({ nylon: 0.7, open: 0.8 })], [24, mix({ nylon: 0.8, open: 0.9 })], [29.5, mix({ nylon: 1, bass: 0.55 })], [41, mix({ nylon: 0.95, bass: 0.2 })]],
  natal: [[0, mix({ nylon: 0.9 })], [39, mix({ nylon: 1, pad: 0.15 })]],
  // The bass and the electric guitar come in when each one gets his own.
  troca: [[0, mix({ nylon: 1, pad: 0.2 })], [4, mix({ nylon: 0.9, bass: 0.45, pad: 0.25 })], [8.6, mix({ nylon: 1, bass: 0.5, pad: 0.2 })], [10, mix({ nylon: 0.7, bass: 1, lead: 0.7, drums: 0.3 })], [12.6, mix({ nylon: 1, bass: 0.6, pad: 0.3 })]],
  teatro: [[0, mix({ nylon: 1, pad: 0.25 })], [6, mix({ nylon: 1, bass: 0.6, pad: 0.4 })], [16, mix({ nylon: 0.9, bass: 0.8, drums: 0.4 })]],
  tv: cut('tv'), programas: cut('programas'), telas: cut('telas'),
  conversor: [
    [0, mix({ nylon: 1, bass: 0.6, open: 0.5 })], [6, mix({ nylon: 1, bass: 0.9, lead: 0.7, pad: 0.35, open: 0.85 })],
    // The two of them say goodbye: only the violão and the piano are left.
    [14.6, mix({ nylon: 1, bass: 0.7, lead: 0.5, pad: 0.5, open: 0.8 })], [16.4, mix({ nylon: 0.9, piano: 0.8, pad: 0.7, open: 0.7 })], [21, mix({ nylon: 0.9, piano: 0.8, pad: 0.7, lead: 0.5, open: 0.8 })],
    [26, mix({ nylon: 1, bass: 1, lead: 0.9, drums: 0.6, pad: 0.4 })],
    // The measure begins: fewer and fewer samples of the same song.
    [28.5, mix({ nylon: 0.9, bass: 0.9, lead: 0.7, drums: 0.4, pad: 0.3, crush: 0.3 })], [35, mix({ nylon: 0.7, bass: 0.8, lead: 0.3, drums: 0.4, synth: 0.25, crush: 0.66 })],
    [41, mix({ nylon: 0.3, bass: 0.8, drums: 0.6, synth: 0.7, crush: 0.95 })], [45, mix({ bass: 0.9, drums: 0.8, synth: 1, pad: 0.3, crush: 0.45, open: 0.8 })],
    [51, mix({ bass: 1, drums: 1, synth: 1, pad: 0.6 })], [61, mix({ bass: 1, drums: 1, synth: 0.9, pad: 0.7 })],
  ],
  cidade: [[0, mix({ bass: 0.9, drums: 0.8, synth: 0.8, pad: 0.7 })], [30, mix({ bass: 1, drums: 0.9, synth: 0.9, pad: 0.7, nylon: 0.2 })], [60, mix({ bass: 1, drums: 1, synth: 1, pad: 0.8, nylon: 0.35 })]],
  paineis: [[0, mix({ bass: 0.8, drums: 0.5, synth: 0.6, lead: 0.4 })], [52, mix({ bass: 0.9, drums: 0.7, synth: 0.5, lead: 0.8 })]],
  pix: [[0, mix({ bass: 1, drums: 1, synth: 1, lead: 0.5, pad: 0.4 })], [36, mix({ bass: 1, drums: 1, synth: 1, lead: 0.7, pad: 0.5 })], [56, mix({ bass: 1, drums: 0.9, synth: 0.7, lead: 0.6, pad: 0.6 })]],
  formacao: [[0, mix({ bass: 0.8, drums: 0.5, synth: 0.4, pad: 0.7, piano: 0.4, open: 0.85 })], [20, mix({ bass: 0.7, drums: 0.35, pad: 0.8, piano: 0.7, nylon: 0.3 })], [35, mix({ bass: 0.7, drums: 0.4, pad: 0.6, piano: 0.4, nylon: 0.6, open: 0.75 })]],
  loja: [[0, mix({ bass: 0.7, drums: 0.4, nylon: 0.7, synth: 0.3, open: 0.6 })], [52, mix({ nylon: 0.7, bass: 0.4, pad: 0.4, piano: 0.3, open: 0.7 })]],
  piano: [[0, mix({ piano: 0.5, pad: 0.4, open: 0.6 })], [6, mix({ piano: 0.7, pad: 0.4, open: 0.9 })], [12, mix({ piano: 1, pad: 0.4 })], [25, mix({ piano: 1, pad: 0.6, nylon: 0.3 })]],
  show: [
    // Behind the curtain the song and the people sound far away. The door of the stage opens everything.
    [0, mix({ nylon: 0.9, piano: 0.8, pad: 0.6, bass: 0.6 })], [3, mix({ nylon: 0.6, bass: 0.9, drums: 0.7, lead: 0.5, pad: 0.6, crowd: 0.5, open: 0.34 })], [10, mix({ nylon: 0.5, bass: 1, drums: 0.9, lead: 0.7, pad: 0.7, crowd: 0.7, open: 0.38 })],
    [14.5, mix({ nylon: 0.9, bass: 1, lead: 1, drums: 1, synth: 0.8, pad: 0.6, piano: 0.8, crowd: 1 })], [19, mix({ nylon: 1, bass: 1, lead: 1, drums: 1, synth: 0.8, pad: 0.6, piano: 0.9, crowd: 0.5 })],
    [28, mix({ nylon: 1, bass: 1, lead: 1, drums: 1, synth: 0.8, pad: 0.7, piano: 0.9, crowd: 0.45 })], [33, mix({ nylon: 1, bass: 1, lead: 1, drums: 1, synth: 0.8, pad: 0.7, piano: 0.9, crowd: 0.95 })],
  ],
};

export const mixAt = (set: SetId, x: number): Mix => between(MARKS[set], x);

/** Each panel of skills pulls the sound its own way. */
const PANELS: Record<SkillGroup, Partial<Mix>> = {
  linguagens: { lead: 1, synth: 0.2 }, frameworks: { bass: 1, drums: 1, lead: 0.2 }, aws: { pad: 1, open: 0.75, drums: 0.3 },
  outras: { synth: 1, open: 1, drums: 0.5 }, observabilidade: { lead: 0.8, synth: 0.5, open: 0.8 }, ia: { synth: 0.9, crush: 0.42, bass: 1 },
};
/** What the visitor does changes the music of the place: the lit panel, and the Incident, which puts the band out of tune. */
export function touched(mix: Mix, set: SetId, x: number, state: Readonly<Record<string, number>> = {}, panel?: SkillGroup): Mix {
  if (set === 'paineis' && panel) return { ...mix, ...PANELS[panel] };
  if (set !== 'pix' || (state['fixed'] ?? 0) > 0.5) return mix;
  const near = Math.max(0, Math.min(1, x - PHONE.breaks, 51.6 - x));
  return { ...mix, fault: near * 0.6, open: mix.open - near * 0.35 };
}

/** What the scenery feels of the music at a moment. It needs no sound, so that the silent game also has a beat. */
export function pulseAt(time: number): { tick: number; kick: number; snare: number; tune: number } {
  const tick = time / TICK;
  const fall = (pattern: readonly number[], speed: number) => {
    let best = 0;
    for (let back = 0; back < 8; back++) {
      const at = Math.floor(tick) - back;
      const hit = pattern[((at % 16) + 16) % 16];
      if (hit) best = Math.max(best, hit * Math.exp(-(tick - at) * TICK * speed));
    }
    return best;
  };
  const place = ((tick % LOOP) + LOOP) % LOOP;
  let tune = 0;
  for (const [at, , length] of TUNE) if (place >= at && place < at + length) tune = Math.exp((-(place - at) / length) * 1.6);
  return { tick, kick: fall(KICK, 9), snare: fall(SNARE, 11), tune };
}
/** Notes for the steps of the visitor: always inside the chord of the moment. */
export function stepNote(tick: number, step: number): number {
  const { notes } = chordAt(tick);
  return notes[[2, 4, 3, 1][((step % 4) + 4) % 4]] + 12;
}
