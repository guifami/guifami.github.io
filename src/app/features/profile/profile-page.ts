import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT } from '../../domain/contact';
import { type SkillGroup, writeDate } from '../../domain/content';
import { fileOf, jobsOf } from '../../domain/cv';
import { CERTIFICATES } from '../../domain/panels';
import { climb, drawClimb } from '../../domain/profile';
import { FACTS, SKILLS } from '../../generated/content';
import { PROFILE } from '../../generated/profile';
import { RESUME } from '../../generated/resume';
import { Book } from '../../state/book';
import { Bar } from '../bar/bar';
import { Contact } from '../contact/contact';
import { Paper } from '../fact/paper';

const CLIMB = climb(RESUME);
/** A payment that goes through five services, and where it breaks. Where each one starts and ends, in parts of the whole. */
const TRACE = [['portao', 0, 1, 0], ['ordens', 0.06, 0.98, 1], ['limites', 0.1, 0.2, 2], ['saldo', 0.22, 0.34, 2], ['liquidacao', 0.37, 0.96, 2]] as const;

/** The whole story of his work, for who reads instead of playing. */
@Component({
  selector: 'app-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Bar, Contact, Paper],
  templateUrl: './profile-page.html',
  styleUrls: ['../sober.css', './profile-page.css'],
})
export class ProfilePage {
  protected readonly book = inject(Book);
  protected readonly it = PROFILE;
  protected readonly name = RESUME.contact.name;
  protected readonly to = CONTACT;
  protected readonly climb = CLIMB;
  protected readonly line = drawClimb(CLIMB.steps, 1200, 300, 14);
  protected readonly trace = TRACE.map(([id, from, to, deep]) => ({ id, from, to, deep, cause: id === 'liquidacao' }));
  protected readonly pdf = computed(() => `pdf/${fileOf(RESUME, 'tech-lead', this.book.language())}.pdf`);
  protected readonly steps = computed(() => CLIMB.steps.map((step, i) => ({ ...step, level: i, name: this.book.say(PROFILE.steps[step.id]), when: writeDate(RESUME.jobs.find((j) => j.id === step.id)!.date, this.book.language()) })));
  protected readonly results = computed(() => PROFILE.results.map((r) => ({ about: this.book.say(r.about), value: this.book.say(r.value), text: this.book.say(r.text), job: this.book.say(PROFILE.steps[r.job]), company: RESUME.jobs.find((j) => j.id === r.job)!.company })));
  /** What the page already told about the job of today is not told again. */
  protected readonly jobs = computed(() => jobsOf(RESUME, 'tech-lead', this.book.language(), { squad: 4 }).map((job, i) => ({ ...job, when: writeDate(RESUME.jobs[i].date, this.book.language()) })));
  protected readonly skills = computed(() => {
    const { groups, skills, page } = this.book.words();
    const of = (...ids: SkillGroup[]) => SKILLS.filter((s) => ids.includes(s.group!));
    const list = (all: typeof SKILLS) => all.map((s) => this.book.say(s.name)).join(', ');
    return [
      ...[4, 3, 2].map((level) => ({ name: skills.levels[level - 1], text: list(of('linguagens', 'frameworks').filter((s) => s.level === level)) })),
      { name: groups.aws, text: list(of('aws')) },
      { name: page.platform, text: list(of('outras')) },
      { name: groups.observabilidade, text: list(of('observabilidade')) },
      { name: groups.ia, text: list(of('ia')) },
    ];
  });
  protected readonly projects = computed(() => PROFILE.projects.map((id) => FACTS.find((f) => f.id === id)!).map((f) => ({
    id: f.id, title: this.book.say(f.title), short: this.book.say(f.short), detail: this.book.say(f.detail!)[0], site: f.site,
    code: f.repos!.map((r) => ({ name: r.name, url: `https://github.com/guifami/${r.name}`, side: this.book.words().sides[r.side] })),
    tech: SKILLS.filter((s) => f.tech!.includes(s.id)).map((s) => this.book.say(s.name)).slice(0, 7).join(', '),
  })));
  protected readonly studies = computed(() => RESUME.studies.map((it) => {
    const paper = FACTS.find((f) => f.id === it.id)?.certificate;
    return { id: it.id, title: this.book.say(it.title), school: this.book.say(it.school), when: writeDate(it.date, this.book.language()), paper: paper && { ...paper, label: this.book.say(paper.label), alt: this.book.say(paper.alt), note: paper.note ? this.book.say(paper.note) : '' } };
  }));
  protected readonly languages = computed(() => this.book.say(RESUME.languages));
  protected readonly certificates = computed(() => CERTIFICATES.map((c) => ({ name: `${c.by === 'aws' ? 'AWS ' : ''}${this.book.say(c.name)}`, by: c.by === 'aws' ? 'Amazon Web Services' : 'Itaú Unibanco', when: c.date ? writeDate(c.date.slice(0, 7), this.book.language()) : '', url: c.url })));
}
