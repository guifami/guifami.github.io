import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CONTACT, LONGEST, writeMail } from '../../domain/contact';
import { Book } from '../../state/book';

/** Three ways to talk to him, and nothing else. The e-mail is written here and goes from the e-mail of the visitor. */
@Component({
  selector: 'app-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let w = book.words();
    @let c = w.contact;
    <h3>{{ c.title }}</h3>
    <p class="doors">
      <a [href]="to.linkedin" target="_blank" rel="noopener me">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h3.500v11H4zM5.750 3.800a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM10 9h3.400v1.600c.600-1 1.800-1.900 3.500-1.900 3.300 0 4.100 2.100 4.100 5V20h-3.500v-5.600c0-1.500-.300-2.700-1.900-2.700s-2.100 1.200-2.100 2.600V20H10z" /></svg>{{ c.linkedin }}<span class="sr">, {{ w.newTab }}</span></a>
      <a [href]="to.github" target="_blank" rel="noopener me">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 7 3.500 12l5 5M15.500 7l5 5-5 5M13.500 5l-3 14" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" /></svg>{{ c.github }}<span class="sr">, {{ w.newTab }}</span></a>
    </p>
    <form (submit)="$event.preventDefault()" aria-labelledby="mail">
      <h4 id="mail">{{ c.mail }}</h4>
      <label><span>{{ c.subject }}</span><input type="text" name="subject" maxlength="150" autocomplete="off" [value]="subject()" (input)="subject.set($any($event.target).value)" /></label>
      <label><span>{{ c.body }}</span><textarea name="body" rows="5" [attr.maxlength]="longest" (input)="body.set($any($event.target).value)"></textarea></label>
      <p class="send">
        <a class="go" [href]="mail().app" (click)="sent.set(true)">{{ c.send }}</a>
        <a [href]="mail().gmail" target="_blank" rel="noopener">{{ c.gmail }}<span class="sr">, {{ w.newTab }}</span></a>
      </p>
      <p class="note" role="status">{{ sent() ? c.opened : c.note }} <a [href]="'mailto:' + to.email">{{ to.email }}</a>.</p>
    </form>
  `,
  styleUrl: './contact.css',
})
export class Contact {
  protected readonly book = inject(Book);
  protected readonly to = CONTACT;
  protected readonly longest = LONGEST;
  protected readonly subject = signal('');
  protected readonly body = signal('');
  protected readonly sent = signal(false);
  protected readonly mail = computed(() => writeMail(this.subject() || this.book.words().contact.topic, this.body()));
}
