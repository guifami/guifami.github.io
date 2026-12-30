import { LANGUAGES, type Language, type Words } from './content.ts';
import type { ResumeBook } from './cv.ts';

/** A result, with the words that keep it honest: "about", "from", "over". */
export interface Figure { about: Words; value: Words; text: Words }

/** The pages to read, in `content/profile.json`. What is also in the résumé comes from there, and is written only once. */
export interface Profile {
  /** The page of thirty seconds. */
  brief: { role: Words; results: readonly Figure[]; rows: readonly { label: Words; text: Words }[] };
  statement: Words;
  intro: Words;
  /** The short name of each job, for the line that climbs. */
  steps: Readonly<Record<string, Words>>;
  results: readonly (Figure & { job: string })[];
  case: { title: Words; text: Words; steps: Words<readonly string[]>; outcome: Words; figure: Words; cause: Words; fix: Words; play: Words };
  team: { title: Words; text: Words; people: readonly { count: number; name: string; text: Words }[]; deliveries: readonly { name: Words; text: Words }[] };
  projects: readonly string[];
  story: { title: Words; text: Words; alt: Words; lines: readonly { when: string; text: Words; link?: { url: string; label: Words } }[] };
  game: { title: Words; text: Words; go: Words; alt: Words };
}

/** As many words as somebody reads in about half a minute. */
export const HALF_MINUTE = 135;
export const briefWords = ({ brief }: Profile, name: string, l: Language): number =>
  [name, brief.role[l], ...brief.results.flatMap((r) => [r.about[l], r.value[l], r.text[l]]), ...brief.rows.flatMap((r) => [r.label[l], r.text[l]])].join(' ').split(/\s+/).length;

/** The month in which a period starts, counted from the year zero. */
const month = (date: string): number => { const [year, m] = date.split('/')[0].split('-').map(Number); return year * 12 + m - 1; };
export interface Step { id: string; company: string; from: number; to: number }
export interface Climb { steps: readonly Step[]; companies: readonly { name: string; from: number; to: number }[]; years: readonly { year: number; at: number }[]; months: number }

/** The career as a line that climbs, from the first job until the last review of the résumé. The places go from 0 to 1. */
export function climb({ jobs, updated }: Pick<ResumeBook, 'jobs' | 'updated'>): Climb {
  const order = jobs.toSorted((a, b) => a.date.localeCompare(b.date));
  const starts = order.map((job) => month(job.date));
  const [first, last] = [starts[0], month(updated) + 1];
  const at = (m: number) => (m - first) / (last - first);
  const steps = order.map((job, i) => ({ id: job.id, company: job.company, from: at(starts[i]), to: at(starts[i + 1] ?? last) }));
  const names = [...new Set(steps.map((s) => s.company))];
  const years = Array.from({ length: Math.ceil(last / 12) }, (_, year) => year).filter((year) => year * 12 > first && year * 12 < last);
  return {
    steps,
    companies: names.map((name) => { const own = steps.filter((s) => s.company === name); return { name, from: own[0].from, to: own.at(-1)!.to }; }),
    years: years.map((year) => ({ year, at: at(year * 12) })),
    months: starts.at(-1)! - first,
  };
}

/** The same line as a path, with soft corners. Each job is one step higher than the one before. */
export function drawClimb(steps: readonly Step[], wide: number, high: number, round: number): string {
  const y = (i: number, more = 0) => +(high - (high * i) / (steps.length - 1) + more).toFixed(1);
  const x = (at: number, more = 0) => +(at * wide + more).toFixed(1);
  return steps.map(({ from, to }, i) => (i ? `V${y(i, round)}Q${x(from)} ${y(i)} ${x(from, round)} ${y(i)}` : `M0 ${y(0)}`) + (i < steps.length - 1 ? `H${x(to, -round)}Q${x(to)} ${y(i)} ${x(to)} ${y(i, -round)}` : `H${x(to)}`)).join('');
}

/** What is wrong with it. An empty list means that it can be published. */
export function reviewProfile(profile: Profile, book: ResumeBook, facts: readonly { id: string }[]): string[] {
  const out: string[] = [];
  const look = (it: unknown, where: string): void => {
    if (!it || typeof it !== 'object') return;
    if ('pt' in it) {
      const words = it as Words<string | readonly string[]>;
      for (const l of LANGUAGES) {
        if (!words[l]?.length) out.push(`${where}: missing in ${l}`);
        else if (Array.isArray(words.pt) && words[l].length !== words.pt.length) out.push(`${where}: not the same in ${l}`);
        if (/a confirmar|to be confirmed|por confirmar/i.test(String(words[l]))) out.push(`${where}: not confirmed`);
      }
    } else for (const [key, value] of Object.entries(it)) look(value, `${where}.${key}`);
  };
  look(profile, 'profile');
  const jobs = new Set(book.jobs.map((j) => j.id));
  for (const id of [...Object.keys(profile.steps), ...profile.results.map((r) => r.job)]) if (!jobs.has(id)) out.push(`profile: unknown job ${id}`);
  for (const id of jobs) if (!profile.steps[id]) out.push(`profile.steps: ${id} has no name`);
  for (const id of profile.projects) if (!facts.some((f) => f.id === id)) out.push(`profile.projects: unknown ${id}`);
  for (const l of LANGUAGES) {
    const words = briefWords(profile, book.contact.name, l);
    if (words > HALF_MINUTE) out.push(`profile.brief: ${words} words in ${l} are more than thirty seconds`);
  }
  return out;
}
