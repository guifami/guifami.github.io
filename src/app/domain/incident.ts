/** The boss. Nobody loses: every way in leads to the same cause, and only the visitor approves the fix. */
export const TRAIL = ['portao', 'ordens', 'limites', 'saldo', 'liquidacao'] as const;
export type Service = (typeof TRAIL)[number];
export const CAUSE: Service = 'saldo';
export const STARTS = ['entrada', 'recente', 'lento'] as const;
export type Start = (typeof STARTS)[number];

/** The services that the AI reads, in order, for each place where the visitor told it to begin. */
export const ROUTES: Readonly<Record<Start, readonly Service[]>> = {
  entrada: ['portao', 'ordens', 'limites', 'saldo'],
  recente: ['limites', 'ordens', 'saldo'],
  lento: ['liquidacao', 'saldo'],
};
export interface Incident { stage: 'broken' | 'tracing' | 'found' | 'fixed'; route: readonly Service[]; seen: number; asked: number }
export const BROKEN: Incident = { stage: 'broken', route: [], seen: 0, asked: 0 };

export const begin = (start: Start): Incident => ({ stage: 'tracing', route: ROUTES[start], seen: 1, asked: 0 });
export function advance(it: Incident): Incident {
  if (it.stage !== 'tracing') return it;
  return it.seen < it.route.length ? { ...it, seen: it.seen + 1 } : { ...it, stage: 'found' };
}
export const lookAgain = (it: Incident): Incident => (it.stage === 'found' ? { ...it, stage: 'tracing', seen: 1, asked: it.asked + 1 } : it);
export const approve = (it: Incident): Incident => (it.stage === 'found' ? { ...it, stage: 'fixed' } : it);
/** A service answers on time, waits for another one, or is the cause. */
export const finding = (service: Service): 'ok' | 'waits' | 'cause' => (service === CAUSE ? 'cause' : service === 'liquidacao' ? 'ok' : 'waits');
/** How wrong the music is, from 0 to 1. */
export const trouble = (it: Incident): number => ({ broken: 1, tracing: 0.7, found: 0.45, fixed: 0 })[it.stage];
