// node studio/finish.ts: what the site still needs after `ng build`, for search engines, agents and lost visitors.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Language, LANGUAGES, others, writeDate } from '../src/app/domain/content.ts';
import { PAGES, PATHS, SITE } from '../src/app/domain/head.ts';
import { GROUPS } from '../src/app/domain/panels.ts';
import { exportResume } from '../src/app/domain/resume.ts';
import { WORDS } from '../src/app/domain/words.ts';
import { CRATES, FACTS, SKILLS, SOURCES } from '../src/app/generated/content.ts';
import { FILES } from '../src/app/generated/files.ts';
import { RESUME } from '../src/app/generated/resume.ts';
import { SHEETS, markOf } from './papers.ts';

const DIST = fileURLToPath(new URL('../dist/plugado/browser/', import.meta.url));
const put = (path: string, text: string) => writeFileSync(join(DIST, path), text);

// The PDFs are printed by a browser and kept. If the words changed after that, the site does not go out with the old ones.
const marks = JSON.parse(readFileSync(new URL('./papers.json', import.meta.url), 'utf8')) as Record<string, string>;
const old = SHEETS.filter((sheet) => marks[sheet.file] !== markOf(sheet) || !existsSync(join(DIST, `pdf/${sheet.file}.pdf`)));
if (old.length) throw new Error(`Print again with "node studio/print.ts pdf": ${old.map((sheet) => sheet.file).join(', ')}`);

// The cover asks for its 3D before the page is awake. Only the build knows the names.
const heavy = readdirSync(DIST).find((name) => /^chunk-.*\.js$/.test(name) && readFileSync(join(DIST, name), 'utf8').includes('WebGPURenderer'));
if (!heavy) throw new Error('Where is the 3D?');
for (const l of LANGUAGES) {
  const page = `${PATHS.game[l]}index.html`;
  const text = readFileSync(join(DIST, page), 'utf8');
  if (!text.includes('var ahead = [];')) throw new Error(`${page} has no place for the 3D`);
  put(page, text.replace('var ahead = [];', `var ahead = ${JSON.stringify([heavy, `world/titulo.bin?v=${FILES['world/titulo.bin']}`])};`));
}

// GitHub Pages only looks for this name.
copyFileSync(join(DIST, '404/index.html'), join(DIST, '404.html'));
rmSync(join(DIST, '404'), { recursive: true });

const pages = PAGES.map((page) => PATHS[page]).flatMap((page) => LANGUAGES.map((l) => `  <url>
    <loc>${SITE}${page[l]}</loc>
${LANGUAGES.map((o) => `    <xhtml:link rel="alternate" hreflang="${WORDS[o].lang}" href="${SITE}${page[o]}"/>`).join('\n')}
  </url>`));
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages.join('\n')}\n</urlset>\n`);
put('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);

for (const l of LANGUAGES) {
  const folder = l === 'pt' ? '' : `${l}/`;
  mkdirSync(join(DIST, folder), { recursive: true });
  put(`${folder}resume.json`, `${JSON.stringify(exportResume(l, RESUME, FACTS, SKILLS, CRATES), null, 2)}\n`);
}

/** Everything in words, with sources, for who reads instead of playing. */
function llms(l: Language): string {
  const w = WORDS[l];
  const line = (f: (typeof FACTS)[number]) => {
    const from = f.sources.map((s) => (SOURCES[s].url ? `[${SOURCES[s][l]}](${SOURCES[s].url})` : SOURCES[s][l])).join(', ');
    return `- **${f.title[l]}**${f.company ? `, ${f.company}` : ''}${f.date ? ` (${writeDate(f.date, l)})` : ''}: ${[f.short[l], ...(f.detail?.[l] ?? [])].join(' ')}${f.site ? ` ${f.site}` : ''} (${w.source}: ${from})`;
  };
  const of = (...kinds: string[]) => FACTS.filter((f) => kinds.includes(f.kind) && !f.action).map(line).join('\n');
  return `# ${w.name}

> ${w.role}. ${w.pitch}

${w.meta.game[1]}

## ${w.page.career}

${of('career')}

## ${{ pt: 'Projetos', en: 'Projects', es: 'Proyectos' }[l]}

${of('project')}
${others(FACTS, CRATES).map((c) => `- [${c.name}](https://github.com/guifami/${c.repo}): ${c.language}, ${c.year}. ${c.about[l]}`).join('\n')}

## ${w.page.education}

${of('education', 'profile')}

## ${w.page.skills}

${GROUPS.map((g) => `- **${w.groups[g]}:** ${SKILLS.filter((s) => s.group === g).map((s) => s.name[l] + (s.level ? ` (${w.skills.levels[s.level - 1].toLowerCase()})` : '')).join(', ')}`).join('\n')}

## ${w.page.music}

${of('music', 'now')}

## ${w.page.contact}

- [LinkedIn](https://www.linkedin.com/in/guilherme-ruiz-da-silva-007005228/)
- [GitHub](https://github.com/guifami)
${(['profile', 'brief', 'cv'] as const).map((page) => `- [${w.page.nav[page]}](${SITE}${PATHS[page][l]})`).join('\n')}
- [JSON Resume](${SITE}${l === 'pt' ? '' : `${l}/`}resume.json)

${w.personal}
`;
}
for (const l of LANGUAGES) put(l === 'pt' ? 'llms.txt' : `${l}/llms.txt`, llms(l));

let total = 0;
for (const file of readdirSync(DIST, { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const { size } = statSync(join(file.parentPath, file.name));
  total += size;
  if (size > 25e6) throw new Error(`${file.name} is too big: ${size}`);
}
if (total > 60e6) throw new Error(`The site is too big: ${total}`);
readFileSync(join(DIST, '404.html'));
console.log(`${(total / 1e6).toFixed(1)} MB`);
