// node studio/finish.ts: what the site still needs after `ng build`, for search engines, agents and lost visitors.
import { copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Language, LANGUAGES, others, writeDate } from '../src/app/domain/content.ts';
import { PATHS, SITE } from '../src/app/domain/head.ts';
import { GROUPS } from '../src/app/domain/panels.ts';
import { exportResume } from '../src/app/domain/resume.ts';
import { WORDS } from '../src/app/domain/words.ts';
import { CRATES, FACTS, SKILLS, SOURCES } from '../src/app/generated/content.ts';

const DIST = fileURLToPath(new URL('../dist/plugado/browser/', import.meta.url));
const put = (path: string, text: string) => writeFileSync(join(DIST, path), text);

// GitHub Pages only looks for this name.
copyFileSync(join(DIST, '404/index.html'), join(DIST, '404.html'));
rmSync(join(DIST, '404'), { recursive: true });

const pages = [PATHS.game, PATHS.resume].flatMap((page) => LANGUAGES.map((l) => `  <url>
    <loc>${SITE}${page[l]}</loc>
${LANGUAGES.map((o) => `    <xhtml:link rel="alternate" hreflang="${WORDS[o].lang}" href="${SITE}${page[o]}"/>`).join('\n')}
  </url>`));
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pages.join('\n')}\n</urlset>\n`);
put('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);

for (const l of LANGUAGES) {
  const folder = l === 'pt' ? '' : `${l}/`;
  mkdirSync(join(DIST, folder), { recursive: true });
  put(`${folder}resume.json`, `${JSON.stringify(exportResume(l, FACTS, SKILLS, CRATES), null, 2)}\n`);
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

${w.meta.about}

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
- [${w.page.title}](${SITE}${PATHS.resume[l]})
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
