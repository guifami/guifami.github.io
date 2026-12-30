import { type Leg, type Track, makeTrack, slice } from './track.ts';

export type SetId = 'titulo' | 'infancia' | 'natal' | 'troca' | 'teatro' | 'tv' | 'programas' | 'telas' | 'conversor' | 'cidade' | 'paineis' | 'pix' | 'formacao' | 'loja' | 'piano' | 'show';
export type PhaseId = 'titulo' | 'violao' | 'noar' | 'conversor' | 'cidade' | 'habilidades' | 'pix' | 'formacao' | 'loja' | 'piano' | 'show';

/** The landscape of sound inside the cable: waves, then steps, then blocks. */
export const WAVES = { calm: 5, measure: 16, wave: 19, step: 33, block: 44, end: 52 } as const;

/** Height of the sound at a place, before anyone measures it. */
export function wave(x: number): number {
  const grow = Math.min(1, Math.max(0, (x - 1) / 5));
  return grow * (0.95 * Math.sin((x - 1) * 0.83) + 0.34 * Math.sin((x - 1) * 1.9 + 0.7) + 0.02 * (x - 1)) + Math.max(0, x - WAVES.wave) * 0.045;
}
/** The socket at the end of the studio, as big as a door: the two of them jump in, and come out at `end` metres of the cable. */
export const INPUT = { y: 1.72, r: 2.25, end: 6.6 } as const;
/** How coarse the measure is: nothing at first, and half a metre at the end. */
export function grain(x: number): number {
  if (x < WAVES.measure) return 0;
  return x < 22.4 ? 0.2 : x < 26.4 ? 0.4 : 0.8;
}
/** How much of the measure is already seen: the wave turns into steps little by little. */
export function measured(x: number): number {
  const t = Math.min(1, Math.max(0, (x - 16.6) / 6));
  return t * t * (3 - 2 * t);
}
/** The same wave, measured: at first each piece still follows the wave, and at the end it keeps the height of its first sample. */
export function stepped(x: number): number {
  const g = grain(x);
  if (!g) return wave(x);
  const from = Math.floor(x / g + 1e-6) * g;
  const v = wave(from + g / 2);
  const rise = g * 0.5;
  const k = measured(from + g / 2);
  return wave(x) * (1 - k) + Math.round(v / rise) * rise * k;
}
const drop = (x: number): number => (x < 41 ? stepped(x) : stepped(41) + ((x - 41) / (WAVES.end - 41)) * (0 - stepped(41)));

const steps = (x: number): number => { const k = 0.35; return (stepped(x - k) + stepped(x) * 2 + stepped(x + k)) / 4; };
/** The way inside the cable, as it lies there. */
export const ROAD = makeTrack(0, [
  { to: 2.6, move: 'run', shape: (x) => wave(x) }, { to: WAVES.wave, move: 'slide', shape: wave },
  { to: 41, move: 'climb', shape: steps }, { to: WAVES.end, move: 'run', shape: drop },
]);
/** At this place Gui says goodbye to his brother. The page goes on for `long` metres while the two of them stand there. */
export const BYE = { x: 15.2, long: 8 } as const;
/** From the metres of the page to the ones of the cable. */
export const inCable = (x: number): number => (x <= BYE.x ? x : Math.max(BYE.x, x - BYE.long));
const conversor = makeTrack(0, [
  { to: 2.6, move: 'run', shape: wave }, { to: BYE.x, move: 'slide', shape: wave }, { to: BYE.x + BYE.long, move: 'play', shape: () => wave(BYE.x) },
  { to: WAVES.wave + BYE.long, move: 'slide', shape: (x) => wave(x - BYE.long) },
  { to: 41 + BYE.long, move: 'climb', shape: (x) => steps(x - BYE.long) }, { to: WAVES.end + BYE.long, move: 'run', shape: (x) => drop(x - BYE.long) },
]);

/** The screens of those years, from left to right. Each one is a small world: the record is made, then comes out, and then the clip. */
export const SCREENS = {
  raul: [4, 13], estudio: [17, 27.5], clique: [30, 41], clipe: [44, 53], todo: [58.6, 68.1], jo: [71.1, 79.6], ratinho: [83.1, 91.6], teleton: [98, 107], novela: [117, 126], filme: [130, 140.5],
} as const satisfies Record<string, readonly [number, number]>;
export const SCREEN_FLOOR = 0.45;
/** The small sets over which they jump: where each pile is, and how high. */
export const PILES = [[54.55, 0.82], [56.65, 1.4], [92.95, 0.82], [94.95, 1.4], [96.9, 0.82], [108.15, 0.82], [110.15, 1.4], [112.15, 0.82], [114.15, 1.4]] as const;

const inside = (to: number): { to: number; y: number; move: 'run' }[] => [{ to, y: SCREEN_FLOOR, move: 'run' }];
/** Out of one screen, over the floor of the studio, and into the next one. */
const across = (out: number, next: number): Leg[] => [{ to: out + 1, y: 0, move: 'leap', arc: 0.3 }, { to: next - 0.8, move: 'run' }, { to: next + 0.6, y: SCREEN_FLOOR, move: 'leap', arc: 0.35 }];
/** From one pile to the other. The first one is a longer jump. */
const over = (first: number, last: number): Leg[] => PILES.slice(first, last).flatMap(([x, y], i): Leg[] => [{ to: x - 0.35, y, move: 'leap', arc: i ? 0.35 : 0.42 }, { to: x + 0.35, y, move: 'run' }]);
/** The whole way through the studio of television. */
export const YEARS = makeTrack(0, [
  { to: 3.2, move: 'run' }, { to: 4.6, y: SCREEN_FLOOR, move: 'leap', arc: 0.35 }, ...inside(12.4), ...across(13, 17), ...inside(26.9), { to: 28.5, y: 0, move: 'leap', arc: 0.3 },
  // The jump of the cover of the record.
  { to: 33.4, move: 'run' }, { to: 35.2, move: 'leap', arc: 0.9 }, { to: 43.2, move: 'run' }, { to: 44.6, y: SCREEN_FLOOR, move: 'leap', arc: 0.35 }, ...inside(52.4),
  ...over(0, 2), { to: 59.2, y: SCREEN_FLOOR, move: 'leap', arc: 0.4 }, ...inside(67.5), ...across(68.1, 71.1), ...inside(78.9), ...across(79.6, 83.1), ...inside(90.9),
  ...over(2, 5), { to: 98.8, y: SCREEN_FLOOR, move: 'leap', arc: 0.35 }, ...inside(106.4), ...over(5, 9), { to: 117.4, y: SCREEN_FLOOR, move: 'leap', arc: 0.5 },
  { to: 125.4, y: SCREEN_FLOOR, move: 'walk' }, ...across(126, 130), ...inside(139.9), { to: 141.6, y: 0, move: 'leap', arc: 0.25 }, { to: 143.2, y: 0, move: 'run' }, { to: 144.5, y: 0, move: 'leap', arc: 0.5 },
]);

/** It is too long to be downloaded at once, so it comes in three parts: until the record, the programs, and the last screens. */
export const PARTS = [{ id: 'tv', from: 0, to: 42.5 }, { id: 'programas', from: 42.5, to: 92.2 }, { id: 'telas', from: 92.2, to: YEARS.length }] as const;

/** The input of an amplifier, on its panel, before the knobs: parts of its width and of its height. The one of the show is another model. */
export const SOCKET = { x: -0.395, y: 0.845 } as const;
export const BASS_SOCKET = { x: -0.175, y: 0.835 } as const;
type Point = readonly [number, number, number];
/** An amplifier with something plugged in: where it stands, how wide, high and deep it is, and where it looks to. */
export interface Amp { at: Point; size: Point; turn: number; socket?: { readonly x: number; readonly y: number } }
/** Where a plug of size `k` stops when it is all the way in, and to where it then points. */
export function pluggedIn({ at, size: [w, h, d], turn, socket = SOCKET }: Amp, k: number): { at: Point; turn: number; tail: Point } {
  const spot = (out: number): Point => {
    const [x, z] = [w * socket.x, d / 2 + 0.036 * w + out];
    return [at[0] + x * Math.cos(turn) + z * Math.sin(turn), at[1] + h * socket.y, at[2] - x * Math.sin(turn) + z * Math.cos(turn)];
  };
  return { at: spot(0.35 * k), turn: Math.PI / 2 + turn, tail: spot(1.08 * k) };
}
/**
 * The plug of the title, on the ground and in its socket at the foot of the sign. A phone sees the square from further away,
 * so there the plug waits in another place.
 */
export const PLUG = {
  k: 0.8, turn: 0.42, loose: [-6.3, 0.17, 1.55] as Point, looseTall: [-11.6, 0.17, 0.35] as Point,
  socket: [-0.36, 0.86, 3.12] as Point, in: { at: [-0.62, 0.86, 3.12] as Point, turn: 0 },
} as const;
/** From 0 on a wide screen to 1 on a phone. */
export const tallOf = (w: number, h: number): number => Math.max(0, Math.min(1, (1.25 - w / h) / 0.6));
export const looseAt = (tall: number): Point => PLUG.loose.map((v, i) => v + (PLUG.looseTall[i] - v) * tall) as unknown as Point;
/** The page only needs these metres to go along the whole avenue, that is longer. */
const titulo = makeTrack(0, [{ to: 20, move: 'walk' }]);

/**
 * Before the music there is only Gui, on the mat of his room: he stays at `seat` until the camera is in, and then he goes out to the
 * garden. At `x` he sits on one end of the seesaw, that needs two. The page goes on for `long` metres while his brother comes.
 */
export const HOME = { seat: 5, wall: 12.6, end: 31.5 } as const;
export const TWIN = { x: 25.7, long: 9.5, z: -0.8, middle: 24, half: 1.7 } as const;
/** From the metres of the page to the ones of the garden. */
export const inYard = (x: number): number => (x <= TWIN.x ? x : Math.max(TWIN.x, x - TWIN.long));
const infancia = makeTrack(0, [{ to: HOME.seat, move: 'play' }, { to: TWIN.x, move: 'walk' }, { to: TWIN.x + TWIN.long, move: 'play' }, { to: HOME.end + TWIN.long, move: 'walk' }]);

/**
 * Santa Claus, on his throne: the two of them stop at `stop`, and while the path goes on until `to` they ask for their
 * guitars. At `back` they are again where the path is. The rest of the room starts `HALL` metres after the door.
 */
export const HALL = 9;
export const NOEL = { at: 7.5, z: -2.15, stop: 5.3, to: 9.3, back: 11.2, dream: 6.1, laugh: 7.3, send: 8.1 } as const;
/** The couch where the two presents wait, in the room after the hall. */
export const SOFA = { x: 8.4, z: -4.2 } as const;
/** The strings of the giant guitar: where its body is, and how high the feet are at both ends. */
export const STRINGS = { body: HALL + 18.6, from: HALL + 13.35, to: HALL + 19.4, high: 1.19, low: 1.09, z: 0.6 } as const;
const natal = makeTrack(0, [
  { to: NOEL.stop, move: 'walk' }, { to: NOEL.to, move: 'play' },
  { to: HALL + 10.2, move: 'walk' }, { to: HALL + 11.1, y: 0.62, move: 'leap', arc: 0.3 }, { to: HALL + 11.7, y: 0.62, move: 'walk' }, { to: HALL + 12.3, y: 1.05, move: 'leap', arc: 0.25 }, { to: HALL + 12.75, y: 1.05, move: 'walk' },
  { to: STRINGS.from, y: STRINGS.high, move: 'leap', arc: 0.2 }, { to: STRINGS.to, y: STRINGS.low, move: 'walk' }, { to: HALL + 20.7, y: 0.72, move: 'leap', arc: 0.3 }, { to: HALL + 21.2, y: 0.72, move: 'walk' }, { to: HALL + 22, y: 0, move: 'leap', arc: 0.25 }, { to: HALL + 30, move: 'walk' },
]);
/**
 * After the lessons: the picture where the grandfather is young and plays with his band, and the two stands where the
 * violões are left. `gui` and `rafa` are the places where each one stops, right in front of his stand.
 */
export const SWAP = { picture: 4.0, gui: 9.4, rafa: 7.75, from: 8.6, half: 9.25, to: 9.9 } as const;
const troca = makeTrack(0, [{ to: 12.6, move: 'walk' }]);
/**
 * The lift of the stage. The two of them stop on it at `x`, and while the path goes on from `from` to `to` they go straight up,
 * `high` metres. The studio of television is built on top of it.
 */
export const LIFT = { x: 13.6, from: 13.6, to: 24.6, high: 20 } as const;
/** Its plate, and the hole that it needs in every floor: from left to right, and from the back to the front. */
export const PLATE = { x: [LIFT.x - 1.88, LIFT.x + 1.02], z: [-1.42, 0.92], middle: [LIFT.x - 0.43, -0.25] } as const;
/** It starts and stops without a bump, and in between it is steady. */
const hoist = (x: number): number => {
  const t = Math.min(1, Math.max(0, (x - LIFT.from) / (LIFT.to - LIFT.from)));
  const soft = 0.16;
  const s = t < soft ? (t * t) / (2 * soft) : t > 1 - soft ? 1 - soft - ((1 - t) * (1 - t)) / (2 * soft) : t - soft / 2;
  return (LIFT.high * s) / (1 - soft);
};
const teatro = makeTrack(0, [{ to: LIFT.from, move: 'walk' }, { to: LIFT.to, move: 'ride', shape: hoist }]);

/** The four floors of the city: where each one begins and ends, and how high it is. */
export const FLOORS = { aprendiz: [2, 14.6, 0], estagio: [17, 27.4, 1.5], junior: [29.4, 42.4, 3], pleno: [44.6, 56, 4.5] } as const;
/** What moves on them: the belt of paper and its press, the robot, and the belt that runs. */
export const BELT = { from: 8, to: 11.6 } as const;
export const PRESS = 9.9;
export const ROBOT = { x: 22.7 } as const;
export const RUSH = { from: 47.6, to: 52.6 } as const;
const [F1, F2, F3, F4] = Object.values(FLOORS);
const cidade = makeTrack(0, [
  { to: F1[1], move: 'walk' }, { to: F2[0], y: F2[2], move: 'climb', steps: 5 }, { to: F2[1], move: 'walk' }, { to: F3[0], y: F3[2], move: 'climb', steps: 5 },
  // Hexagons, one after another.
  ...Array.from({ length: 3 }, (_, i): Leg[] => [{ to: 30.6 + i * 1.5, move: 'walk' }, { to: 31.2 + i * 1.5, y: 3 + [0.34, 0.1, 0][i], move: 'leap', arc: 0.16 }]).flat(),
  { to: F3[1], y: 3, move: 'walk' }, { to: F4[0], y: F4[2], move: 'climb', steps: 5 }, { to: F4[1], move: 'run' },
  // And down on the cable, all at once.
  { to: 61.6, move: 'slide', shape: (x) => { const t = (x - F4[1]) / (61.6 - F4[1]); return F4[2] * (0.5 + 0.5 * Math.cos(t * Math.PI)); } }, { to: 63, y: 0, move: 'walk' },
]);

/** The wall of the skills. Its length has room for all the panels that `layPanels` puts on it; a test checks that. */
export const WALL = 76;
const paineis = makeTrack(0, [{ to: WALL, move: 'walk' }]);

/** The office: at `from` he is beside the board and stays there until `to`, while the path goes on. At `back` he is on it again. */
export const LEADS = { at: 4.72, z: -3.45, from: 4.72, to: 8.6, back: 12.4 } as const;
/** The telephone as big as a house: where it stands, where he pays, and where the payment breaks. */
export const PHONE = { x: 43.5, z: -2.7, w: 3.05, h: 5.6, foot: 0.32, pay: 42.5, breaks: 43.3 } as const;
/** What is behind a payment: each service is a knot of the net beside the telephone, [x, y], in the order of the trail. */
export const SERVICES = [[46.75, 4.25], [48.75, 4.75], [50.7, 3.95], [49.85, 2.0], [47.55, 1.85]] as const;
/** After the telephone there is room to walk, so that the card of the 93% only opens when the one of the incident is gone. */
const pix = makeTrack(0, [{ to: 62, move: 'walk' }]);
/** The three gates of the campus, in the order of the years. */
export const GATES = [9.7, 21.4, 29.4] as const;
/**
 * At the first gate there is a small stage. He goes up at `from`, turns around once at `robe` and is in the gown, the caps go up at `click`,
 * he turns again at `plain`, and from `down` to `back` he catches up with the way.
 */
export const GRAD = { x: 9.7, z: -1.3, high: 0.36, from: 7.5, up: 9.0, robe: 9.5, click: 11.3, plain: 14.3, down: 14.8, back: 19.6 } as const;
const formacao = makeTrack(0, [{ to: 35, move: 'walk' }]);
/** The reading tables of the library, one for each project that is on the air. The first one is this very site. */
export const TABLES = [7.2, 14.5, 21, 27.5, 34, 40.5, 46.3, 52.1, 57.9, 63.7, 69.5, 75.3] as const;
/** The card index, with a drawer for each repository. */
export const INDEX = 82.4;
const loja = makeTrack(0, [{ to: 88, move: 'walk' }]);
/** He sits at `BENCH` while the path goes on under him: each step there is a note. */
export const BENCH = { at: 15.5, from: 15.5, to: 18.5, z: -1.7 } as const;
/** His bass waits by the tail of the piano. He stops at `stop` from `from` to `leave`, takes it at `at`, and at `back` he is where the path is, with it. */
export const PICK = { x: 20.6, y: 0.62, z: -1.5, stop: 20.0, front: -0.95, from: 20.6, at: 21.4, leave: 21.9, back: 24 } as const;
const piano = makeTrack(0, [{ to: BENCH.from, move: 'walk' }, { to: BENCH.to, move: 'play' }, { to: 25, move: 'walk' }]);
/**
 * The last stage. He leaves the stairs at `from`, passes behind the curtain, and stops at `mark`, on the edge of the light.
 * `middle` is the middle of the stage, and `card` the place from where the contact stays open, when the camera is in front again.
 */
export const STAGE = { from: 10.2, high: 1.5, mark: 22, middle: 22, card: 33.4 } as const;
/** The last amplifier of the way, on the stage of the show. */
export const LAST_AMP: Amp = { at: [28.4, STAGE.high, -1.7], size: [1.7, 1.4, 0.7], turn: -0.28, socket: BASS_SOCKET };
const show = makeTrack(0, [{ to: 8.4, move: 'walk' }, { to: STAGE.from, y: STAGE.high, move: 'climb', steps: 5 }, { to: 37, move: 'walk' }]);

export interface Stretch {
  id: SetId;
  phase: PhaseId;
  track: Track;
  /** How much the visitor scrolls for each metre, in pixels. */
  pace: number;
  /** Where the next stretch is built, counted from the end of this one: the way does not always go to the side. */
  turn?: readonly [x: number, y: number];
}

export const JOURNEY: readonly Stretch[] = [
  { id: 'titulo', phase: 'titulo', track: titulo, pace: 80, turn: [16, 0] },
  { id: 'infancia', phase: 'violao', track: infancia, pace: 88, turn: [-TWIN.long, 0] },
  { id: 'natal', phase: 'violao', track: natal, pace: 95 },
  { id: 'troca', phase: 'violao', track: troca, pace: 115 },
  { id: 'teatro', phase: 'violao', track: teatro, pace: 100, turn: [LIFT.x - LIFT.to, LIFT.high] },
  ...PARTS.map(({ id, from, to }): Stretch => ({ id, phase: 'noar', track: slice(YEARS, from, to), pace: 62 })),
  { id: 'conversor', phase: 'conversor', track: conversor, pace: 105, turn: [-BYE.long, 0] },
  { id: 'cidade', phase: 'cidade', track: cidade, pace: 75 },
  { id: 'paineis', phase: 'habilidades', track: paineis, pace: 62 },
  { id: 'pix', phase: 'pix', track: pix, pace: 72 },
  { id: 'formacao', phase: 'formacao', track: formacao, pace: 84 },
  { id: 'loja', phase: 'loja', track: loja, pace: 72 },
  { id: 'piano', phase: 'piano', track: piano, pace: 120 },
  { id: 'show', phase: 'show', track: show, pace: 90 },
];
