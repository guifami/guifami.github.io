import { JOURNEY, type SetId } from '../app/domain/journey.ts';
import { conversor } from './acts/conversor.ts';
import { cidade } from './acts/cidade.ts';
import { formacao } from './acts/formacao.ts';
import { loja } from './acts/loja.ts';
import { piano } from './acts/piano.ts';
import { show } from './acts/show.ts';
import { pix } from './acts/pix.ts';
import { paineis } from './acts/paineis.ts';
import { infancia } from './acts/infancia.ts';
import { natal } from './acts/natal.ts';
import { teatro } from './acts/teatro.ts';
import { troca } from './acts/troca.ts';
import { titulo } from './acts/titulo.ts';
import { programas, telas, tv } from './acts/tv.ts';
import type { Act, Place } from './world.ts';

const ACTS: Record<SetId, Act> = { titulo, infancia, natal, troca, teatro, tv, programas, telas, conversor, cidade, paineis, pix, formacao, loja, piano, show };

let from = 0;
let [x, y] = [0, 0];
export const PLACES: readonly Place[] = JOURNEY.map(({ id, turn = [0, 0] }) => {
  const act = ACTS[id];
  const place: Place = { id, from, act, at: [x, y] };
  from += act.length;
  [x, y] = [x + act.length + turn[0], y + turn[1]];
  return place;
});
