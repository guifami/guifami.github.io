import { type Crate, type Fact, type Language, type Skill, others } from './content.ts';
import { PATHS, SITE } from './head.ts';
import { CERTIFICATES } from './panels.ts';
import { WORDS } from './words.ts';

/** Results that belong to a job but have a place of their own in the game. */
export const BELONGS: Readonly<Record<string, string>> = { 'hacka-dov': 'aprendiz', workshops: 'junior', observabilidade: 'pleno', 'pix-automatico': 'squad', med: 'squad', limites: 'squad', apostas: 'squad', incidente: 'squad' };
export const PROJECTS = ['portfolio', 'quebre-minha-producao', 'desmonte-uma-ia', 'banco-plenilunio'] as const;

/** The résumé in the open format of jsonresume.org, for programs. */
export function exportResume(l: Language, facts: readonly Fact[], skills: readonly Skill[], crates: readonly Crate[]): object {
  const words = WORDS[l];
  const span = (date = '') => {
    const [startDate, endDate] = date.split('/');
    return { ...(startDate ? { startDate } : {}), ...(endDate ? { endDate } : {}) };
  };
  const one = (id: string) => facts.find((f) => f.id === id)!;
  const jobs = facts.filter((f) => f.kind === 'career' && f.date && !BELONGS[f.id]).sort((a, b) => b.date!.localeCompare(a.date!));
  const say = (f: Fact) => `${f.title[l]}. ${f.short[l]}`;
  return {
    $schema: 'https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json',
    basics: {
      name: 'Guilherme Ruiz da Silva', label: words.role, summary: words.pitch, url: SITE,
      location: { city: 'São Caetano do Sul', region: 'SP', countryCode: 'BR' },
      profiles: [{ network: 'LinkedIn', username: 'guilherme-ruiz-da-silva-007005228', url: 'https://www.linkedin.com/in/guilherme-ruiz-da-silva-007005228/' }, { network: 'GitHub', username: 'guifami', url: 'https://github.com/guifami' }],
    },
    work: jobs.map((job) => ({ name: job.company, position: job.title[l], ...span(job.date), summary: job.short[l], highlights: [...(job.detail?.[l] ?? []), ...facts.filter((f) => BELONGS[f.id] === job.id).map(say)] })),
    education: ['insper', 'mit', 'uscs'].map(one).map((f) => ({ institution: { insper: 'Insper', mit: 'MIT Professional Education', uscs: 'Universidade Municipal de São Caetano do Sul' }[f.id], area: f.id === 'uscs' ? { pt: 'Ciência da Computação', en: 'Computer Science', es: 'Ciencias de la Computación' }[l] : f.id === 'mit' ? 'Leadership & Innovation' : { pt: 'Transformação Digital', en: 'Digital Transformation', es: 'Transformación Digital' }[l], ...span(f.date) })),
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
    meta: { canonical: `${SITE}${l === 'pt' ? '' : `${l}/`}resume.json`, human: SITE + PATHS.resume[l] },
  };
}
