// node studio/audio.ts            builds the player that runs beside the page
// node studio/audio.ts --listen   renders each stretch to studio/out/*.wav and measures it
import { mkdirSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { Band } from '../src/audio/band.ts';
import { MARKS, mixAt, movementAt } from '../src/app/domain/score.ts';
import type { SetId } from '../src/app/domain/journey.ts';

await build({ entryPoints: ['src/audio/worklet.ts'], bundle: true, minify: true, format: 'iife', target: 'es2022', outfile: 'public/audio/band.js', logLevel: 'info' });

const at = process.argv.indexOf('--listen');
if (at > 0) {
  mkdirSync('studio/out', { recursive: true });
  const rate = 44100;
  for (const set of (process.argv.slice(at + 1).length ? process.argv.slice(at + 1) : Object.keys(MARKS)) as SetId[]) {
    const seconds = 45;
    const band = new Band(rate);
    band.volume = 1;
    const out = new Int16Array(rate * seconds * 2);
    const [l, r] = [new Float32Array(128), new Float32Array(128)];
    const length = MARKS[set].at(-1)![0];
    let [peak, sum, zero, bad] = [0, 0, 0, 0];
    const t0 = performance.now();
    for (let i = 0; i + 128 <= rate * seconds; i += 128) {
      const x = (i / rate / seconds) * length;
      Object.assign(band.want, mixAt(set, x));
      band.conductor.want = movementAt(set, x);
      band.render(l, r);
      for (let k = 0; k < 128; k++) {
        if (!Number.isFinite(l[k])) bad++;
        peak = Math.max(peak, Math.abs(l[k]), Math.abs(r[k])); sum += l[k] ** 2; zero += l[k];
        out[(i + k) * 2] = l[k] * 32000; out[(i + k) * 2 + 1] = r[k] * 32000;
      }
    }
    const spent = performance.now() - t0;
    const head = Buffer.alloc(44);
    head.write('RIFF', 0); head.writeUInt32LE(36 + out.byteLength, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
    head.writeUInt32LE(rate, 24); head.writeUInt32LE(rate * 4, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(out.byteLength, 40);
    writeFileSync(`studio/out/${set}.wav`, Buffer.concat([head, Buffer.from(out.buffer)]));
    console.log(`${set.padEnd(10)} pico ${peak.toFixed(2)}  médio ${(10 * Math.log10(sum / (rate * seconds))).toFixed(1)} dB  desvio ${(zero / (rate * seconds)).toFixed(4)}  inválidos ${bad}  custo ${((spent / seconds / 10)).toFixed(1)}% de um núcleo`);
  }
}
