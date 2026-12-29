import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { brandOf } from '../../domain/brands';
import { LANGUAGES, writeDate } from '../../domain/content';
import { PATHS } from '../../domain/head';
import { SITE } from '../../domain/head';
import { BELONGS, PROJECTS } from '../../domain/resume';
import { FACTS } from '../../generated/content';
import { Book } from '../../state/book';
import { Brand } from '../brand/brand';
import { Skills } from '../skills/skills';
import { Repos } from '../repos/repos';
import { Vacancy } from '../vacancy/vacancy';

/** Thirty seconds: role, results, projects, education and contact. No 3D, and ready for paper. */
@Component({
  selector: 'app-resume',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Brand, Skills, Vacancy, Repos],
  templateUrl: './resume-page.html',
  styleUrl: './resume-page.css',
})
export class ResumePage {
  protected readonly book = inject(Book);
  private readonly document = inject(DOCUMENT);
  protected readonly languages = LANGUAGES.map((id) => ({ id, path: '/' + PATHS.resume[id].replace(/\/$/, ''), name: { pt: 'Português', en: 'English', es: 'Español' }[id] }));
  protected readonly site = SITE;
  protected readonly projects = PROJECTS.map((id) => FACTS.find((f) => f.id === id)!);
  protected readonly jobs = computed(() => {
    const career = FACTS.filter((f) => f.kind === 'career');
    const start = (date = '') => date.split('/')[0];
    return ['Bradesco', 'Itaú Unibanco'].map((company) => {
      const all = career.filter((f) => f.company === company);
      const roles = all.filter((f) => f.date && f.id !== 'incidente').toSorted((a, b) => start(b.date).localeCompare(start(a.date)));
      return { company, brand: brandOf({ id: '', company }), roles: roles.map((role) => ({ ...role, when: writeDate(role.date!, this.book.language()), more: all.filter((f) => BELONGS[f.id] === role.id) })) };
    });
  });
  protected readonly studies = computed(() => FACTS.filter((f) => f.kind === 'education' || f.id === 'idiomas').toSorted((a, b) => (b.date ?? '0').localeCompare(a.date ?? '0')).map((f) => ({ ...f, brand: brandOf(f), when: f.date ? writeDate(f.date, this.book.language()) : '' })));
  protected print(): void {
    this.document.defaultView?.print();
  }
}
