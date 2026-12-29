import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, inject, output, signal, viewChild } from '@angular/core';
import type { Fact } from '../../domain/content';
import { type Reply, reply } from '../../domain/dog';
import { FACTS, SKILLS, SOURCES } from '../../generated/content';
import { SAYINGS } from '../../generated/dog';
import { BrowserTalker } from '../../infrastructure/browser-talker';
import { WorkerListener } from '../../infrastructure/worker-listener';
import { Listener, Talker } from '../../ports/ear';
import { Book } from '../../state/book';

/** Ask the Cão. Loaded only when somebody calls. Everything that is typed is shown as text, and never leaves the page. */
@Component({
  selector: 'app-dog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: Listener, useClass: WorkerListener }, { provide: Talker, useClass: BrowserTalker }],
  templateUrl: './dog.html',
  styleUrl: './dog.css',
  host: { role: 'dialog', '[attr.aria-label]': 'book.words().dog.title', '(keydown.escape)': 'shut.emit()' },
})
export class Dog {
  protected readonly book = inject(Book);
  private readonly listener = inject(Listener);
  private readonly talker = inject(Talker);
  readonly shut = output<void>();
  /** The id of a fact, a skill or a phase to run to. */
  readonly run = output<string>();
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');
  protected readonly asked = signal('');
  protected readonly said = signal<Reply | null>(null);
  protected readonly free = signal('');
  protected readonly state = signal<'idle' | 'thinking' | 'failed'>('idle');
  protected readonly canTalk = signal(false);
  protected readonly loose = signal(false);
  protected readonly grade = signal<{ right: number; total: number } | null>(null);

  constructor() {
    afterNextRender(async () => {
      this.box().nativeElement.focus();
      this.talker.ready(this.book.language()).then((yes) => this.canTalk.set(yes));
      try {
        this.grade.set((await this.listener.wake()).exam);
      } catch {
        this.state.set('failed');
      }
    });
  }

  protected source(id: string): { name: string; url?: string } {
    return { name: this.book.say(SOURCES[id]), url: SOURCES[id].url };
  }
  protected send(event: Event): void {
    event.preventDefault();
    this.ask(this.box().nativeElement.value);
    this.box().nativeElement.value = '';
  }
  protected async ask(question: string): Promise<void> {
    const text = question.trim();
    if (!text) return;
    this.asked.set(text);
    this.said.set(null);
    this.free.set('');
    this.state.set('thinking');
    try {
      const [heard, file] = [await this.listener.hear(text), await this.listener.wake()];
      const answer = reply(text, heard, file.sure, SAYINGS, FACTS, SKILLS);
      if (this.loose()) {
        const facts = FACTS.map((f) => `- ${this.book.say(f.title)}${f.date ? ` (${f.date})` : ''}: ${this.book.say(f.short)}`).join('\n');
        this.free.set(await this.talker.talk(text, facts, this.book.language()));
      }
      this.said.set(answer);
      this.state.set('idle');
      if (answer.go && answer.goal) this.run.emit(answer.goal);
    } catch {
      this.state.set('failed');
    }
  }
  protected about(fact: Fact): void {
    const saying = SAYINGS.find((s) => s.fact === fact.id)!;
    this.said.set({ text: saying.answer, sources: saying.sources, goal: saying.fact, go: false, maybe: [] });
  }
}
