import { Conductor, MOVEMENTS, type Mix, type Movement, type MovementId, SILENCE, type Singer, bassAt, height, stepNote, voicing } from '../app/domain/score.ts';

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);
const TAU = Math.PI * 2;

/** Filter of two poles that can change at every sample (after Andrew Simper). `run` gives the low part, and `b` is the middle. */
class Filter {
  b = 0;
  private low = 0; private band = 0; private g = 0; private k = 1; private a = 1;
  private readonly rate: number;
  constructor(rate: number, hz = 1000, q = 0.7) { this.rate = rate; this.set(hz, q); }
  set(hz: number, q = 0.7): this { this.g = Math.tan((Math.PI * Math.min(hz, this.rate * 0.45)) / this.rate); this.k = 1 / q; this.a = 1 / (1 + this.g * (this.g + this.k)); return this; }
  run(x: number): number {
    const v3 = x - this.low;
    const v1 = this.a * this.band + this.g * this.a * v3;
    const v2 = this.low + this.g * v1;
    this.band = 2 * v1 - this.band;
    this.low = 2 * v2 - this.low;
    this.b = v1;
    return v2;
  }
}

/** A plucked string: a burst of noise that goes round and round, and loses its edge at each turn (Karplus and Strong, 1983). */
class Strings {
  private readonly lines: Float32Array[];
  private readonly at: Int32Array; private readonly size: Int32Array; private readonly left: Int32Array; private readonly period: Float32Array;
  private readonly decay: Float32Array; private readonly dull: Float32Array; private readonly frac: Float32Array;
  private readonly last: Float32Array; private readonly passed: Float32Array;
  private next = 0;
  private readonly rate: number;
  constructor(rate: number, count: number) {
    this.rate = rate;
    this.lines = Array.from({ length: count }, () => new Float32Array(Math.ceil(rate / 28)));
    [this.at, this.size, this.left] = [0, 0, 0].map(() => new Int32Array(count));
    [this.decay, this.dull, this.frac, this.last, this.passed, this.period] = [0, 0, 0, 0, 0, 0].map(() => new Float32Array(count));
  }
  pluck(note: number, force: number, { ring = 2.4, dull = 0.4, soft = 0.5, spot = 0.18 } = {}): void {
    const i = this.next;
    this.next = (i + 1) % this.lines.length;
    // A string has an end: a note lower than the longest one sounds in the first octave that fits.
    let period = this.rate / hertz(note);
    while (period > this.lines[i].length) period /= 2;
    const whole = Math.max(2, Math.floor(period - dull - 0.1));
    const rest = period - dull - whole;
    this.size[i] = whole; this.period[i] = period;
    this.frac[i] = (1 - rest) / (1 + rest);
    this.dull[i] = dull;
    this.decay[i] = 10 ** ((-3 * period) / this.rate / ring);
    const line = this.lines[i];
    let low = 0;
    for (let n = 0; n < whole; n++) { low += (Math.random() * 2 - 1 - low) * (1 - soft); line[n] = low; }
    // Where the finger plucks: the string cannot sound the partials that have a node there.
    const gap = Math.max(1, Math.floor(whole * spot));
    for (let n = whole - 1; n >= 0; n--) line[n] = (line[n] - line[(n - gap + whole) % whole]) * force * 0.7;
    let mean = 0;
    for (let n = 0; n < whole; n++) mean += line[n] / whole;
    for (let n = 0; n < whole; n++) line[n] -= mean;
    this.at[i] = 0; this.last[i] = 0; this.passed[i] = 0; this.left[i] = this.rate * ring * 1.2;
  }
  /** The hand comes back to the strings: what still sounds of the last chord goes away. */
  hush(ring: number): void {
    for (let i = 0; i < this.lines.length; i++) if (this.left[i] > 0) { this.decay[i] = Math.min(this.decay[i], 10 ** ((-3 * this.period[i]) / this.rate / ring)); this.left[i] = Math.min(this.left[i], this.rate * ring * 1.2); }
  }
  run(): number {
    let sum = 0;
    for (let i = 0; i < this.lines.length; i++) {
      if (this.left[i] <= 0) continue;
      this.left[i]--;
      const line = this.lines[i];
      const p = this.at[i];
      const now = line[p];
      sum += now;
      const damp = now * (1 - this.dull[i]) + this.last[i] * this.dull[i];
      this.last[i] = now;
      const c = this.frac[i];
      const out = c * damp + this.passed[i];
      this.passed[i] = damp - c * out;
      line[p] = out * this.decay[i];
      this.at[i] = p + 1 >= this.size[i] ? 0 : p + 1;
    }
    return sum;
  }
}

/** What a struck thing is made of: its partials, how loud each one is, and how many times in a second it falls. */
interface Timbre { ratio: readonly number[]; loud: readonly number[]; fall: readonly number[]; /** How much the high ones need force. */ bright: number; stiff: number; attack: number }
const PIANO: Timbre = { ratio: [1, 1.0018, 2, 2.003, 3, 4, 5, 6, 7], loud: [0.6, 0.42, 0.36, 0.2, 0.3, 0.16, 0.1, 0.06, 0.03], fall: [0.7, 1.0, 1.1, 1.5, 1.7, 2.3, 3, 4, 5], bright: 0.42, stiff: 0.00045, attack: 0.0025 };
const KEYS: Timbre = { ratio: [1, 2, 3, 7.02, 14.1], loud: [1, 0.2, 0.1, 0.1, 0.05], fall: [0.75, 1.4, 2.6, 9, 22], bright: 0.5, stiff: 0, attack: 0.003 };
const BELLS: Timbre = { ratio: [1, 2.002, 4.01, 6.27], loud: [1, 0.16, 0.2, 0.07], fall: [1.5, 2.6, 5.5, 13], bright: 0.2, stiff: 0, attack: 0.0012 };

/** Things that are struck: each partial is a small circle that turns alone and gets smaller. */
class Struck {
  private readonly y1: Float64Array; private readonly y2: Float64Array; private readonly a1: Float64Array; private readonly a2: Float64Array;
  private readonly left: Int32Array; private readonly age: Int32Array; private readonly damp: Float64Array;
  private readonly parts: number; private next = 0;
  private readonly rate: number; private readonly count: number; private readonly timbre: Timbre; private readonly rise: number;
  constructor(rate: number, count: number, timbre: Timbre) {
    this.rate = rate; this.count = count; this.timbre = timbre; this.parts = timbre.ratio.length; this.rise = Math.round(timbre.attack * rate);
    [this.y1, this.y2, this.a1, this.a2] = [0, 0, 0, 0].map(() => new Float64Array(count * this.parts));
    this.left = new Int32Array(count); this.age = new Int32Array(count); this.damp = new Float64Array(count);
  }
  strike(note: number, force: number): void {
    const v = this.next;
    this.next = (v + 1) % this.count;
    const { ratio, loud, fall, bright, stiff } = this.timbre;
    const f = hertz(note);
    for (let p = 0; p < this.parts; p++) {
      const i = v * this.parts + p;
      const n = ratio[p];
      const real = f * n * Math.sqrt(1 + stiff * n * n);
      const w = (TAU * real) / this.rate;
      const r = Math.exp(-(fall[p] * (0.65 + f * 0.0011)) / this.rate);
      const amp = real > this.rate * 0.42 || real > 11000 ? 0 : loud[p] * force * force ** (p * bright);
      this.a1[i] = 2 * r * Math.cos(w); this.a2[i] = r * r;
      this.y1[i] = 0; this.y2[i] = -amp * Math.sin(w);
    }
    this.left[v] = this.rate * 7; this.age[v] = 0; this.damp[v] = 1;
  }
  /** The pedal goes up. */
  hush(seconds: number): void {
    const damp = Math.exp(-1 / (seconds * this.rate));
    for (let v = 0; v < this.count; v++) if (this.left[v] > 0 && this.damp[v] === 1) { this.damp[v] = damp; this.left[v] = Math.min(this.left[v], seconds * this.rate * 8); }
  }
  run(): number {
    let sum = 0;
    const { parts, y1, y2, a1, a2 } = this;
    for (let v = 0; v < this.count; v++) {
      if (this.left[v] <= 0) continue;
      this.left[v]--;
      const d = this.damp[v];
      let own = 0;
      for (let i = v * parts; i < (v + 1) * parts; i++) { const y = (a1[i] * y1[i] - a2[i] * d * y2[i]) * d; y2[i] = y1[i]; y1[i] = y; own += y; }
      const age = this.age[v];
      if (age < this.rise) { this.age[v] = age + 1; own *= age / this.rise; }
      sum += own;
    }
    return sum;
  }
}

/** People who play long notes together: two for each note, never quite the same. */
class Section {
  left = 0; right = 0;
  private readonly phase: Float32Array; private readonly step: Float32Array; private readonly env: Float32Array; private readonly goal: Float32Array; private readonly note: Float32Array; private readonly until: Float64Array;
  private readonly count: number; private readonly rate: number; private readonly rise: number; private readonly fall: number;
  private wave = 0;
  constructor(rate: number, count: number, rise: number, fall: number) {
    this.rate = rate; this.count = count;
    this.phase = Float32Array.from({ length: count * 2 }, (_, i) => (i * 0.37) % 1);
    [this.step, this.env, this.goal, this.note] = [0, 0, 0, 0].map(() => new Float32Array(count));
    this.until = new Float64Array(count);
    this.rise = 1 - Math.exp(-1 / (rise * rate)); this.fall = 1 - Math.exp(-1 / (fall * rate));
  }
  /** A chord: who already has the note goes on with it. */
  hold(notes: readonly number[], force: number): void {
    for (let v = 0; v < this.count; v++) if (this.goal[v] > 0 && !notes.includes(this.note[v])) this.goal[v] = 0;
    for (const n of notes) { let there = false; for (let v = 0; v < this.count; v++) if (this.goal[v] > 0 && this.note[v] === n) there = true; if (!there) this.start(n, force, Infinity); }
  }
  sing(note: number, force: number, seconds: number): void { this.start(note, force, seconds * this.rate); }
  private start(note: number, force: number, long: number): void {
    let v = 0;
    for (let i = 1; i < this.count; i++) if (this.env[i] + this.goal[i] * 2 < this.env[v] + this.goal[v] * 2) v = i;
    this.note[v] = note; this.step[v] = hertz(note) / this.rate; this.goal[v] = force; this.until[v] = long;
  }
  silence(): void { this.goal.fill(0); }
  run(): void {
    let [l, r] = [0, 0];
    this.wave += (TAU * 5.1) / this.rate; if (this.wave > TAU) this.wave -= TAU;
    const shake = 1 + 0.0022 * Math.sin(this.wave);
    for (let v = 0; v < this.count; v++) {
      if (this.goal[v] > 0 && --this.until[v] <= 0) this.goal[v] = 0;
      const e = (this.env[v] += (this.goal[v] - this.env[v]) * (this.goal[v] > this.env[v] ? this.rise : this.fall));
      if (e < 1e-4) continue;
      const [a, b] = [v * 2, v * 2 + 1];
      const [sa, sb] = [this.step[v] * shake * 0.9984, this.step[v] * shake * 1.0019];
      this.phase[a] += sa; if (this.phase[a] > 1) this.phase[a] -= 1;
      this.phase[b] += sb; if (this.phase[b] > 1) this.phase[b] -= 1;
      l += saw(this.phase[a], sa) * e; r += saw(this.phase[b], sb) * e;
    }
    this.left = l; this.right = r;
  }
}

/** A hall: the sound is spread by two small mirrors, and then eight big ones send it to each other. */
class Hall {
  left = 0; right = 0;
  private readonly lines: Float32Array[]; private readonly at = new Int32Array(8); private readonly damp = new Float32Array(8); private readonly out = new Float32Array(8);
  private readonly small: Float32Array[]; private readonly put = new Int32Array(3);
  constructor(rate: number) {
    this.lines = [0.0531, 0.0613, 0.0687, 0.0739, 0.0797, 0.0853, 0.0911, 0.0971].map((s) => new Float32Array(Math.floor(s * rate)));
    this.small = [0.0117, 0.0071, 0.0193].map((s) => new Float32Array(Math.floor(s * rate)));
  }
  run(input: number, size: number): void {
    let x = input;
    for (let i = 0; i < 3; i++) { const line = this.small[i]; const old = line[this.put[i]]; const y = old - 0.62 * x; line[this.put[i]] = x + 0.62 * y; this.put[i] = (this.put[i] + 1) % line.length; x = y; }
    const o = this.out;
    let sum = 0;
    for (let i = 0; i < 8; i++) sum += o[i] = this.lines[i][this.at[i]];
    sum *= 0.25;
    for (let i = 0; i < 8; i++) {
      this.damp[i] += (o[i] - sum - this.damp[i]) * 0.42;
      this.lines[i][this.at[i]] = (i & 1 ? x : -x) + this.damp[i] * size;
      this.at[i] = (this.at[i] + 1) % this.lines[i].length;
    }
    this.left = o[0] - o[2] + o[5] - o[7]; this.right = o[1] - o[3] + o[4] - o[6];
  }
}

interface Tone { phase: number; other: number; step: number; age: number; hold: number; force: number }
interface Due { at: number; what: () => void }
const NAMES = Object.keys(SILENCE) as (keyof Mix)[];
const ALL: Readonly<Record<MovementId, Movement>> = MOVEMENTS;

/** The band. It knows the whole score, and plays each layer as loud as the place asks. Nothing here depends on a browser. */
export class Band {
  readonly mix: Mix = { ...SILENCE };
  readonly want: Mix = { ...SILENCE };
  readonly conductor = new Conductor();
  /** 1 when the visitor stands still: only the light part of the music goes on. */
  rest = 0;
  volume = 0;
  readonly rate: number;
  private calm = 0; private loud = 0; private clock = 0; private gain = 1; private chord = -1; private press = 0;
  private readonly due: Due[] = [];
  private readonly nylon: Strings; private readonly other: Strings; private readonly low: Strings; private readonly electric: Strings; private readonly third: Strings; private readonly chug: Strings;
  private readonly piano: Struck; private readonly keys: Struck; private readonly bells: Struck;
  private readonly section: Section; private readonly bed: Section; private readonly solo: Section;
  private readonly tones: Tone[] = [];
  private readonly body: Filter[]; private readonly cabs: Filter[]; private readonly boom: Filter; private readonly synthTone: Filter; private readonly warm: Filter[]; private readonly bow: Filter[]; private readonly hatTone: Filter; private readonly snareTone: Filter; private readonly brushTone: Filter; private readonly hallTone: Filter; private readonly last: [Filter, Filter];
  /** Thousands of voices: noise through the shape of an open mouth, one for each ear. */
  private readonly mouths: Filter[];
  private readonly hall: Hall;
  private readonly echo: Float32Array; private echoAt = 0;
  private kickAge = 1e9; private kickForce = 0; private kickPhase = 0; private snareAge = 1e9; private snareForce = 0; private hatAge = 1e9; private hatForce = 0; private duck = 1;
  private held = 0; private heldRight = 0; private wait = 0;

  constructor(rate: number) {
    this.rate = rate;
    this.nylon = new Strings(rate, 12); this.other = new Strings(rate, 4); this.low = new Strings(rate, 3); this.electric = new Strings(rate, 3); this.third = new Strings(rate, 3); this.chug = new Strings(rate, 6);
    this.piano = new Struck(rate, 14, PIANO); this.keys = new Struck(rate, 14, KEYS); this.bells = new Struck(rate, 10, BELLS);
    this.section = new Section(rate, 8, 0.32, 0.45); this.bed = new Section(rate, 8, 0.7, 0.9); this.solo = new Section(rate, 4, 0.13, 0.22);
    this.body = [new Filter(rate, 105, 3), new Filter(rate, 215, 4), new Filter(rate, 430, 3)];
    this.cabs = [new Filter(rate, 2700, 0.8), new Filter(rate, 2500, 0.8), new Filter(rate, 2300, 0.8)];
    this.boom = new Filter(rate, 760, 0.8); this.synthTone = new Filter(rate, 1500, 1.4); this.warm = [new Filter(rate, 720, 0.7), new Filter(rate, 720, 0.7)]; this.bow = [new Filter(rate, 2500, 0.7), new Filter(rate, 2500, 0.7)];
    this.hatTone = new Filter(rate, 7000, 0.8); this.snareTone = new Filter(rate, 1700, 0.8); this.brushTone = new Filter(rate, 3600, 0.7); this.hallTone = new Filter(rate, 5200, 0.7); this.last = [new Filter(rate), new Filter(rate)];
    this.mouths = [new Filter(rate, 640, 0.9), new Filter(rate, 1450, 1.4), new Filter(rate, 700, 0.9), new Filter(rate, 1580, 1.4)];
    this.hall = new Hall(rate);
    this.echo = new Float32Array(Math.floor(rate * 0.42));
  }

  /** A step of the visitor, as a note of the chord of the moment, by who sings the tune. */
  step(step: number, force = 0.3): void {
    const { id, at } = this.conductor;
    const who = ALL[id].sings[0];
    this.sing(who === 'strings' ? 'piano' : who === 'lead' ? 'nylon' : who, stepNote(id, at, step) + (who === 'bells' ? 12 : 0), force, 0.3, true);
  }

  private later(seconds: number, what: () => void): void { this.due.push({ at: this.clock + Math.max(0, seconds) * this.rate, what }); }
  private sing(who: Singer, note: number, force: number, seconds: number, second = false): void {
    if (who === 'bells') this.bells.strike(note, force * 0.6);
    else if (who === 'piano') this.piano.strike(note, force * 0.85);
    else if (who === 'keys') this.keys.strike(note, force * 0.8);
    else if (who === 'strings') this.solo.sing(note, force, seconds * 0.96);
    else if (who === 'lead') (second ? this.third : this.electric).pluck(note, force, { ring: 1.4 + seconds, dull: 0.4, soft: 0.45, spot: 0.16 });
    else (second ? this.other : this.nylon).pluck(note, force, { ring: 1.6 + seconds, dull: 0.32, soft: 0.42, spot: 0.15 });
  }

  /** One sixteenth of the score. */
  private beat(): void {
    const { mix, conductor: { id, at } } = this;
    const m = ALL[id];
    const place = Math.floor(at) % (m.bars * 16);
    const t = place % 16;
    const tick = 15 / m.bpm;
    const awake = this.calm < 0.6;
    const lost = mix.fault > 0.05 && Math.random() < mix.fault * 0.4;
    // People are never exactly on time, nor equally strong.
    const late = t % 2 ? m.swing * tick : 0;
    const human = () => late + Math.random() * 0.009;
    const touch = () => 0.88 + Math.random() * 0.16;
    const change = t % 8 === 0 && this.chord !== Math.floor(place / 8);
    if (change) {
      this.chord = Math.floor(place / 8);
      const before = m.chords[(this.chord + m.chords.length - 1) % m.chords.length];
      if (t === 0 || before !== m.chords[this.chord]) { this.nylon.hush(0.5); this.chug.hush(0.12); this.piano.hush(0.3); this.keys.hush(0.3); }
      if (mix.strings > 0.03) this.section.hold(voicing(id, place, 55), 0.7); else this.section.silence();
      if (mix.pad > 0.03) this.bed.hold([...voicing(id, place, 50), bassAt(id, place) + 12], 0.7); else this.bed.silence();
    }
    const low = bassAt(id, place);

    if (!lost) for (const [start, semitones, length, degree] of m.tune) {
      if (start !== place) continue;
      const [note, seconds, force] = [m.key + semitones, length * tick, 0.92 * touch()];
      const under = m.key + height(degree - 2);
      const wait = human();
      this.later(wait, () => {
        for (const who of m.sings) if (this.mix[who] > 0.03) this.sing(who, who === 'bells' ? note + 12 : who === 'strings' && m.sings.length > 1 ? note + (m.key > 66 ? 0 : 12) : note, force, seconds);
        // Before the singer of the movement comes in, or after they are gone, somebody else has the tune.
        if (!m.sings.some((who) => this.mix[who] > 0.03)) this.sing(this.mix.piano > 0.03 ? 'piano' : 'nylon', note, force * 0.9, seconds);
      });
      if (mix.duo > 0.05) this.later(wait + 0.012, () => this.sing(m.second, m.second === 'bells' ? under + 12 : under, force * this.mix.duo * 0.72, seconds, true));
    }

    const strings = mix.nylon > 0.03 && m.pick[t] >= 0;
    if (strings && !lost) {
      const four = voicing(id, place, 52);
      const n = m.pick[t] === 0 ? low + 12 : four[(m.pick[t] - 1) % four.length];
      const force = (t === 0 ? 0.62 : t % 4 === 0 ? 0.5 : 0.4) * touch() * (awake ? 1 : 0.75);
      this.later(human(), () => this.nylon.pluck(n, force, { ring: 2.4, dull: 0.4, soft: 0.56 }));
    }
    if (m.broken[t] >= 0 && mix.piano > 0.03) {
      const four = voicing(id, place, 50);
      const n = m.broken[t] === 0 ? low + 12 : four[(m.broken[t] - 1) % four.length];
      const force = (m.broken[t] === 0 ? 0.52 : 0.34) * touch();
      this.later(human(), () => this.piano.strike(n, force));
    }
    if (m.comp[t]) {
      const force = m.comp[t] * touch();
      const chord = voicing(id, place, 53);
      if (mix.keys > 0.03) chord.forEach((n, i) => this.later(late + i * 0.006 + Math.random() * 0.004, () => this.keys.strike(n, force * 0.5)));
      if (mix.rhythm > 0.03 && awake) [low + 12, low + 19, low + 24].forEach((n, i) => this.later(late + i * 0.008, () => this.chug.pluck(n, force * 0.8, { ring: t % 8 === 0 ? 1.1 : 0.4, dull: 0.46, soft: 0.5 })));
      if (mix.piano > 0.03 && m.sings[0] !== 'piano' && m.broken === ALL.violao.broken) chord.forEach((n, i) => this.later(late + i * 0.007, () => this.piano.strike(n, force * 0.42)));
    }
    if (mix.bass > 0.03 && !lost) for (const [start, step, length] of m.bass) if (start === t && (awake || t === 0)) {
      const force = (t === 0 ? 0.95 : 0.8) * touch();
      this.later(late, () => { this.low.hush(0.09); this.low.pluck(low + { low: 0, high: 12, fifth: 7 }[step], force, { ring: 0.7 + length * tick * 1.4, dull: 0.5, soft: 0.76, spot: 0.27 }); });
    }
    if (mix.synth > 0.03 && m.arp[t] >= 0 && !lost) {
      const four = voicing(id, place, 60);
      const force = 0.3 * touch() * (awake ? 1 : 0.6) * (t % 4 === 0 ? 1.15 : 0.9);
      this.later(late, () => this.tone(four[(m.arp[t] - 1) % four.length] + (m.arp[t] > 3 ? 12 : 0), force, tick * 1.1));
    }
    if (mix.drums > 0.03) {
      const fill = place >= m.bars * 16 - 4 && !m.brush && awake;
      if (m.kick[t] && (awake || t === 0)) this.later(late, () => { this.kickAge = 0; this.kickPhase = 0; this.kickForce = m.kick[t]; });
      if ((m.snare[t] || fill) && awake) { const force = Math.max(m.snare[t], fill ? 0.4 + (t - 12) * 0.12 : 0) * touch(); this.later(human(), () => { this.snareAge = 0; this.snareForce = force; }); }
      if (m.hat[t]) { const force = m.hat[t] * touch() * (awake ? 1 : 0.5); this.later(human(), () => { this.hatAge = 0; this.hatForce = force; }); }
    }
  }
  private tone(note: number, force: number, hold: number): void {
    if (this.tones.length > 11) this.tones.shift();
    this.tones.push({ phase: 0, other: 0.3, step: hertz(note) / this.rate, age: 0, hold: hold * this.rate, force });
  }

  render(left: Float32Array, right: Float32Array): void {
    const { rate, mix, want, conductor } = this;
    const n = left.length;
    const near = 1 - Math.exp(-n / rate / 0.35);
    // While the next movement waits for its bar, this one keeps the voices that it has.
    if (conductor.want === conductor.id) for (const k of NAMES) mix[k] += (want[k] - mix[k]) * near;
    this.calm += (this.rest - this.calm) * near * 0.8;
    this.gain += (ALL[conductor.id].gain - this.gain) * near;
    const top = 480 * 38 ** mix.open;
    this.last[0].set(top, 0.65); this.last[1].set(top, 0.65);
    const time = this.clock / rate;
    this.synthTone.set(900 + 2100 * mix.open * (0.6 + 0.4 * Math.sin(time * 0.39)), 1.2);
    const coarse = mix.crush > 0.02;
    const jump = 1 + mix.crush ** 1.6 * 12;
    const levels = 2 ** (12 - mix.crush * 6);
    const seconds = 1 / rate;
    const hum = 0.5 + 0.5 * Math.sin(time * TAU * 0.86);
    const { due, tones } = this;
    for (let i = 0; i < n; i++, this.clock++) {
      const { id } = conductor;
      if (conductor.go(seconds)) {
        // The first bar of a movement already has its own voices.
        if (conductor.id !== id) { this.chord = -1; for (const k of NAMES) mix[k] += (want[k] - mix[k]) * 0.85; }
        this.beat();
      }
      for (let d = due.length - 1; d >= 0; d--) if (due[d].at <= this.clock) { const { what } = due[d]; due[d] = due[due.length - 1]; due.pop(); what(); }

      const raw = this.nylon.run() + this.other.run() * 0.9;
      for (const f of this.body) f.run(raw);
      const nylon = 1.6 * (raw * 0.5 + this.body[0].b * 0.45 + this.body[1].b * 0.42 + this.body[2].b * 0.22) * Math.max(mix.nylon, 0.3);
      const bass = this.boom.run(Math.tanh(this.low.run() * 1.4)) * mix.bass * 1.55;
      const lead = this.cabs[0].run(Math.tanh(this.electric.run() * 3.2)) * mix.lead * 0.64;
      const third = this.cabs[1].run(Math.tanh(this.third.run() * 3.2)) * mix.lead * 0.64;
      const chug = this.cabs[2].run(Math.tanh(this.chug.run() * 2.2)) * mix.rhythm * 0.38;
      const piano = this.piano.run() * 0.29 * Math.max(mix.piano, 0.35);
      const keys = this.keys.run() * 0.23 * Math.max(mix.keys, 0.35);
      const bells = this.bells.run() * 0.5 * Math.max(mix.bells, 0.35);

      let synth = 0;
      for (let v = tones.length - 1; v >= 0; v--) {
        const o = tones[v];
        o.age++;
        o.phase += o.step; if (o.phase > 1) o.phase -= 1;
        o.other += o.step * 1.005; if (o.other > 1) o.other -= 1;
        const env = Math.min(1, o.age / 140) * Math.exp((-o.age / o.hold) * 1.9);
        if (o.age > o.hold && env < 0.003) { tones.splice(v, 1); continue; }
        synth += (saw(o.phase, o.step) * 0.6 + saw(o.other, o.step) * 0.5) * env * o.force;
      }
      synth = this.synthTone.run(synth) * mix.synth * 1.15;

      this.section.run(); this.solo.run();
      const bowed = mix.strings * 0.095;
      const stringsL = this.bow[0].run(this.section.left + this.solo.left * 1.7) * bowed;
      const stringsR = this.bow[1].run(this.section.right + this.solo.right * 1.7) * bowed;
      this.bed.run();
      const padL = this.warm[0].run(this.bed.left) * mix.pad * 0.125;
      const padR = this.warm[1].run(this.bed.right) * mix.pad * 0.125;

      // Drums: a falling sine, noise through filters, and nothing recorded.
      let drums = 0;
      const noise = Math.random() * 2 - 1;
      const soft = ALL[conductor.id].brush;
      if (this.kickAge < rate * 0.5) {
        const a = this.kickAge++ / rate;
        this.kickPhase += (soft ? 52 + 60 * Math.exp(-a * 34) : 47 + 135 * Math.exp(-a * 38)) / rate;
        const k = Math.exp(-a * (soft ? 10 : 8.5)) * this.kickForce * Math.min(1, a * 900);
        drums += Math.sin(this.kickPhase * TAU) * k * (soft ? 0.7 : 0.95);
        this.duck = 1 - 0.22 * k * mix.drums;
      }
      if (this.snareAge < rate * 0.4) {
        const a = this.snareAge++ / rate;
        if (soft) { this.brushTone.run(noise); drums += this.brushTone.b * Math.min(1, a * 90) * Math.exp(-a * 15) * this.snareForce * 0.5; }
        else { this.snareTone.run(noise); drums += (this.snareTone.b * Math.exp(-a * 18) * 0.8 + Math.sin(a * TAU * 186) * Math.exp(-a * 26) * 0.5) * this.snareForce * 0.68; }
      }
      if (this.hatAge < rate * 0.12) {
        const a = this.hatAge++ / rate;
        drums += (noise - this.hatTone.run(noise)) * Math.min(1, a * 1500) * Math.exp(-a * (soft ? 44 : 62)) * this.hatForce * (soft ? 0.12 : 0.17);
      }
      drums *= mix.drums * 0.56;

      let [left0, right0] = [0, 0];
      if (mix.crowd > 0.01) {
        const swell = mix.crowd * (0.72 + 0.17 * Math.sin(time * 0.83) + 0.11 * Math.sin(time * 2.1 + 1));
        const [a, b, c, d] = this.mouths;
        a.run(noise); b.run(noise); const other = Math.random() * 2 - 1; c.run(other); d.run(other);
        left0 = (a.b * 0.8 + b.b * 0.42 * (1 + 0.3 * Math.sin(time * 1.37))) * swell * 0.2;
        right0 = (c.b * 0.8 + d.b * 0.42 * (1 + 0.3 * Math.sin(time * 1.61))) * swell * 0.2;
      }

      // An echo for what is electric and for the bells, and the hall for everybody.
      const back = this.echo[this.echoAt];
      this.echo[this.echoAt] = (synth * 0.4 + lead * 0.22 + keys * 0.12 + bells * 0.3) * 0.75 + back * 0.34;
      this.echoAt = (this.echoAt + 1) % this.echo.length;
      const sent = nylon * 0.24 + lead * 0.2 + third * 0.2 + piano * 0.34 + keys * 0.26 + bells * 0.5 + drums * 0.06 + (stringsL + stringsR) * 0.4 + (padL + padR) * 0.25 + synth * 0.18 + back * 0.12;
      this.hall.run(this.hallTone.run(sent), 0.83);

      const d = this.duck;
      const middle = bass * 0.6 + drums + piano * 0.86;
      let l = middle + nylon * 0.82 + lead * 0.62 + third * 0.9 + chug * 0.95 + keys * (0.62 + 0.34 * hum) + bells * 0.62 + (stringsL + padL) * d + synth * 0.62 * d + back * 0.3 + this.hall.left * 0.19 + left0;
      let r = middle + nylon * 0.68 + lead * 0.9 + third * 0.6 + chug * 0.5 + keys * (0.96 - 0.34 * hum) + bells * 0.88 + (stringsR + padR) * d + synth * 0.46 * d + back * 0.38 + this.hall.right * 0.19 + right0;
      if (coarse) {
        if (--this.wait <= 0) { this.wait += jump; this.held = Math.round(l * levels) / levels; this.heldRight = Math.round(r * levels) / levels; }
        const wet = Math.min(0.8, mix.crush * 1.4);
        l += (this.held - l) * wet; r += (this.heldRight - r) * wet;
      }
      l = this.last[0].run(l) * this.gain; r = this.last[1].run(r) * this.gain;
      // A hand on the big fader: the loud moments come down a little, and nothing breaks.
      const high = Math.max(Math.abs(l), Math.abs(r));
      this.press += (high - this.press) * (high > this.press ? 0.004 : 0.00006);
      const hand = 1.15 / (1 + Math.max(0, this.press - 0.3) * 0.9);
      this.loud += (this.volume - this.loud) * 0.0002;
      left[i] = round(l * hand) * this.loud;
      right[i] = round(r * hand) * this.loud;
    }
  }
}
/** Straight up to 0.6, and then it bends, and never gets to 1. */
const round = (x: number): number => { const a = Math.abs(x); return a < 0.6 ? x : Math.sign(x) * (0.6 + 0.38 * Math.tanh((a - 0.6) / 0.38)); };
/** A saw without the harsh corner (polyBLEP). */
function saw(p: number, step: number): number {
  let v = 2 * p - 1;
  if (p < step) { const t = p / step; v -= t + t - t * t - 1; }
  else if (p > 1 - step) { const t = (p - 1) / step; v -= t * t + t + t + 1; }
  return v;
}
