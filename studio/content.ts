// node studio/content.ts: reads every fact, reviews it, and writes what the page imports.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { type Crate, type Fact, type Pick, type Skill, type Source, LANGUAGES, countUses, review } from '../src/app/domain/content.ts';
import type { Saying } from '../src/app/domain/dog.ts';
import { JOURNEY } from '../src/app/domain/journey.ts';
import { ICONS, sheet } from './icons.ts';
import { namePath } from './lettering.ts';

const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(`../content/${path}`, import.meta.url), 'utf8')) as T;
const order: string[] = JOURNEY.map((s) => s.id);
const rank = (f: Fact) => (f.place ? order.indexOf(f.place.set) * 1000 + f.place.x : 1e6);
const facts = readdirSync(new URL('../content/facts/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => {
  const fact = read<Fact>(`facts/${f}`);
  if (`${fact.id}.json` !== f) throw new Error(`${f} says that it is ${fact.id}`);
  return fact;
}).sort((a, b) => rank(a) - rank(b) || a.id.localeCompare(b.id));
const sources = read<Record<string, Source>>('sources.json');
const crates = read<Crate[]>('crates.json');
const names = read<Omit<Skill, 'uses'>[]>('skills.json');

const picks = read<Pick[]>('picks.json');
const wrong = review(facts, sources, names, crates, picks);
for (const fact of facts) {
  const stretch = JOURNEY.find((s) => s.id === fact.place?.set);
  if (stretch && fact.place!.x > stretch.track.length) wrong.push(`${fact.id}: beyond the end of ${stretch.id}`);
}
for (const p of picks) if (p.x > JOURNEY.find((s) => s.id === p.set)!.track.length) wrong.push(`pick ${p.id}: beyond the end`);
for (const it of names) if (it.group && !ICONS[it.id]) wrong.push(`${it.id}: no icon`);
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
const skills = countUses(names, facts, crates);
mkdirSync(new URL('../src/app/generated/', import.meta.url), { recursive: true });
const say = (name: string, type: string, it: unknown) => `export const ${name}: ${type} = ${JSON.stringify(it)};\n`;
writeFileSync(new URL('../src/app/generated/content.ts', import.meta.url), `// Written by studio/content.ts from content/. Do not edit.
import type { Crate, Fact, Pick, Skill, Source } from '../domain/content.ts';
${say('FACTS', 'readonly Fact[]', facts)}${say('SOURCES', 'Readonly<Record<string, Source>>', sources)}${say('CRATES', 'readonly Crate[]', crates)}${say('SKILLS', 'readonly Skill[]', skills)}${say('PICKS', 'readonly Pick[]', picks)}`);
const sayings = read<Saying[]>('dog.json');
for (const it of sayings) {
  for (const language of LANGUAGES) if (!it.answer[language]?.trim()) wrong.push(`dog ${it.id}: missing in ${language}`);
  if (it.fact && !facts.some((f) => f.id === it.fact)) wrong.push(`dog ${it.id}: unknown fact ${it.fact}`);
  for (const source of it.sources) if (!sources[source]) wrong.push(`dog ${it.id}: unknown source ${source}`);
}
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
writeFileSync(new URL('../src/app/generated/dog.ts', import.meta.url), `// Written by studio/content.ts from content/dog.json. Do not edit.\nimport type { Saying } from '../domain/dog.ts';\n${say('SAYINGS', 'readonly Saying[]', sayings)}`);
console.log(`${facts.length} fatos, ${crates.length} discos e ${skills.length} habilidades revisados`);
const { box, line } = namePath();
writeFileSync(new URL('../src/app/generated/name.ts', import.meta.url), `// Written by studio/content.ts from studio/lettering.ts. Do not edit.\n${say('NAME', '{ readonly box: string; readonly line: string }', { box, line })}`);
writeFileSync(new URL('../public/images/tech.svg', import.meta.url), sheet());
