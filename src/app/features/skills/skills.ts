import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import type { Skill } from '../../domain/content';
import { CERTIFICATES, GROUPS } from '../../domain/panels';
import { SKILLS } from '../../generated/content';
import { Book } from '../../state/book';

/** The skills by section, each one with its icon. Languages and frameworks have a level, written and drawn. */
@Component({
  selector: 'app-skills',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.live]': '!!here()' },
  template: `
    @let w = book.words();
    @for (group of groups; track group.id) {
      <section [class.away]="here() && here() !== group.id">
        <h3>{{ w.groups[group.id] }}</h3>
        <ul class="stack" [class.two]="group.skills.length > 6">
          @for (skill of group.skills; track skill.id) {
            <li [id]="'skill-' + skill.id" [class.lit]="lit() === skill.id">
              <svg class="icon" aria-hidden="true"><use [attr.href]="'images/tech.svg#' + skill.id" /></svg>
              <b>{{ book.say(skill.name) }}</b>
              @if (skill.level) {
                <span class="meter" aria-hidden="true">@for (n of [1, 2, 3, 4]; track n) {<i [class.on]="n <= skill.level"></i>}</span>
                <span class="more">{{ w.skills.levels[skill.level - 1] }}</span>
              } @else if (skill.family || skill.by) {<span class="more">{{ skill.family ? w.families[skill.family] : skill.by }}</span>}
            </li>
          }
        </ul>
        @if (here() === group.id && proofs().length) {
          <p class="used">{{ w.skills.used }}: @for (it of proofs(); track it.fact; let last = $last) {<a [href]="'#' + it.fact" (click)="$event.preventDefault(); go.emit(it.fact!)">{{ book.say(it.name) }}</a>{{ last ? '' : ', ' }}}</p>
        }
        @if (group.id === 'aws') {
          @if (here()) {
            <div class="proofs">
              <h4>{{ w.skills.certificate }}</h4>
              <ul>@for (it of aws; track it.badge) {<li><img [src]="it.badge" [alt]="book.say(it.name)" [title]="book.say(it.name)" width="600" height="600" loading="lazy" decoding="async" /></li>}</ul>
            </div>
          } @else {
            <ul class="certificates">
              @for (it of aws; track it.badge) {
                <li><img [src]="it.badge" alt="" width="600" height="600" loading="lazy" decoding="async" /><p><b>{{ book.say(it.name) }}</b> <small>{{ w.skills.certificate }}</small></p></li>
              }
            </ul>
          }
        }
        @if (group.id === 'outras') {
          @if (here()) {
            <!-- In the game the badge is the link, and says its name only to who listens to the page. -->
            <div class="proofs">
              <h4>{{ w.skills.itau }}</h4>
              <ul>
                @for (it of itau; track it.badge) {
                  <li><a [href]="it.url" [title]="book.say(it.name)" target="_blank" rel="noopener"><img [src]="it.badge" alt="" width="600" height="600" loading="lazy" decoding="async" /><span class="sr">{{ book.say(it.name) }}, {{ it.date!.slice(0, 4) }}, {{ w.newTab }}</span></a></li>
                }
              </ul>
            </div>
          } @else {
            <h4>{{ w.skills.itau }}</h4>
            <ul class="certificates three">
              @for (it of itau; track it.badge) {
                <li><img [src]="it.badge" alt="" width="600" height="600" loading="lazy" decoding="async" /><p><a [href]="it.url" target="_blank" rel="noopener"><b>{{ book.say(it.name) }}</b><span class="sr">, {{ w.newTab }}</span></a> <small>{{ it.date!.slice(0, 4) }}</small></p></li>
              }
            </ul>
          }
        }
      </section>
    }
  `,
  styleUrl: './skills.css',
})
export class Skills {
  protected readonly book = inject(Book);
  readonly lit = input<string | null>(null);
  /** To the fact where a skill was used. */
  readonly go = output<string>();
  protected readonly aws = CERTIFICATES.filter((c) => c.by === 'aws');
  protected readonly itau = CERTIFICATES.filter((c) => c.by === 'itau');
  protected readonly groups = GROUPS.map((id) => ({ id, skills: SKILLS.filter((s) => s.group === id).toSorted((a, b) => (b.level ?? 0) - (a.level ?? 0)) }));
  private readonly skill = computed<Skill | undefined>(() => SKILLS.find((s) => s.id === this.lit()));
  /** In the game, only the section where the visitor is. The others stay for who listens to the page. */
  protected readonly here = computed(() => this.skill()?.group ?? null);
  /** Where the skill that is lit was used, of what the page tells. */
  protected readonly proofs = computed(() => (this.skill()?.uses ?? []).filter((u) => u.fact).slice(0, 3));
}
