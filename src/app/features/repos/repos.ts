import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import type { Repo } from '../../domain/content';
import { Book } from '../../state/book';

/** The repositories of a project, one in each line, and which part of it each one is. */
@Component({
  selector: 'app-repos',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let w = book.words();
    <ul>
      @for (it of repos(); track it.name) {
        <li>
          <span class="side" [class]="it.side">{{ w.sides[it.side] }}</span>
          <a [href]="'https://github.com/guifami/' + it.name" target="_blank" rel="noopener">{{ it.name }}<span class="sr"> ({{ w.codeOf }} {{ of() }}, {{ w.newTab }})</span></a>
        </li>
      }
    </ul>
  `,
  styleUrl: './repos.css',
})
export class Repos {
  readonly repos = input.required<readonly Repo[]>();
  /** The name of the project, for who does not see the card around. */
  readonly of = input.required<string>();
  protected readonly book = inject(Book);
}
