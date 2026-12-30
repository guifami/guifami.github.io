import { LANGUAGES, type Language, type Words } from './content.ts';

/** The same history, told for three kinds of job. The facts never change: only which ones come first. */
export const FOCUSES = ['tech-lead', 'backend-java', 'ia'] as const;
export type FocusId = (typeof FOCUSES)[number];
const PARTS = ['summary', 'jobs', 'skills', 'projects', 'studies', 'certificates', 'languages'] as const;
type Part = (typeof PARTS)[number];

/** `content/resume.json`: what the page, the PDF, the Word file and the JSON are made from. */
export interface ResumeBook {
  updated: string;
  contact: { name: string; place: Words; email: string; links: readonly string[] };
  files: Words;
  titles: Readonly<Record<Part, Words>>;
  /** Where a résumé has to fit in one page: how many lines each job keeps, and how many groups of skills and certificates. */
  most: Partial<Record<Language, Readonly<Record<string, number>>>>;
  focuses: readonly {
    id: FocusId; file: Words; name: Words; about: Words; headline: Words; summary: Words;
    /** The lines of each job, from the most to the least important for this kind of job. */
    jobs: Readonly<Record<string, readonly string[]>>;
    skills: Readonly<Record<string, readonly string[]>>;
    projects: readonly string[];
  }[];
  jobs: readonly { id: string; company: string; place: Words; date: string; title: Words; lines: Readonly<Record<string, Words>> }[];
  projects: readonly { id: string; name: Words; url: string; text: Words }[];
  studies: readonly { id: string; school: Words; date: string; title: Words }[];
  certificates: readonly Words[];
  languages: Words;
  groups: Readonly<Record<string, Words>>;
  terms: Readonly<Record<string, Words>>;
}

export interface Entry { title: string; when: string; where: readonly string[]; lines: readonly string[] }
/** One résumé, ready for paper: one column, with the titles that every reader of résumés knows, human or not. */
export interface Sheet {
  language: Language;
  focus: FocusId;
  /** In one page, each job says everything about itself in one line. */
  tight: boolean;
  file: string;
  name: string;
  headline: string;
  /** Two lines: where he is and his e-mail, and then the addresses. */
  contact: readonly (readonly { text: string; url?: string }[])[];
  summary: string;
  jobs: readonly Entry[];
  skills: readonly { name: string; text: string }[];
  projects: readonly { name: string; text: string; url: string }[];
  studies: readonly Entry[];
  certificates: readonly string[];
  languages: string;
  titles: Readonly<Record<Part, string>>;
}

const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const NOW: Words = { pt: 'atual', en: 'Present', es: 'actualidad' };
/** Month and year, as the programs that read résumés expect them. */
export function span(date: string, l: Language): string {
  const one = (text: string) => { const [year, month] = text.split('-'); return !year ? NOW[l] : l === 'en' ? `${SHORT[+month - 1]} ${year}` : `${month}/${year}`; };
  const [from, to] = date.split('/');
  return `${one(from)} – ${one(to)}`;
}
/** An address without the part that nobody reads. */
const short = (url: string): string => url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '');
export const fileOf = (book: ResumeBook, focus: FocusId, l: Language): string => book.files[l] + book.focuses.find((f) => f.id === focus)!.file[l];

/** The jobs, from the last to the first, each one with its lines in the order that matters for this kind of job. */
export const jobsOf = (book: ResumeBook, focus: FocusId, l: Language, most?: Readonly<Record<string, number>>): (Entry & { id: string })[] => {
  const cut = book.focuses.find((f) => f.id === focus)!;
  return book.jobs.map((job) => ({ id: job.id, title: job.title[l], when: span(job.date, l), where: [job.company, job.place[l]], lines: cut.jobs[job.id].slice(0, most?.[job.id]).map((id) => job.lines[id][l]) }));
};

export function layOut(book: ResumeBook, focus: FocusId, l: Language): Sheet {
  const cut = book.focuses.find((f) => f.id === focus)!;
  const { contact } = book;
  const most = book.most[l];
  return {
    language: l, focus, tight: !!most, file: fileOf(book, focus, l), name: contact.name, headline: cut.headline[l],
    contact: [[{ text: contact.place[l] }, { text: contact.email, url: `mailto:${contact.email}` }], contact.links.map((url) => ({ text: short(url), url }))],
    summary: cut.summary[l],
    jobs: jobsOf(book, focus, l, most),
    skills: Object.entries(cut.skills).slice(0, most?.['skills']).map(([group, all]) => ({ name: book.groups[group][l], text: all.map((id) => book.terms[id][l]).join(', ') })),
    projects: cut.projects.map((id) => book.projects.find((p) => p.id === id)!).map((p) => ({ name: p.name[l], text: p.text[l], url: p.url })),
    studies: book.studies.map((it) => ({ title: it.title[l], when: span(it.date, l), where: [it.school[l]], lines: [] })),
    certificates: book.certificates.slice(0, most?.['certificates']).map((it) => it[l]),
    languages: book.languages[l],
    titles: Object.fromEntries(PARTS.map((part) => [part, book.titles[part][l]])) as Record<Part, string>,
  };
}

/** Everything that may be wrong with the résumé. An empty list means that it can be printed. */
export function reviewResume(book: ResumeBook): string[] {
  const out: string[] = [];
  const words = (where: string, it: Words | undefined, most = Infinity) => {
    for (const l of LANGUAGES) {
      const text = it?.[l];
      if (text === undefined || (!text.trim() && !where.endsWith('.file'))) { out.push(`${where}: missing in ${l}`); continue; }
      if (text.length > most) out.push(`${where}: ${text.length} letters in ${l}`);
      if (/a confirmar|to be confirmed|por confirmar/i.test(text)) out.push(`${where}: not confirmed`);
    }
  };
  // Dates belong beside the title of a job. In the middle of a text, the programs that read résumés take them for another job.
  const timeless = (where: string, it: Words) => { for (const l of LANGUAGES) if (/\b(19|20)\d\d\b/.test(it[l] ?? '')) out.push(`${where}: a date in ${l}`); };
  if (book.focuses.map((f) => f.id).join() !== FOCUSES.join()) out.push('focuses: not the ones that the page knows');
  for (const focus of book.focuses) {
    for (const part of ['file', 'name', 'about', 'headline', 'summary'] as const) words(`${focus.id}.${part}`, focus[part], part === 'summary' ? 620 : 120);
    timeless(`${focus.id}.summary`, focus.summary);
    for (const job of book.jobs) {
      const lines = focus.jobs[job.id];
      if (!lines?.length) out.push(`${focus.id}: nothing about ${job.id}`);
      for (const line of lines ?? []) if (!job.lines[line]) out.push(`${focus.id}: unknown line ${job.id}.${line}`);
    }
    for (const [group, all] of Object.entries(focus.skills)) {
      if (!book.groups[group]) out.push(`${focus.id}: unknown group ${group}`);
      for (const id of all) if (!book.terms[id]) out.push(`${focus.id}: unknown term ${id}`);
    }
    for (const id of focus.projects) if (!book.projects.some((p) => p.id === id)) out.push(`${focus.id}: unknown project ${id}`);
  }
  for (const job of book.jobs) {
    words(`${job.id}.title`, job.title, 80);
    for (const [id, line] of Object.entries(job.lines)) { words(`${job.id}.${id}`, line, 290); timeless(`${job.id}.${id}`, line); }
  }
  for (const it of book.projects) { words(`${it.id}.name`, it.name); words(`${it.id}.text`, it.text, 320); }
  for (const it of book.studies) { words(`${it.id}.title`, it.title); words(`${it.id}.school`, it.school); }
  book.certificates.forEach((it, i) => words(`certificates.${i}`, it));
  for (const [id, it] of [...Object.entries(book.groups), ...Object.entries(book.terms), ...Object.entries(book.titles)]) words(id, it);
  words('languages', book.languages);
  return out;
}
