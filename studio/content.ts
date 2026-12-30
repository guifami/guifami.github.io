// node studio/content.ts: reads every fact, reviews it, and writes what the page imports.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { type Crate, type Fact, type Skill, type Source, countUses, review } from '../src/app/domain/content.ts';
import { type ResumeBook, reviewResume } from '../src/app/domain/cv.ts';
import { JOURNEY } from '../src/app/domain/journey.ts';
import { type Profile, reviewProfile } from '../src/app/domain/profile.ts';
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
const resume = read<ResumeBook>('resume.json');
const profile = read<Profile>('profile.json');

const wrong = [...review(facts, sources, names, crates), ...reviewResume(resume), ...reviewProfile(profile, resume, facts)];
for (const fact of facts) {
  const stretch = JOURNEY.find((s) => s.id === fact.place?.set);
  if (stretch && fact.place!.x > stretch.track.length) wrong.push(`${fact.id}: beyond the end of ${stretch.id}`);
}
for (const it of names) if (it.group && !ICONS[it.id]) wrong.push(`${it.id}: no icon`);
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
const skills = countUses(names, facts, crates);
mkdirSync(new URL('../src/app/generated/', import.meta.url), { recursive: true });
const say = (name: string, type: string, it: unknown) => `export const ${name}: ${type} = ${JSON.stringify(it)};\n`;
writeFileSync(new URL('../src/app/generated/content.ts', import.meta.url), `// Written by studio/content.ts from content/. Do not edit.
import type { Crate, Fact, Skill, Source } from '../domain/content.ts';
${say('FACTS', 'readonly Fact[]', facts)}${say('SOURCES', 'Readonly<Record<string, Source>>', sources)}${say('CRATES', 'readonly Crate[]', crates)}${say('SKILLS', 'readonly Skill[]', skills)}`);
writeFileSync(new URL('../src/app/generated/resume.ts', import.meta.url), `// Written by studio/content.ts from content/resume.json. Do not edit.\nimport type { ResumeBook } from '../domain/cv.ts';\n${say('RESUME', 'ResumeBook', resume)}`);
writeFileSync(new URL('../src/app/generated/profile.ts', import.meta.url), `// Written by studio/content.ts from content/profile.json. Do not edit.\nimport type { Profile } from '../domain/profile.ts';\n${say('PROFILE', 'Profile', profile)}`);
console.log(`${facts.length} fatos, ${crates.length} repositórios e ${skills.length} habilidades revisados`);
writeFileSync(new URL('../src/app/generated/name.ts', import.meta.url), `// Written by studio/content.ts from studio/lettering.ts. Do not edit.\n${say('NAME', '{ readonly box: string; readonly line: string; readonly beam: string }', namePath())}`);
writeFileSync(new URL('../public/images/tech.svg', import.meta.url), sheet());
