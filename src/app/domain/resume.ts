import { CONTACT } from './contact.ts';
import { type Crate, type Fact, type Language, type Skill, others } from './content.ts';
import { type ResumeBook, jobsOf } from './cv.ts';
import { PATHS, SITE } from './head.ts';
import { CERTIFICATES } from './panels.ts';
import { WORDS } from './words.ts';

/** The résumé in the open format of jsonresume.org, for programs. */
export function exportResume(l: Language, book: ResumeBook, facts: readonly Fact[], skills: readonly Skill[], crates: readonly Crate[]): object {
  const words = WORDS[l];
  const [main] = book.focuses;
  const span = (date: string) => {
    const [startDate, endDate] = date.split('/');
    return { startDate, ...(endDate ? { endDate } : {}) };
  };
  const one = (id: string) => facts.find((f) => f.id === id)!;
  const lines = jobsOf(book, main.id, l);
  return {
    $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
    basics: {
      name: book.contact.name, label: main.headline[l], summary: main.summary[l], url: SITE,
      location: { city: 'São Caetano do Sul', region: 'SP', countryCode: 'BR' },
      profiles: [{ network: 'LinkedIn', username: 'guilherme-ruiz-da-silva-007005228', url: CONTACT.linkedin }, { network: 'GitHub', username: 'guifami', url: CONTACT.github }],
    },
    work: book.jobs.map((job, i) => ({ name: job.company, position: job.title[l], location: job.place[l], ...span(job.date), highlights: lines[i].lines })),
    education: book.studies.map((it) => ({ institution: it.school[l], area: it.title[l], ...span(it.date) })),
    awards: [{ title: one('hacka-dov').title[l], awarder: one('hacka-dov').company, summary: one('hacka-dov').short[l] }],
    certificates: [
      ...['AWS Certified Solutions Architect – Associate', 'AWS Certified Cloud Practitioner'].map((name) => ({ name, issuer: 'Amazon Web Services' })),
      ...CERTIFICATES.filter((c) => c.by === 'itau').map(({ name, date, url }) => ({ name: name[l], date, url, issuer: 'Itaú Unibanco' })),
    ],
    skills: [
      ...skills.filter((s) => s.level).map((s) => ({ name: s.name[l], level: words.skills.levels[s.level! - 1], keywords: [words.groups[s.group!]] })),
      ...[...Map.groupBy(skills.filter((s) => s.group && !s.level), (s) => s.group!)].map(([group, all]) => ({ name: words.groups[group], keywords: all.map((s) => s.name[l]) })),
    ],
    languages: [['Português', 'pt'], ['English', 'en'], ['Español', 'es']].map(([language, id]) => ({ language, fluency: id === 'pt' ? { pt: 'Nativo', en: 'Native', es: 'Nativo' }[l] : { pt: 'Profissional', en: 'Professional', es: 'Profesional' }[l] })),
    projects: [
      ...facts.filter((f) => f.kind === 'project' && f.featured).map((f) => ({ name: f.title[l], description: f.short[l], highlights: [...(f.points?.[l] ?? []), ...(f.detail?.[l] ?? [])], keywords: f.tech ?? [], url: f.site ?? SITE })),
      ...others(facts, crates).map((c) => ({ name: c.name, description: c.about[l], keywords: [c.language, ...c.tech], url: `https://github.com/guifami/${c.repo}` })),
    ],
    interests: [{ name: words.page.music, summary: words.page.musicText }],
    meta: { canonical: `${SITE}${l === 'pt' ? '' : `${l}/`}resume.json`, human: SITE + PATHS.cv[l], lastModified: book.updated },
  };
}
