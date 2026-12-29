// node studio/files.ts: a short mark for each file that the page asks for by name, so that a new version never meets an old file.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const root = new URL('../public/', import.meta.url);
const paths = ['world', 'audio', 'models'].flatMap((folder) => readdirSync(new URL(`${folder}/`, root)).filter((f) => !f.startsWith('.')).map((f) => `${folder}/${f}`)).sort();
const marks = Object.fromEntries(paths.map((path) => [path, createHash('sha256').update(readFileSync(new URL(path, root))).digest('hex').slice(0, 10)]));
mkdirSync(new URL('../src/app/generated/', import.meta.url), { recursive: true });
writeFileSync(new URL('../src/app/generated/files.ts', import.meta.url), `// Written by studio/files.ts from public/. Do not edit.\nexport const FILES: Readonly<Record<string, string>> = ${JSON.stringify(marks, null, 2)};\n`);
console.log(`${paths.length} files marked`);
