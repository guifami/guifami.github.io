// node studio/repos.ts: looks for public repositories of guifami that the site does not know yet, and drafts a crate for each.
// The draft says "a confirmar" on purpose: the review of the content refuses it until a person writes the text.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import type { Crate, Fact } from '../src/app/domain/content.ts';

interface Repo { name: string; fork: boolean; archived: boolean; private: boolean; language: string | null; created_at: string; html_url: string }
const read = <T>(path: string): T => JSON.parse(readFileSync(new URL(`../content/${path}`, import.meta.url), 'utf8')) as T;
const skip = ['guifami', 'guifami.github.io'];
const token = process.env['GITHUB_TOKEN'];
const answer = await fetch('https://api.github.com/users/guifami/repos?per_page=100&type=owner', { headers: { accept: 'application/vnd.github+json', ...(token ? { authorization: `Bearer ${token}` } : {}) } });
if (!answer.ok) throw new Error(`GitHub answered ${answer.status}`);
const crates = read<Crate[]>('crates.json');
const facts = readdirSync(new URL('../content/facts/', import.meta.url)).map((f) => read<Fact>(`facts/${f}`));
const known = new Set([...skip, ...crates.map((c) => c.repo), ...facts.flatMap((f) => (f.repos ?? []).map((r) => r.name))].map((name) => name.replace(/^.*\//, '')));
const fresh = ((await answer.json()) as Repo[]).filter((r) => !r.fork && !r.private && /^[\w.-]+$/.test(r.name) && !known.has(r.name));

if (fresh.length) {
  const drafts: Crate[] = fresh.map((r) => ({ repo: r.name, side: /-(api|server)$/.test(r.name) ? 'back' : 'front', name: r.name, language: /^[\w#+ .-]{1,30}$/.test(r.language ?? '') ? r.language! : '?', year: Number(r.created_at.slice(0, 4)), tech: [], about: { pt: '(a confirmar)', en: '(a confirmar)', es: '(a confirmar)' } }));
  writeFileSync(new URL('../content/crates.json', import.meta.url), `${JSON.stringify([...drafts, ...crates], null, 2)}\n`);
}
console.log(fresh.length ? fresh.map((r) => r.name).join('\n') : 'Nenhum repositório novo.');
