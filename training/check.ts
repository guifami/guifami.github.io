// node training/check.ts: the network in TypeScript has to say the same as the one in Python, and gets the same grade.
import { readFileSync } from 'node:fs';
import { Ear, features, fromHalf } from '../src/app/domain/ear.ts';
const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const file = JSON.parse(read('../public/models/dog.json').toString());
const bytes = read('../public/models/dog.bin');
const ear = new Ear(file, fromHalf(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) as ArrayBuffer));
for (const it of JSON.parse(read('reference.json').toString())) {
  if (features(it.text, file.buckets).join() !== it.features.join()) throw new Error(`features of ${it.text}`);
  const odds = Object.fromEntries(ear.hear(it.text).map((h) => [h.intent, h.certainty]));
  const off = Math.max(...file.intents.map((id: string, i: number) => Math.abs(odds[id] - it.odds[i])));
  if (off > 1e-4) throw new Error(`${it.text}: ${off}`);
}
const exam = JSON.parse(read('exam.json').toString()) as [string, string][];
const right = exam.filter(([q, id]) => { const [h] = ear.hear(q); return (h.certainty >= file.sure ? h.intent : 'unknown') === id; }).length;
console.log(`${right}/${exam.length}`);
if (right !== file.exam.right) process.exit(1);
