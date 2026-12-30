import type { SetId } from './journey.ts';

export const LANGUAGES = ['pt', 'en', 'es'] as const;
export type Language = (typeof LANGUAGES)[number];
export type Words<T = string> = Readonly<Record<Language, T>>;

export type Kind = 'music' | 'career' | 'project' | 'now' | 'education' | 'profile' | 'contact';

/** One true thing about Guilherme, with where it comes from. Each one is a file in `content/facts`. */
export interface Fact {
  id: string;
  kind: Kind;
  /** `2013`, `2013-08`, `2013-08-28`, or a period: `2021-03/2022-02`. An open period ends with the bar. */
  date?: string;
  /** Where it is on the way. Without it, the fact only shows up in the text. */
  place?: { set: SetId; x: number };
  /** A quick one, that goes by in a rush. */
  small?: boolean;
  title: Words;
  /** A delivery that fits in one number. The card shows it big, in the place of `short`. */
  metric?: { value: Words; label: Words };
  short: Words;
  /** What there is to see in it, in a few short lines. */
  points?: Words<readonly string[]>;
  detail?: Words<readonly string[]>;
  tech?: readonly string[];
  /** From YouTube, with its `id`, or from the page of who made it, with its address. The first one is always in sight. */
  videos?: readonly { id?: string; url?: string; title: Words }[];
  links?: readonly { url: string; label: Words }[];
  sources: readonly string[];
  company?: string;
  award?: boolean;
  site?: string;
  repos?: readonly Repo[];
  color?: string;
  featured?: boolean;
  /** The paper itself, as a picture that opens over the page. `note` says what is covered in it. */
  certificate?: { image: string; width: number; height: number; label: Words; alt: Words; note?: Words };
  related?: string;
  action?: 'crates' | 'contact';
}
export type Source = Words & { url?: string };
/** Which part of a project a repository is. Not everything is one of the two halves of a site. */
export const SIDES = ['front', 'back', 'full', 'mobile', 'desktop', 'study'] as const;
export type Side = (typeof SIDES)[number];
export interface Repo { name: string; side: Side }
export interface Crate {
  repo: string;
  side: Side;
  name: string;
  language: string;
  year: number;
  tech: readonly string[];
  site?: string;
  about: Words;
  highlight?: boolean;
}
export type SkillGroup = 'linguagens' | 'frameworks' | 'aws' | 'outras' | 'observabilidade' | 'ia';
export type Family = 'mensageria' | 'bancos' | 'containers' | 'infra';
export interface Skill {
  id: string;
  name: Words;
  /** The section where it is shown. Without one, it only helps the search. */
  group?: SkillGroup;
  /** From 1, beginner, to 4, specialist. Given by Guilherme. */
  level?: 1 | 2 | 3 | 4;
  family?: Family;
  /** Of which cloud it is, where the name does not say it. */
  by?: string;
  /** Jobs, deliveries and projects in which it shows up. Counted by the build, never written by hand. */
  uses: readonly { name: Words; fact?: string; url?: string }[];
}

/** For searches: no accents and no capitals. */
export const plain = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const MONTHS: Words<readonly string[]> = {
  pt: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
};
const NOW: Words = { pt: 'hoje', en: 'today', es: 'hoy' };

export function writeDate(date: string, language: Language): string {
  const one = (text: string): string => {
    if (!text) return NOW[language];
    const [year, month, day] = text.split('-');
    if (!month) return year;
    const name = MONTHS[language][+month - 1];
    if (language === 'en') return day ? `${name} ${+day}, ${year}` : `${name} ${year}`;
    return day ? `${+day} ${name} ${year}` : `${name}/${year}`;
  };
  const [from, to] = date.split('/');
  return to === undefined ? one(from) : `${one(from)} – ${one(to)}`;
}

/** Everything that may be wrong with the content. An empty list means that it can be published. */
export function review(facts: readonly Fact[], sources: Readonly<Record<string, Source>>, skills: readonly { id: string }[], crates: readonly Crate[]): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  const known = new Set(skills.map((s) => s.id));
  const words = (where: string, it: Words | undefined, most = Infinity) => {
    for (const language of LANGUAGES) {
      const text = it?.[language]?.trim();
      if (!text) out.push(`${where}: missing in ${language}`);
      else if (text.split(/\s+/).length > most) out.push(`${where}: more than ${most} words in ${language}`);
      if (text && /a confirmar|to be confirmed|por confirmar/i.test(text)) out.push(`${where}: not confirmed`);
    }
  };
  for (const fact of facts) {
    if (ids.has(fact.id)) out.push(`${fact.id}: repeated`);
    ids.add(fact.id);
    words(`${fact.id}.title`, fact.title);
    words(`${fact.id}.short`, fact.short, 25);
    if (fact.metric) { words(`${fact.id}.metric.value`, fact.metric.value, 4); words(`${fact.id}.metric.label`, fact.metric.label, 18); }
    if (fact.detail) for (const language of LANGUAGES) if (fact.detail[language]?.length !== fact.detail.pt.length) out.push(`${fact.id}.detail: not the same in ${language}`);
    if (fact.points) for (const language of LANGUAGES) {
      if (fact.points[language]?.length !== fact.points.pt.length) out.push(`${fact.id}.points: not the same in ${language}`);
      for (const line of fact.points[language] ?? []) if (line.split(/\s+/).length > 12) out.push(`${fact.id}.points: a long line in ${language}`);
    }
    for (const { name, side } of fact.repos ?? []) if (!SIDES.includes(side)) out.push(`${fact.id}: which part is ${name}?`);
    if (!fact.sources.length) out.push(`${fact.id}: no source`);
    for (const source of fact.sources) if (!sources[source]) out.push(`${fact.id}: unknown source ${source}`);
    for (const tech of fact.tech ?? []) if (!known.has(tech)) out.push(`${fact.id}: unknown skill ${tech}`);
    if (fact.date && !/^\d{4}(-\d\d){0,2}(\/(\d{4}(-\d\d){0,2})?)?$/.test(fact.date)) out.push(`${fact.id}: strange date ${fact.date}`);
    for (const { id, url } of fact.videos ?? []) if (id ? url || !/^[\w-]{11}$/.test(id) : !/^https:\/\//.test(url ?? '')) out.push(`${fact.id}: strange video ${id ?? url}`);
    for (const url of [fact.site, ...(fact.links ?? []).map((l) => l.url)]) if (url && !/^https?:\/\//.test(url)) out.push(`${fact.id}: strange address ${url}`);
  }
  for (const fact of facts) if (fact.related && !ids.has(fact.related)) out.push(`${fact.id}: unknown fact ${fact.related}`);
  for (const crate of crates) {
    words(`${crate.repo}.about`, crate.about);
    if (!SIDES.includes(crate.side)) out.push(`${crate.repo}: which part is it?`);
    for (const tech of crate.tech) if (!known.has(tech)) out.push(`${crate.repo}: unknown skill ${tech}`);
  }
  return out;
}

/** The repositories that do not have a card of their own. */
export const others = (facts: readonly Fact[], crates: readonly Crate[]): Crate[] => {
  const shown = new Set(facts.flatMap((f) => (f.repos ?? []).map((r) => r.name)));
  return crates.filter((c) => !shown.has(c.repo));
};

export function countUses(skills: readonly Omit<Skill, 'uses'>[], facts: readonly Fact[], crates: readonly Crate[]): Skill[] {
  return skills
    .map((skill) => ({
      ...skill,
      uses: [
        ...facts.filter((f) => f.tech?.includes(skill.id)).map((f) => ({ name: f.title, fact: f.id })),
        ...others(facts, crates).filter((c) => c.tech.includes(skill.id)).map((c) => ({ name: { pt: c.name, en: c.name, es: c.name }, url: `https://github.com/guifami/${c.repo}` })),
      ],
    }))
    .filter((skill) => skill.group || skill.uses.length > 0);
}
