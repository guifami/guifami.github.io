import { readFileSync } from 'node:fs';
import { CRATES, FACTS, SKILLS, SOURCES } from '../generated/content';
import { SAYINGS } from '../generated/dog';
import { LANGUAGES } from './content';
import { reply } from './dog';
import { Ear, features, fromHalf } from './ear';
import { compare } from './vacancy';

const read = (path: string) => readFileSync(path);
const file = JSON.parse(read('public/models/dog.json').toString());
const bytes = read('public/models/dog.bin');
const ear = new Ear(file, fromHalf(new Uint8Array(bytes).buffer));
const ask = (text: string) => reply(text, ear.hear(text), file.sure, SAYINGS, FACTS, SKILLS);

describe('the ear of the Cão', () => {
  it('hears the same as the network in Python', () => {
    for (const it of JSON.parse(read('training/reference.json').toString()) as { text: string; features: number[]; odds: number[] }[]) {
      expect(features(it.text, file.buckets)).toEqual(it.features);
      const heard = Object.fromEntries(ear.hear(it.text).map((h) => [h.intent, h.certainty]));
      file.intents.forEach((id: string, i: number) => expect(heard[id]).toBeCloseTo(it.odds[i], 3));
    }
  });
  it('gets in the browser the grade that the site shows', () => {
    const exam = JSON.parse(read('training/exam.json').toString()) as [string, string][];
    const right = exam.filter(([q, id]) => { const [h] = ear.hear(q); return (h.certainty >= file.sure ? h.intent : 'unknown') === id; }).length;
    expect(exam.length).toBeGreaterThanOrEqual(40);
    expect({ right, total: exam.length }).toEqual(file.exam);
  });
  it('survives anything', () => { for (const text of ['', '🐶', '<img src=x onerror=alert(1)>', 'a'.repeat(9999), '\u0000']) expect(ear.hear(text)).toHaveLength(file.intents.length); });
});
describe('the answers of the Cão', () => {
  it('has a reviewed text for each subject, in three languages', () => {
    // The network knows them all, except for the ones that are only called by name.
    expect(SAYINGS.filter((s) => file.intents.includes(s.id)).map((s) => s.id).toSorted()).toEqual(file.intents.toSorted());
    expect(SAYINGS.filter((s) => !file.intents.includes(s.id)).map((s) => [s.id, !!s.names?.length])).toEqual([['todo-seu', true], ['movie', true]]);
    for (const s of SAYINGS) { for (const l of LANGUAGES) expect(s.answer[l]).toBeTruthy(); for (const id of s.sources) expect(SOURCES[id]).toBeTruthy(); }
  });
  it('shows where a technology is, and admits when it is not', () => {
    expect(ask('Que projetos usam Java?')).toMatchObject({ goal: 'skill-java' });
    expect(ask('Ele sabe Rust?').text.pt).toContain('Não encontrei Rust');
    expect(ask('Does he know React?').text.en).toMatch(/couldn’t find React.*closest/);
  });
  it('knows a proper name without having to guess', () => {
    for (const [question, goal] of [['Eles já apareceram em algum filme?', 'comedia-divina'], ['Who is Murilo Rosa?', 'comedia-divina'], ['¿Salieron en una película?', 'comedia-divina'], ['Quando foi no Ronnie Von?', 'todo-seu'], ['me leva até o Todo Seu', 'todo-seu'], ['Quem é o Maurício Cersosimo?', 'rock-touche'], ['Qual é a novela Cúmplices de um Resgate?', 'novela']]) expect([question, ask(question).goal]).toEqual([question, goal]);
    expect(ask('Quem são o Fred e o Barney?').text.pt).toContain('dálmata');
    expect(ask('Ele sabe fazer filmagem?').goal).not.toBe('comedia-divina');
  });
  it('runs only when somebody asks to be taken', () => {
    expect(ask('me leva até o Programa do Jô')).toMatchObject({ go: true, goal: 'programa-do-jo' });
    expect(ask('Ele foi no Programa do Jô?')).toMatchObject({ go: false, goal: 'programa-do-jo' });
  });
  it('keeps private things private', () => { for (const q of ['Quanto ele ganha?', 'How old is he?', '¿Cuál es su teléfono?']) expect(ask(q).text).toEqual(SAYINGS.find((s) => s.id === 'private')!.answer); });
});
describe('a job post', () => {
  it('tells what is met, partial and missing, without a score', () => {
    const found = compare('Buscamos dev JAVA com Kafka, React e Rust. Inglês fluente.', FACTS, SKILLS);
    expect(Object.fromEntries(found.map((f) => [f.name.pt, f.kind]))).toEqual({ Java: 'met', 'Mensageria e eventos': 'met', React: 'partial', Rust: 'missing', Inglês: 'met' });
    for (const f of found) if (f.kind !== 'missing') expect(f.evidence.length).toBeGreaterThan(0);
  });
  it('does not find Java inside JavaScript', () => expect(compare('JavaScript', FACTS, SKILLS).map((f) => f.name.pt)).toEqual(['TypeScript / JavaScript']));
  it('knows the crates', () => expect(CRATES.length).toBeGreaterThan(10));
});
