import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LANGUAGES } from '../../domain/content';
import { FOCUSES, type FocusId, fileOf, layOut } from '../../domain/cv';
import { linkTo } from '../../domain/head';
import { RESUME } from '../../generated/resume';
import { Book } from '../../state/book';
import { Bar } from '../bar/bar';

const NAMES = { pt: 'Português', en: 'English', es: 'Español' } as const;

/** The résumé in three versions, to download, and the page of the chosen one to read before that. */
@Component({
  selector: 'app-cv',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Bar],
  templateUrl: './cv-page.html',
  styleUrls: ['../sober.css', './cv-page.css'],
})
export class CvPage {
  protected readonly book = inject(Book);
  protected readonly chosen = signal<FocusId>('tech-lead');
  protected readonly sheet = computed(() => layOut(RESUME, this.chosen(), this.book.language()));
  protected readonly versions = computed(() => RESUME.focuses.map((it) => {
    const file = fileOf(RESUME, it.id, this.book.language());
    return { id: it.id, name: this.book.say(it.name), about: this.book.say(it.about), files: [{ kind: 'PDF', url: `pdf/${file}.pdf` }, { kind: 'Word', url: `word/${file}.docx` }] };
  }));
  protected readonly others = computed(() => LANGUAGES.filter((l) => l !== this.book.language()).map((id) => ({ id, name: NAMES[id], path: linkTo('cv', id) })));

  constructor() {
    inject(ActivatedRoute).fragment.subscribe((id) => FOCUSES.includes(id as FocusId) && this.chosen.set(id as FocusId));
  }
}
