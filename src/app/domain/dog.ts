import { type Fact, LANGUAGES, type Skill, type Words } from './content.ts';
import type { Heard } from './ear.ts';
import { NEEDS, mentions, plain, shelf } from './vacancy.ts';

/** A reviewed answer. The Cão chooses one, and never writes one. */
/** `names` are words that can only mean this one: whoever says one of them is heard at once, without asking the network. */
export interface Saying { id: string; names?: readonly string[]; fact?: string; sources: readonly string[]; answer: Words }
export interface Reply {
  text: Words;
  sources: readonly string[];
  /** The id of the fact or skill where the answer is, on the page. */
  goal?: string;
  /** The visitor asked to be taken there, and not only to be told. */
  go: boolean;
  /** Other subjects, for when the Cão is in doubt. */
  maybe: readonly Fact[];
}

const GO = /^\W*(cao,? |dog,? )?(me (leva|mostra)|leva|mostra|vai|va|abre|abra|acende|toca|take me|show|go to|open|light|play|bring me|llevame|muestra(me)?|ve a|abre|enciende|pon)\b/;

export function reply(question: string, heard: Heard, sure: number, sayings: readonly Saying[], facts: readonly Fact[], skills: readonly Skill[]): Reply {
  const text = plain(question);
  const called = sayings.find((s) => s.names?.some((name) => mentions(text, name)));
  const [first, second] = called ? [{ intent: called.id, certainty: 1 }, heard[0]] : heard;
  const go = GO.test(text);
  const known = first.certainty >= sure;
  const intent = known ? first.intent : 'unknown';

  // A technology by its name is a matter of counting, not of guessing.
  if (['stack', 'projects', 'experience', 'crates', 'unknown'].includes(intent)) {
    const need = NEEDS.find((n) => n.words.some((w) => mentions(text, w)) || n.skills?.some((id) => skills.some((s) => s.id === id && mentions(text, plain(s.name.pt)))));
    if (need) return { ...about(need, skills), go, maybe: [] };
  }
  const saying = sayings.find((s) => s.id === intent)!;
  const named = (id: string) => facts.find((f) => f.id === sayings.find((s) => s.id === id)?.fact);
  const doubts = known && first.certainty > 0.5 ? [] : [known ? undefined : named(first.intent), named(second.intent)];
  return {
    text: saying.answer, sources: saying.sources, goal: intent === 'stack' ? 'habilidades' : saying.fact, go,
    maybe: [...new Set(doubts.filter((f): f is Fact => !!f && f.id !== saying.fact))],
  };
}

/** To a skill on its panel, or to the first fact where it was used. */
const door = (all: readonly Skill[]): string | undefined => {
  const shown = all.find((s) => s.group);
  return shown ? `skill-${shown.id}` : all.flatMap((s) => s.uses).find((u) => u.fact)?.fact;
};

function about(need: (typeof NEEDS)[number], skills: readonly Skill[]): Pick<Reply, 'text' | 'sources' | 'goal'> {
  const used = (need.skills ?? []).flatMap((id) => skills.find((s) => s.id === id) ?? []);
  const uses = [...new Map(used.flatMap((s) => s.uses).map((u) => [u.name.pt, u.name])).values()];
  const list = (l: keyof Words) => uses.slice(0, 5).map((u) => u[l]).join(', ') + (uses.length > 5 ? '…' : '.');
  const { name } = need;
  const shown = used.filter((s) => s.group);
  if (used.length) {
    const n = uses.length;
    const start: Words = { pt: 'Sim', en: 'Yes', es: 'Sí' };
    const where: Words = { pt: `Aparece em ${n} ${n === 1 ? 'lugar' : 'lugares'} deste site: ${list('pt')}`, en: `It appears in ${n} ${n === 1 ? 'place' : 'places'} on this site: ${list('en')}`, es: `Aparece en ${n} ${n === 1 ? 'lugar' : 'lugares'} de este sitio: ${list('es')}` };
    const say = (l: keyof Words) => `${start[l]}: ${shown.length ? shown.map((s) => shelf(s)[l]).join(', ') : name[l]}.${n ? ` ${where[l]}` : ''}`;
    return { goal: door(used), sources: ['linkedin', 'github'], text: Object.fromEntries(LANGUAGES.map((l) => [l, say(l)])) as unknown as Words };
  }
  const others = (need.near ?? []).flatMap((id) => skills.find((s) => s.id === id) ?? []);
  const near = others.map((s) => s.name);
  const close = (l: keyof Words, start: string) => (near.length ? ` ${start} ${near.map((x) => x[l]).join(', ')}.` : '');
  return {
    goal: door(others), sources: [],
    text: {
      pt: `Não encontrei ${name.pt} neste site.${close('pt', 'O mais próximo que há aqui é')}`,
      en: `I couldn’t find ${name.en} on this site.${close('en', 'The closest thing here is')}`,
      es: `No encontré ${name.es} en este sitio.${close('es', 'Lo más cercano que hay aquí es')}`,
    },
  };
}
