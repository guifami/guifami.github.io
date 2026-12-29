#!/usr/bin/env node
// A local MCP server with the profile of Guilherme. It has no dependency, opens no port and sends nothing anywhere:
// it reads content/ from this folder and answers through the terminal. Needs Node 24.
import { readFileSync, readdirSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { type Crate, type Fact, type Language, type Skill, type Source, LANGUAGES, countUses } from '../src/app/domain/content.ts';
import { exportResume } from '../src/app/domain/resume.ts';
import { compare, plain } from '../src/app/domain/vacancy.ts';

const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(`../content/${path}`, import.meta.url), 'utf8')) as T;
const facts = readdirSync(new URL('../content/facts/', import.meta.url)).filter((f) => f.endsWith('.json')).sort().map((f) => read<Fact>(`facts/${f}`));
const sources = read<Record<string, Source>>('sources.json');
const crates = read<Crate[]>('crates.json');
const skills = countUses(read<Omit<Skill, 'uses'>[]>('skills.json'), facts, crates);

/** The last one without a handshake, and the ones that still start with `initialize`. */
const NOW = '2026-07-28';
const OLD = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const INFO = { name: 'plugado', title: 'Guilherme Ruiz, playable résumé', version: '1.0.0' };
const ABOUT = 'Facts about Guilherme Ruiz, Tech Lead and software engineer. Every fact has a source. If something is not here, say that it is not known. Never fill the gaps.';
const FRESH = { ttlMs: 3_600_000, cacheScope: 'public' };
const V = 'io.modelcontextprotocol/protocolVersion';

const language = { type: 'string', enum: LANGUAGES, description: 'Language of the answer. Default: en.' };
const hints = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const tools = [
  { name: 'search_facts', title: 'Search facts', description: 'Searches jobs, projects, education and music. Without a query, lists everything.', annotations: hints, inputSchema: { type: 'object', properties: { query: { type: 'string', maxLength: 200 }, language }, additionalProperties: false } },
  { name: 'get_resume', title: 'Get the résumé', description: 'The whole résumé, in the JSON Resume format.', annotations: hints, inputSchema: { type: 'object', properties: { language }, additionalProperties: false } },
  { name: 'compare_job', title: 'Compare with a job post', description: 'Which requirements of a job post are met, partially met or not found, with evidence. It gives no score.', annotations: hints, inputSchema: { type: 'object', properties: { post: { type: 'string', maxLength: 40_000 }, language }, required: ['post'], additionalProperties: false } },
];

const tell = (fact: Fact, l: Language) => ({ id: fact.id, kind: fact.kind, date: fact.date, company: fact.company, title: fact.title[l], text: [fact.short[l], ...(fact.detail?.[l] ?? [])].join(' '), site: fact.site, sources: fact.sources.map((s) => sources[s].url ?? sources[s][l]) });
function use(name: string, args: Record<string, unknown>): unknown {
  const l = (LANGUAGES as readonly unknown[]).includes(args['language']) ? (args['language'] as Language) : 'en';
  if (name === 'get_resume') return exportResume(l, facts, skills, crates);
  if (name === 'search_facts') {
    const words = plain(String(args['query'] ?? '').slice(0, 200)).split(/\W+/).filter((w) => w.length > 1);
    const all = facts.map((fact) => {
      const text = plain(JSON.stringify([fact.id, fact.title, fact.short, fact.detail, fact.company, fact.tech, fact.date]));
      return { fact, hits: words.filter((w) => text.includes(w)).length };
    });
    return all.filter((it) => !words.length || it.hits).sort((a, b) => b.hits - a.hits).map((it) => tell(it.fact, l));
  }
  if (name === 'compare_job') {
    if (typeof args['post'] !== 'string' || !args['post'].trim()) throw new Error('"post" is missing');
    return compare(args['post'], facts, skills).map((f) => ({ requirement: f.name[l], result: f.kind, evidence: f.evidence.map((e) => e[l]) }));
  }
  return undefined;
}

interface Request { jsonrpc?: string; id?: string | number; method?: string; params?: { name?: string; arguments?: Record<string, unknown>; protocolVersion?: string; _meta?: Record<string, unknown> } }
const fail = (code: number, message: string, data?: unknown) => ({ error: { code, message, ...(data ? { data } : {}) } });
function answer({ method, params = {} }: Request): object {
  const wanted = params._meta?.[V];
  if (wanted !== undefined && ![NOW, ...OLD].includes(String(wanted))) return fail(-32022, 'Unsupported protocol version', { supported: [NOW, ...OLD], requested: wanted });
  const done = (result: object) => ({ result: { resultType: 'complete', ...result, _meta: { 'io.modelcontextprotocol/serverInfo': INFO } } });
  switch (method) {
    case 'server/discover': return done({ supportedVersions: [NOW, ...OLD], capabilities: { tools: {} }, instructions: ABOUT, ...FRESH });
    case 'initialize': return { result: { protocolVersion: OLD.includes(params.protocolVersion ?? '') ? params.protocolVersion : OLD[0], capabilities: { tools: {} }, serverInfo: INFO, instructions: ABOUT } };
    case 'ping': return { result: {} };
    case 'tools/list': return done({ tools, ...FRESH });
    case 'tools/call': {
      if (!tools.some((t) => t.name === params.name)) return fail(-32602, `Unknown tool: ${params.name}`);
      try {
        return done({ content: [{ type: 'text', text: JSON.stringify(use(params.name!, params.arguments ?? {}), null, 1) }], isError: false });
      } catch (error) {
        return done({ content: [{ type: 'text', text: (error as Error).message }], isError: true });
      }
    }
    default: return fail(-32601, `Method not found: ${method}`);
  }
}

createInterface({ input: process.stdin }).on('line', (line) => {
  if (!line.trim()) return;
  let request: Request | null = null;
  try { request = JSON.parse(line) as Request; } catch { /* answered below */ }
  const send = (it: object) => process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', ...it })}\n`);
  if (!request || typeof request !== 'object') return send(fail(-32700, 'Parse error'));
  // A notification has no id, and gets no answer.
  if (request.id !== undefined) send({ id: request.id, ...answer(request) });
});
