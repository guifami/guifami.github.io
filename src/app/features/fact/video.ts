import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Book } from '../../state/book';

/** A light cover. YouTube only comes after the click, and from its address without cookies. What is somewhere else opens there. */
@Component({
  selector: 'app-video',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <iframe [src]="address()" [title]="title()" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe>
    } @else {
      <a [href]="url() ?? 'https://www.youtube.com/watch?v=' + id()" target="_blank" rel="noopener" (click)="play($event)">
        <span class="reel" aria-hidden="true"></span>
        <span class="sr">{{ book.words().watch }}: </span>{{ title() }}@if (url()) {<span class="sr">, {{ book.words().newTab }}</span>}
      </a>
    }
  `,
  styleUrl: './video.css',
})
export class Video {
  protected readonly book = inject(Book);
  private readonly sanitizer = inject(DomSanitizer);
  readonly id = input<string>();
  readonly url = input<string>();
  readonly title = input.required<string>();
  protected readonly open = signal(false);
  // The id is reviewed by the build: eleven letters, digits, hyphens or underscores.
  protected readonly address = computed(() => this.sanitizer.bypassSecurityTrustResourceUrl(`https://www.youtube-nocookie.com/embed/${encodeURIComponent(this.id() ?? '')}?autoplay=1&rel=0`));
  protected play(event: MouseEvent): void {
    if (this.url() || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    this.open.set(true);
  }
}
