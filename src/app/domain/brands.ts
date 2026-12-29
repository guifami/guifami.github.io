import type { Fact } from './content.ts';
import type { PhaseId } from './journey.ts';

export type BrandId = 'itau' | 'bradesco' | 'uscs' | 'mit' | 'insper';

/**
 * The marks of the places where he worked and studied. They belong to their owners, and are here only to say where he was.
 * With `shown: false` a mark leaves the page, and its name stays. The signs of the 3D ask `node studio/build.ts` again.
 */
export const BRANDS: Readonly<Record<BrandId, { name: string; ratio: number; color: string; plate?: string; shown: boolean }>> = {
  itau: { name: 'Itaú Unibanco', ratio: 1, color: '#ff6200', shown: true },
  bradesco: { name: 'Bradesco', ratio: 123 / 23.1, color: '#cc092f', plate: '#cc092f', shown: true },
  uscs: { name: 'USCS', ratio: 1.6955, color: '#2f3f86', plate: '#2f3f86', shown: true },
  mit: { name: 'MIT', ratio: 1360 / 720, color: '#750014', plate: '#750014', shown: true },
  insper: { name: 'Insper', ratio: 2.8875, color: '#f26a21', plate: '#f26a21', shown: true },
};

const COMPANIES: Readonly<Record<string, BrandId>> = { 'Itaú Unibanco': 'itau', Bradesco: 'bradesco' };
export const brandOf = (fact: Pick<Fact, 'id' | 'company'>): BrandId | null => {
  const id = COMPANIES[fact.company ?? ''] ?? (fact.id in BRANDS ? (fact.id as BrandId) : null);
  return id && BRANDS[id].shown ? id : null;
};
const SIGNS: Partial<Record<PhaseId, readonly BrandId[]>> = { cidade: ['itau'], pix: ['bradesco'], formacao: ['uscs', 'mit', 'insper'] };
export const brandsOf = (phase: PhaseId): readonly BrandId[] => (SIGNS[phase] ?? []).filter((id) => BRANDS[id].shown);
