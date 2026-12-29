/** Both live in the first script of the page, because they also have to work when no other script arrives. */
type Window_ = { plugadoFresh?: () => boolean; plugadoStuck?: () => void };

/** Brings a new copy of the page. False when that was already tried and did not help. */
export const freshen = (): boolean => (globalThis as Window_).plugadoFresh?.() ?? false;
export const stuck = (): void => (globalThis as Window_).plugadoStuck?.();
/** The game is on the screen, so the next problem deserves a new copy too. */
export function settled(): void {
  try {
    sessionStorage.removeItem('plugado.fresh');
  } catch {
    // Without memory, there was no second try to forget.
  }
}
