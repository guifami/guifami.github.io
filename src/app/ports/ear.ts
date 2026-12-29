import type { EarFile, Heard } from '../domain/ear';

/** Whoever understands what a question is about. */
export abstract class Listener {
  abstract wake(): Promise<EarFile>;
  abstract hear(text: string): Promise<Heard>;
}
/** A model that some browsers already have. It writes freely, so its answers always come with a warning. */
export abstract class Talker {
  abstract ready(language: string): Promise<boolean>;
  abstract talk(question: string, facts: string, language: string): Promise<string>;
}
