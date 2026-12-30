import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CONTACT } from '../../domain/contact';
import { fileOf } from '../../domain/cv';
import { PROFILE } from '../../generated/profile';
import { RESUME } from '../../generated/resume';
import { Book } from '../../state/book';
import { Bar } from '../bar/bar';

/** Thirty seconds, for who has no more than that: who he is, what he did, and where to go from here. */
@Component({
  selector: 'app-brief',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Bar],
  templateUrl: './brief-page.html',
  styleUrls: ['../sober.css', './brief-page.css'],
})
export class BriefPage {
  protected readonly book = inject(Book);
  protected readonly name = RESUME.contact.name;
  protected readonly brief = PROFILE.brief;
  protected readonly to = CONTACT;
  protected readonly pdf = computed(() => `pdf/${fileOf(RESUME, 'tech-lead', this.book.language())}.pdf`);
}
