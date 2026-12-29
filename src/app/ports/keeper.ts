/** Small things that this browser remembers. Nothing leaves it. */
export abstract class Keeper {
  abstract read(key: string): string | null;
  abstract write(key: string, value: string): void;
  /** Remembered until this tab closes. */
  abstract jot(key: string, value: string): void;
}
