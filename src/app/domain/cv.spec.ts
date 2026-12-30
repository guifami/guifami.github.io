import { FACTS } from '../generated/content';
import { PROFILE } from '../generated/profile';
import { RESUME } from '../generated/resume';
import { LANGUAGES } from './content';
import { FOCUSES, fileOf, layOut, reviewResume, span } from './cv';
import { climb, drawClimb, reviewProfile } from './profile';

const SHEETS = LANGUAGES.flatMap((l) => FOCUSES.map((focus) => layOut(RESUME, focus, l)));

describe('résumé', () => {
  it('has nothing wrong in what goes to the paper', () => expect(reviewResume(RESUME)).toEqual([]));
  it('complains about a line that does not exist, a missing language and a date in the middle of a text', () => {
    const [focus, ...rest] = RESUME.focuses;
    const [id, lines] = Object.entries(focus.jobs)[0];
    const bad = { ...RESUME, focuses: [{ ...focus, summary: { ...focus.summary, pt: 'Desde 2021.', es: '' }, jobs: { ...focus.jobs, [id]: [...lines, 'nada'] } }, ...rest] };
    const found = reviewResume(bad).join('\n');
    for (const part of [`unknown line ${id}.nada`, 'summary: missing in es', 'summary: a date in pt']) expect(found).toContain(part);
  });
  it('tells every version from the last job to the first, with months, and each file has its own name', () => {
    expect(new Set(SHEETS.map((s) => s.file)).size).toBe(9);
    for (const sheet of SHEETS) {
      expect(sheet.file).toBe(fileOf(RESUME, sheet.focus, sheet.language));
      expect(sheet.jobs.map((j) => j.when)).toEqual(RESUME.jobs.map((j) => span(j.date, sheet.language)));
      for (const job of sheet.jobs) { expect(job.when).toMatch(/^(\d\d\/\d{4}|[A-Z][a-z]{2} \d{4}) – (\d\d\/\d{4}|[A-Z][a-z]{2} \d{4}|atual|Present|actualidad)$/); expect(job.lines.length, `${sheet.file}, ${job.title}`).toBeGreaterThan(0); }
      expect(sheet.contact.flat().map((c) => c.text)).toContain('github.com/guifami');
    }
  });
  it('never has a telephone, an age or an address', () => {
    for (const sheet of SHEETS) expect(JSON.stringify(sheet), sheet.file).not.toMatch(/\(?\b\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b|\b\d{2} (anos|years old|años)\b|\b(rua|avenida|street|calle|cep)\b/i);
  });
  it('writes the months as the programs that read résumés expect them', () => {
    expect(span('2021-08/2022-06', 'en')).toBe('Aug 2021 – Jun 2022');
    expect(span('2025-10/', 'pt')).toBe('10/2025 – atual');
    expect(span('2025-10/', 'es')).toBe('10/2025 – actualidad');
  });
});

describe('profile', () => {
  it('has nothing wrong, and its first page fits in half a minute', () => expect(reviewProfile(PROFILE, RESUME, FACTS)).toEqual([]));
  it('says as many months as the dates of the jobs have', () => {
    const { months, steps, companies } = climb(RESUME);
    expect(months).toBe(55);
    expect(PROFILE.statement.pt).toContain('quatro anos e sete meses');
    expect([steps[0].from, steps.at(-1)!.to]).toEqual([0, 1]);
    for (const [i, step] of steps.entries()) if (i) expect(step.from).toBe(steps[i - 1].to);
    expect(companies.at(-1)!.to).toBe(1);
  });
  it('draws the career as a line that only goes up', () => {
    const heights = [...drawClimb(climb(RESUME).steps, 1000, 300, 10).matchAll(/V([\d.]+)/g)].map((m) => +m[1]);
    expect(heights).toHaveLength(RESUME.jobs.length - 1);
    expect(heights).toEqual(heights.toSorted((a, b) => b - a));
  });
});
