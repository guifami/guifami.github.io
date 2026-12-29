import { DOCUMENT, Injectable, inject } from '@angular/core';
import type { EarFile, Heard } from '../domain/ear';
import { Listener } from '../ports/ear';

/** The network runs in a worker, away from the drawing, and only downloads when the Cão is called. */
@Injectable()
export class WorkerListener extends Listener {
  private readonly base = inject(DOCUMENT).baseURI;
  private worker?: Worker;
  private awake?: Promise<EarFile>;
  private count = 0;
  private readonly waiting = new Map<number, { resolve: (value: never) => void; reject: (reason: Error) => void }>();

  wake(): Promise<EarFile> {
    return (this.awake ??= this.ask<EarFile>({ base: this.base }).catch((error) => {
      this.awake = undefined;
      throw error;
    }));
  }
  async hear(text: string): Promise<Heard> {
    await this.wake();
    return this.ask<Heard>({ text });
  }
  private ask<T>(message: { base?: string; text?: string }): Promise<T> {
    if (!this.worker) {
      this.worker = new Worker(new URL('./ear.worker', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }: MessageEvent<{ id: number; value?: never; error?: string }>) => {
        const wait = this.waiting.get(data.id);
        this.waiting.delete(data.id);
        if (data.error) wait?.reject(new Error(data.error));
        else wait?.resolve(data.value!);
      };
      this.worker.onerror = () => {
        for (const wait of this.waiting.values()) wait.reject(new Error('The worker did not start'));
        this.waiting.clear();
        this.worker = undefined;
      };
    }
    const id = ++this.count;
    return new Promise<T>((resolve, reject) => {
      this.waiting.set(id, { resolve, reject });
      this.worker!.postMessage({ id, ...message });
    });
  }
}
