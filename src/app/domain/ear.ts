export interface EarFile {
  buckets: number;
  width: number;
  hidden: number;
  /** Below this, it says that it does not know. */
  sure: number;
  intents: readonly string[];
  phrases: number;
  /** The result with questions that it had never read. */
  exam: { right: number; total: number };
  tensors: readonly { name: string; shape: readonly number[]; start: number }[];
}
/** What the question may be about, from the most likely to the least. */
export type Heard = readonly { intent: string; certainty: number }[];

/** The network that tells the Cão what a question is about. It never writes a sentence. Trained by `training/train.py`. */
export class Ear {
  private readonly part: Record<string, Float32Array>;
  readonly file: EarFile;
  constructor(file: EarFile, numbers: Float32Array) {
    this.file = file;
    this.part = Object.fromEntries(file.tensors.map((t) => [t.name, numbers.subarray(t.start, t.start + t.shape.reduce((a, b) => a * b, 1))]));
  }

  hear(text: string): Heard {
    const { width, hidden, intents } = this.file;
    const { part } = this;
    const pieces = features(text.slice(0, 400), this.file.buckets);
    // Each piece speaks as loud as it has learned to.
    const voices = pieces.map((p) => Math.exp(part['voice.weight'][p]));
    const total = voices.reduce((a, b) => a + b, 0);
    const idea = new Float32Array(width);
    pieces.forEach((p, n) => {
      for (let i = 0; i < width; i++) idea[i] += (part['table.weight'][p * width + i] * voices[n]) / total;
    });
    const inner = layer(idea, part['inner.weight'], part['inner.bias'], hidden).map((v) => Math.max(0, v));
    const odds = softmax(layer(inner, part['outer.weight'], part['outer.bias'], intents.length));
    return intents.map((intent, i) => ({ intent, certainty: odds[i] })).sort((a, b) => b.certainty - a.certainty);
  }
}

function layer(input: Float32Array, weight: Float32Array, bias: Float32Array, size: number): Float32Array {
  const out = new Float32Array(size);
  for (let row = 0; row < size; row++) {
    let sum = bias[row];
    for (let i = 0; i < input.length; i++) sum += input[i] * weight[row * input.length + i];
    out[row] = sum;
  }
  return out;
}
function softmax(scores: Float32Array): Float32Array {
  const top = scores.reduce((a, b) => Math.max(a, b), -Infinity);
  const odds = scores.map((s) => Math.exp(s - top));
  const sum = odds.reduce((a, b) => a + b, 0);
  return odds.map((odd) => odd / sum);
}

/** Words, pairs of words, and groups of letters, which survive typos. The same as in Python. */
export function features(text: string, buckets: number): number[] {
  const words = text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').match(/[a-z0-9]+/g) ?? [];
  const pieces = [...words.map((w) => `w:${w}`), ...words.slice(1).map((w, i) => `p:${words[i]} ${w}`)];
  for (const word of words) {
    const framed = `<${word}>`;
    for (const size of [3, 4]) for (let i = 0; i + size <= framed.length; i++) pieces.push(framed.slice(i, i + size));
  }
  return pieces.length ? pieces.map((piece) => hash(piece) % buckets) : [0];
}
/** FNV-1a. */
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return value;
}

/** Numbers of 16 bits make the download half as big. JavaScript multiplies the ones of 32. */
export function fromHalf(bytes: ArrayBuffer): Float32Array {
  const half = new DataView(bytes);
  return Float32Array.from({ length: bytes.byteLength / 2 }, (_, i) => {
    const bits = half.getUint16(i * 2, true);
    const sign = bits & 0x8000 ? -1 : 1;
    const exponent = (bits >> 10) & 0x1f;
    const fraction = bits & 0x3ff;
    return exponent ? sign * 2 ** (exponent - 15) * (1 + fraction / 1024) : sign * 2 ** -14 * (fraction / 1024);
  });
}
