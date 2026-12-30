import { ChangeDetectionStrategy, Component, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Book } from '../../state/book';

/** A certificate. The button opens it over the page; without a script, it is only a link to the picture. */
@Component({
  selector: 'app-paper',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="open" [href]="image()" target="_blank" rel="noopener" aria-haspopup="dialog" (click)="show($event)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v12h-6v5l-2.500-1.600L10 21v-5H3zM6 7.200v1.600h12V7.200zm0 3.600v1.600h8v-1.600z" /></svg>{{ label() }}
    </a>
    <dialog #sheet [attr.aria-label]="label()" (click)="outside($event)" (close)="open.set(false)">
      @if (open()) {
        <img [src]="image()" [alt]="alt()" [width]="width()" [height]="height()" />
        <p>{{ note() }} <button type="button" (click)="sheet.close()">{{ book.words().close }}</button></p>
      }
    </dialog>
  `,
  styles: `
    :host { display: block; margin-top: 0.8rem; }
    .open { display: inline-flex; align-items: center; gap: 0.55rem; min-height: var(--door-high, 2.75rem); padding: 0 var(--door-side, 1rem); border-radius: 0.5rem; background: var(--door, #0b2536); color: var(--door-ink, #f4f8f9); font-weight: 700; text-decoration: var(--door-line, none); text-underline-offset: 0.24em; }
    .open:hover { background: var(--door-on, #17405a); }
    svg { display: var(--door-icon, block); width: 1.4rem; height: 1.4rem; fill: currentColor; flex: none; }
    dialog { width: min(68rem, calc(100vw - 2rem)); max-width: none; max-height: calc(100dvh - 2rem); padding: clamp(0.6rem, 2vw, 1.2rem); border: 0; border-radius: 0.8rem; background: #f4f8f9; color: #10293a; box-shadow: 0 1.5rem 4rem rgb(4 18 30 / 0.6); }
    dialog::backdrop { background: rgb(4 18 30 / 0.78); }
    img { display: block; width: 100%; height: auto; max-height: calc(100dvh - 7.5rem); object-fit: contain; background: #fff; }
    p { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin: 0.7rem 0 0; font-size: 0.95rem; line-height: 1.35; }
    button { flex: none; margin-left: auto; min-height: 2.75rem; padding: 0 1.2rem; border: 0; border-radius: 0.5rem; background: #0b2536; color: #f4f8f9; font-weight: 700; cursor: pointer; }
    @media print { :host { display: none; } }
  `,
})
export class Paper {
  protected readonly book = inject(Book);
  readonly image = input.required<string>();
  readonly width = input.required<number>();
  readonly height = input.required<number>();
  readonly label = input.required<string>();
  readonly alt = input.required<string>();
  readonly note = input('');
  protected readonly open = signal(false);
  private readonly sheet = viewChild.required<ElementRef<HTMLDialogElement>>('sheet');
  protected show(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    this.open.set(true);
    this.sheet().nativeElement.showModal();
  }
  protected outside(event: MouseEvent): void {
    if (event.target === this.sheet().nativeElement) this.sheet().nativeElement.close();
  }
}
