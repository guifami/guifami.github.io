import { ARP, BASS, HAT, KICK, LOOP, type Mix, PICKING, SNARE, TICK, TUNE, chordAt } from '../app/domain/score.ts';

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);
export type Voice = 'nylon' | 'lead' | 'synth' | 'piano' | 'chip';

/** A plucked string: a burst of noise that goes round and round, and loses its edge at each turn (Karplus and Strong, 1983). */
class Strings {
  private readonly lines: Float32Array[];
  private readonly at: Int32Array; private readonly size: Int32Array;
  private readonly decay: Float32Array; private readonly dull: Float32Array; private readonly frac: Float32Array;
  private readonly last: Float32Array; private readonly passed: Float32Array; private readonly left: Float32Array;
  private next = 0;
  private readonly rate: number;
  constructor(rate: number, count: number) {
    this.rate = rate;
    this.lines = Array.from({ length: count }, () => new Float32Array(Math.ceil(rate / 28)));
    this.at = new Int32Array(count); this.size = new Int32Array(count);
    this.decay = new Float32Array(count); this.dull = new Float32Array(count); this.frac = new Float32Array(count);
    this.last = new Float32Array(count); this.passed = new Float32Array(count); this.left = new Float32Array(count);
  }
  pluck(note: number, force: number, { ring = 2.4, dull = 0.4, soft = 0.5, spot = 0.18 } = {}): void {
    const i = this.next;
    this.next = (i + 1) % this.lines.length;
    // A string has an end: a note lower than the longest one sounds in the first octave that fits.
    let period = this.rate / hertz(note);
    while (period > this.lines[i].length) period /= 2;
    const whole = Math.floor(period - dull - 0.1);
    const rest = period - dull - whole;
    this.size[i] = whole;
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
    this.at[i] = 0; this.last[i] = 0; this.passed[i] = 0; this.left[i] = this.rate * ring * 1.3;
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

/** Filter of two poles that can change at every sample (after Andrew Simper). */
class Filter {
  low = 0; band = 0; private g = 0; private k = 1; private a = 1;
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
  b = 0;
}

interface Tone { phase: number; other: number; step: number; age: number; hold: number; force: number; kind: number }

/** Round tones made by adding partials: the piano, with a little stretch, as in real strings. */
class Hammers {
  private readonly voices: { step: Float32Array; phase: Float32Array; amp: Float32Array; fall: Float32Array; on: boolean; age: number }[];
  private next = 0;
  private readonly rate: number;
  constructor(rate: number, count: number) {
    this.rate = rate;
    this.voices = Array.from({ length: count }, () => ({ step: new Float32Array(7), phase: new Float32Array(7), amp: new Float32Array(7), fall: new Float32Array(7), on: false, age: 0 }));
  }
  strike(note: number, force: number): void {
    const v = this.voices[this.next];
    this.next = (this.next + 1) % this.voices.length;
    const f = hertz(note);
    for (let p = 0; p < 7; p++) {
      const n = p + 1;
      const real = f * n * Math.sqrt(1 + 0.0005 * n * n);
      v.step[p] = real > 9000 ? 0 : real / this.rate;
      v.phase[p] = 0;
      v.amp[p] = (real > 9000 ? 0 : [1, 0.62, 0.36, 0.22, 0.12, 0.08, 0.04][p]) * force * force ** (p * 0.35);
      v.fall[p] = Math.exp(-(0.75 + n * 0.55 + f * 0.0016) / this.rate);
    }
    v.on = true; v.age = 0;
  }
  run(): number {
    let sum = 0;
    for (const v of this.voices) {
      if (!v.on) continue;
      const rise = v.age < 60 ? v.age / 60 : 1;
      v.age++;
      for (let p = 0; p < 7; p++) {
        if (v.amp[p] < 1e-5) continue;
        v.phase[p] += v.step[p];
        if (v.phase[p] > 1) v.phase[p] -= 1;
        sum += Math.sin(v.phase[p] * 6.2831853) * v.amp[p] * rise;
        v.amp[p] *= v.fall[p];
      }
      if (v.amp[0] < 1e-4) v.on = false;
    }
    return sum * 0.34;
  }
}

/** Four mirrors that send the sound to each other. */
class Room {
  private readonly lines: Float32Array[]; private readonly at = new Int32Array(4); private readonly damp = new Float32Array(4);
  private readonly out = new Float32Array(4);
  left = 0; right = 0;
  constructor(rate: number) { this.lines = [0.0297, 0.0371, 0.0411, 0.0437].map((s) => new Float32Array(Math.floor(s * 1.7 * rate))); }
  run(x: number, size: number): void {
    const o = this.out;
    for (let i = 0; i < 4; i++) o[i] = this.lines[i][this.at[i]];
    const sum = (o[0] + o[1] + o[2] + o[3]) * 0.5;
    for (let i = 0; i < 4; i++) {
      this.damp[i] += (o[i] - sum - this.damp[i]) * 0.55;
      this.lines[i][this.at[i]] = x + this.damp[i] * size;
      this.at[i] = (this.at[i] + 1) % this.lines[i].length;
    }
    this.left = o[0] + o[2]; this.right = o[1] + o[3];
  }
}
const KEYS: (keyof Mix)[] = ['nylon', 'bass', 'lead', 'drums', 'synth', 'pad', 'piano', 'crush', 'open', 'fault', 'crowd'];

/** The band. It knows the song, and plays each layer as loud as the place asks. Nothing here depends on a browser. */
export class Band {
  readonly mix: Mix = { nylon: 0, bass: 0, lead: 0, drums: 0, synth: 0, pad: 0, piano: 0, crush: 0, open: 1, fault: 0, crowd: 0 };
  readonly want: Mix = { ...this.mix };
  /** 1 when the visitor stands still: only the light part of the song goes on. */
  rest = 0;
  private calm = 0;
  volume = 0;
  private loud = 0;
  /** In samples since the start. */
  clock = 0;
  private tick = -1;
  private readonly nylon: Strings; private readonly low: Strings; private readonly electric: Strings; private readonly hammers: Hammers;
  private readonly tones: Tone[] = []; private readonly pads = new Float32Array(10);
  private readonly body: Filter[]; private readonly cab: Filter; private readonly boom: Filter; private readonly synthTone: Filter; private readonly padTone: Filter; private readonly hatTone: Filter; private readonly snareTone: Filter; private readonly last: [Filter, Filter];
  /** Thousands of voices: noise through the shape of an open mouth, one for each ear. */
  private readonly voices: Filter[];
  private readonly room: Room;
  private readonly echo: Float32Array; private echoAt = 0;
  private kickAge = 1e9; private kickForce = 0; private kickPhase = 0; private snareAge = 1e9; private snareForce = 0; private hatAge = 1e9; private hatForce = 0;
  private held = 0; private heldRight = 0; private wait = 0; private duck = 1;
  readonly rate: number;

  constructor(rate: number) {
    this.rate = rate;
    this.nylon = new Strings(rate, 14); this.low = new Strings(rate, 3); this.electric = new Strings(rate, 6); this.hammers = new Hammers(rate, 14);
    this.body = [new Filter(rate, 105, 3), new Filter(rate, 215, 4), new Filter(rate, 430, 3)];
    this.cab = new Filter(rate, 3400, 0.9); this.boom = new Filter(rate, 900, 0.8); this.synthTone = new Filter(rate, 1500, 2.2); this.padTone = new Filter(rate, 1100, 0.7);
    this.hatTone = new Filter(rate, 7500, 0.8); this.snareTone = new Filter(rate, 1900, 0.8); this.last = [new Filter(rate), new Filter(rate)];
    this.voices = [new Filter(rate, 640, 0.9), new Filter(rate, 1450, 1.4), new Filter(rate, 700, 0.9), new Filter(rate, 1580, 1.4)];
    this.room = new Room(rate);
    this.echo = new Float32Array(Math.floor(rate * TICK * 3));
  }

  /** A note that is not in the song: a step, a string that somebody touched. */
  play(voice: Voice, note: number, force = 0.5): void {
    if (voice === 'nylon') this.nylon.pluck(note, force, { ring: 1.8 });
    else if (voice === 'lead') this.electric.pluck(note, force, { ring: 1.6, dull: 0.3, soft: 0.2, spot: 0.1 });
    else if (voice === 'piano') this.hammers.strike(note, force);
    else this.tone(note, force * 0.8, 0.12, voice === 'chip' ? 1 : 0);
  }
  private tone(note: number, force: number, hold: number, kind: number): void {
    if (this.tones.length > 14) this.tones.shift();
    const step = hertz(note) / this.rate;
    this.tones.push({ phase: 0, other: 0.3, step, age: 0, hold: hold * this.rate, force, kind });
  }

  private beat(tick: number): void {
    const { mix } = this;
    const place = tick % LOOP;
    const t = place % 16;
    const chord = chordAt(place);
    const awake = 1 - this.calm * 0.65;
    // Swing of a few hundredths of force, never of time: the visuals follow the same clock.
    const touch = 0.86 + Math.random() * 0.2;
    if (mix.fault > 0.05 && Math.random() < mix.fault * 0.55) return;
    if (mix.nylon > 0.02 && PICKING[t] >= 0) this.nylon.pluck(chord.notes[PICKING[t]], 0.62 * touch * (t === 0 ? 1.15 : 0.85), { ring: 2.6, dull: 0.34, soft: 0.42 });
    // Out of tune, by up to half a semitone, while something is broken.
    const off = mix.fault > 0.05 ? (Math.random() - 0.5) * mix.fault * 1.7 : 0;
    for (const [at, right, length] of TUNE) {
      if (at !== place) continue;
      const note = right + off;
      if (mix.nylon > 0.02 && mix.lead < 0.5 && mix.piano < 0.5) this.nylon.pluck(note, 0.85 * touch, { ring: 2.8, dull: 0.28, soft: 0.3, spot: 0.14 });
      if (mix.lead > 0.02) this.electric.pluck(note, 0.9 * touch, { ring: 1.2 + length * 0.12, dull: 0.26, soft: 0.15, spot: 0.12 });
      if (mix.piano > 0.02) this.hammers.strike(note, 0.75 * touch);
      if (mix.synth > 0.3) this.tone(note, 0.42 * mix.synth, length * TICK * 0.7, 2);
    }
    if (mix.lead > 0.3 && (t === 0 || t === 6 || t === 10) && this.calm < 0.6) for (const n of [chord.bass + 12, chord.bass + 19]) this.electric.pluck(n, 0.5 * touch, { ring: 0.9, dull: 0.42, soft: 0.4 });
    if (mix.piano > 0.02 && t % 4 === 0) { this.hammers.strike(chord.notes[[0, 2, 3, 2][t / 4]], 0.5 * touch); if (t === 0) this.hammers.strike(chord.bass + 12, 0.55); }
    if (mix.bass > 0.02) for (const [at, step] of BASS) if (at === t && (this.calm < 0.6 || t === 0)) this.low.pluck(chord.bass + { low: 0, high: 12, fifth: 7 }[step], 0.95 * touch, { ring: 1.5, dull: 0.5, soft: 0.72, spot: 0.25 });
    if (mix.synth > 0.02) this.tone(chord.notes[ARP[t]] + off + (t % 8 === 6 ? 24 : 12), 0.34 * touch * awake * (t % 4 === 0 ? 1.2 : 0.9), TICK * 0.55, 0);
    if (mix.drums > 0.02) {
      const fill = place >= LOOP - 8;
      if (KICK[t] && (this.calm < 0.6 || t === 0)) { this.kickAge = 0; this.kickPhase = 0; this.kickForce = KICK[t]; }
      if ((SNARE[t] || (fill && t % 2 === 0)) && this.calm < 0.6) { this.snareAge = 0; this.snareForce = Math.max(SNARE[t], fill ? 0.5 + (t - 8) * 0.05 : 0) * touch; }
      this.hatAge = 0; this.hatForce = HAT[t] * touch * awake;
    }
    if (t === 0) chord.notes.forEach((n, i) => { this.pads[i] = hertz(n + 12) / this.rate; });
  }

  render(left: Float32Array, right: Float32Array): void {
    const { rate, mix, want } = this;
    const n = left.length;
    const near = 1 - Math.exp(-n / rate / 0.18);
    for (const k of KEYS) mix[k] += (want[k] - mix[k]) * near;
    this.calm += (this.rest - this.calm) * near * 0.5;
    this.cab.set(1800 + 2600 * mix.open, 0.9);
    const top = 500 * 36 ** mix.open;
    this.last[0].set(top, 0.7); this.last[1].set(top, 0.7);
    const coarse = mix.crush > 0.02;
    const jump = 1 + mix.crush ** 1.7 * 21;
    const levels = 2 ** (12 - mix.crush * 8.2);
    const perTick = TICK * rate;
    for (let i = 0; i < n; i++, this.clock++) {
      const tick = Math.floor(this.clock / perTick);
      if (tick !== this.tick) { this.tick = tick; this.beat(tick); }

      const raw = this.nylon.run();
      this.body.forEach((f) => f.run(raw));
      const nylon = 1.7 * (raw * 0.55 + this.body[0].b * 0.5 + this.body[1].b * 0.42 + this.body[2].b * 0.2) * Math.max(mix.nylon, 0.25);
      const bass = this.boom.run(Math.tanh(this.low.run() * 1.5)) * mix.bass;
      const dirty = Math.tanh(this.electric.run() * 5.5);
      const lead = this.cab.run(dirty) * mix.lead * 0.42;
      const piano = this.hammers.run() * Math.max(mix.piano, 0.4);

      let synth = 0;
      for (let v = this.tones.length - 1; v >= 0; v--) {
        const o = this.tones[v];
        o.age++;
        o.phase += o.step; if (o.phase > 1) o.phase -= 1;
        o.other += o.step * 1.006; if (o.other > 1) o.other -= 1;
        const env = Math.min(1, o.age / 90) * (o.age < o.hold ? 1 - (0.5 * o.age) / o.hold : 0.5 * Math.exp((-(o.age - o.hold) / rate) * 16));
        if (o.age > o.hold && env < 0.002) { this.tones.splice(v, 1); continue; }
        const wave = o.kind === 1 ? (o.phase < 0.25 ? 0.8 : -0.27) : o.kind === 2 ? Math.sin(o.phase * 6.2832) + 0.35 * Math.sin(o.phase * 12.566) : saw(o.phase, o.step) + saw(o.other, o.step) * 0.8;
        synth += wave * env * o.force;
      }
      if ((this.clock & 31) === 0) this.synthTone.set(900 + 4300 * mix.open * (0.6 + 0.4 * Math.sin((this.clock / rate) * 0.39)), 2);
      synth = this.synthTone.run(synth) * 0.62;

      let pad = 0;
      if (mix.pad > 0.01) {
        for (let v = 0; v < 5; v++) { this.pads[v + 5] += this.pads[v]; if (this.pads[v + 5] > 1) this.pads[v + 5] -= 1; pad += saw(this.pads[v + 5], this.pads[v]); }
        pad = this.padTone.run(pad) * mix.pad * 0.075;
      }

      // Drums: a falling sine, noise through filters, and nothing recorded.
      let drums = 0;
      if (this.kickAge < rate * 0.5) {
        const a = this.kickAge++ / rate;
        this.kickPhase += (46 + 150 * Math.exp(-a * 38)) / rate;
        const k = Math.exp(-a * 8.5) * this.kickForce;
        drums += Math.sin(this.kickPhase * 6.2832) * k * 1.0 + (a < 0.004 ? (Math.random() - 0.5) * 0.5 : 0);
        this.duck = 1 - 0.3 * k * mix.drums;
      }
      const noise = Math.random() * 2 - 1;
      if (this.snareAge < rate * 0.35) {
        const a = this.snareAge++ / rate;
        this.snareTone.run(noise);
        drums += (this.snareTone.b * Math.exp(-a * 17) * 1.0 + Math.sin(a * 6.2832 * 188) * Math.exp(-a * 26) * 0.5) * this.snareForce * 0.75;
      }
      if (this.hatAge < rate * 0.12) {
        const a = this.hatAge++ / rate;
        drums += (noise - this.hatTone.run(noise)) * Math.exp(-a * 58) * this.hatForce * 0.27;
      }
      drums *= mix.drums * 0.72;

      let [left0, right0] = [0, 0];
      if (mix.crowd > 0.01) {
        const s = this.clock / rate;
        const swell = mix.crowd * (0.72 + 0.17 * Math.sin(s * 0.83) + 0.11 * Math.sin(s * 2.1 + 1));
        const [a, b, c, d] = this.voices;
        a.run(noise); b.run(noise); const other = Math.random() * 2 - 1; c.run(other); d.run(other);
        left0 = (a.b * 0.8 + b.b * 0.42 * (1 + 0.3 * Math.sin(s * 1.37))) * swell * 0.34;
        right0 = (c.b * 0.8 + d.b * 0.42 * (1 + 0.3 * Math.sin(s * 1.61))) * swell * 0.34;
      }

      // Three sixteenths of echo for what is electric.
      const back = this.echo[this.echoAt];
      this.echo[this.echoAt] = (synth * 0.45 + lead * 0.28 + piano * 0.08) * 0.8 + back * 0.36;
      this.echoAt = (this.echoAt + 1) % this.echo.length;
      this.room.run((nylon * 0.3 + lead * 0.2 + piano * 0.4 + drums * 0.08 + pad * 0.5 + synth * 0.12) * 0.5, 0.8);

      const soft = this.duck;
      const middle = nylon * 0.78 + bass * 0.62 + piano + pad * soft + drums + synth * 0.5 * soft;
      let l = middle + lead * 0.75 + synth * 0.18 + back * 0.32 + this.room.left * 0.22 + left0;
      let r = middle + lead * 0.95 - synth * 0.1 + back * 0.2 + this.room.right * 0.22 + right0;
      if (coarse) {
        if (--this.wait <= 0) { this.wait += jump; this.held = Math.round(l * levels) / levels; this.heldRight = Math.round(r * levels) / levels; }
        l = this.held; r = this.heldRight;
      }
      this.loud += (this.volume - this.loud) * 0.0002;
      left[i] = Math.tanh(this.last[0].run(l) * 0.9) * this.loud;
      right[i] = Math.tanh(this.last[1].run(r) * 0.9) * this.loud;
    }
  }
}
/** A saw without the harsh corner (polyBLEP). */
function saw(p: number, step: number): number {
  let v = 2 * p - 1;
  if (p < step) { const t = p / step; v -= t + t - t * t - 1; }
  else if (p > 1 - step) { const t = (p - 1) / step; v -= t * t + t + t + 1; }
  return v;
}
