import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { HOUSE } from '../../world/acts/common';
import { CRATES, FACTS, PICKS, SKILLS, SOURCES } from '../generated/content';
import { LANGUAGES, countUses, review, writeDate } from './content';
import { JOURNEY, PARTS, PLAYERS, SCREENS, SWAP, TWIN, WALL } from './journey';
import { CERTIFICATES, GROUPS, PANEL, layPanels, tileAt } from './panels';
import { exportResume } from './resume';
import { WORDS } from './words';

describe('content', () => {
  it('has nothing wrong in what goes to the site', () => expect(review(FACTS, SOURCES, SKILLS, CRATES, PICKS)).toEqual([]));
  it('complains about what is not confirmed, has no source or is too long', () => {
    const bad = { ...FACTS[0], id: 'bad', sources: [], title: { pt: 'x (a confirmar)', en: 'x', es: '' }, short: { ...FACTS[0].short, pt: 'a '.repeat(30) } };
    const found = review([bad], SOURCES, SKILLS, []).join('\n');
    for (const part of ['not confirmed', 'missing in es', 'more than 25 words', 'no source']) expect(found).toContain(part);
  });
  it('puts every fact and pick inside its set', () => {
    for (const it of [...FACTS.flatMap((f) => (f.place ? [f.place] : [])), ...PICKS]) expect(it.x).toBeLessThanOrEqual(JOURNEY.find((s) => s.id === it.set)!.track.length);
    expect(PICKS).toHaveLength(12);
  });
  it('never points to the old site of the duo, that is gone', () => {
    const all = JSON.stringify([FACTS, PICKS, SOURCES]);
    for (const gone of ['guierafa', 'web.archive.org', 'arquivado', 'archived']) expect(all).not.toContain(gone);
  });
  it('links the show of Jô to the page of who made it', () => {
    expect(FACTS.find((f) => f.id === 'programa-do-jo')!.videos![0].url).toBe('https://globoplay.globo.com/v/2789149/');
  });
  it('shows each certificate with its badge, and those of the Itaú with the page that proves them', () => {
    expect(CERTIFICATES.map((c) => c.by)).toEqual(['aws', 'aws', 'itau', 'itau', 'itau']);
    const proof = FACTS.find((f) => f.id === 'certificados-itau')!;
    const itau = CERTIFICATES.filter((c) => c.by === 'itau');
    expect(proof.sources.map((s) => SOURCES[s].url)).toEqual(itau.map((c) => c.url));
    for (const { badge } of CERTIFICATES) expect(readFileSync(`public/${badge}`).subarray(0, 12).toString('latin1')).toMatch(/PNG|WEBP$/);
    for (const l of LANGUAGES) {
      for (const { name, date } of itau) { expect(proof.short[l]).toContain(name[l]); expect(proof.short[l]).toContain(date!.slice(0, 4)); }
      expect((exportResume(l, FACTS, SKILLS, CRATES) as { certificates: unknown[] }).certificates).toHaveLength(5);
    }
  });
  it('says which part of a project each repository is, with the screen before the server', () => {
    const repos = FACTS.flatMap((f) => f.repos ?? []);
    expect(FACTS.find((f) => f.id === 'quebre-minha-producao')!.repos).toEqual([{ name: 'break-my-prod-web', side: 'front' }, { name: 'break-my-prod-api', side: 'back' }]);
    for (const it of [...repos, ...CRATES.map((c) => ({ name: c.repo, side: c.side }))]) {
      // The catalog has a site and an API in the same repository.
      const side = it.name === 'clean-catalog-api' ? 'full' : /-api$/.test(it.name) ? 'back' : /-web$/.test(it.name) ? 'front' : it.side;
      expect(`${it.name}: ${it.side}`).toBe(`${it.name}: ${side}`);
      for (const l of LANGUAGES) expect(WORDS[l].sides[it.side]).toBeTruthy();
    }
  });
  it('lets the two dogs in only after “O Meu Cão”, and not on the way to the show', () => {
    const { set, x } = FACTS.find((f) => f.id === 'o-meu-cao')!.place!;
    expect(HOUSE.opens).toBeGreaterThan(PARTS.find((p) => p.id === set)!.from + x);
    for (const { id } of JOURNEY) {
      const bytes = gunzipSync(readFileSync(`public/world/${id}.bin`));
      const names = (JSON.parse(bytes.subarray(4, 4 + bytes.readUInt32LE(0)).toString()) as { rigs: { name: string }[] }).rigs.map((r) => r.name);
      expect([id, ...names.filter((n) => ['dog', 'golden', 'dalmata'].includes(n))]).toEqual([id, ...(['programas', 'telas'].includes(id) ? ['golden', 'dalmata'] : [])]);
    }
  });
  it('tells the years of television in the order of the screens, each card in front of its own', () => {
    for (const [id, screen] of [['raul-gil', 'raul'], ['gravacao', 'estudio'], ['rock-touche', 'clique'], ['o-meu-cao', 'clipe'], ['todo-seu', 'todo'], ['programa-do-jo', 'jo'], ['ratinho', 'ratinho'], ['teleton', 'teleton'], ['novela', 'novela'], ['comedia-divina', 'filme']] as const) {
      const { set, x } = FACTS.find((f) => f.id === id)!.place!;
      const at = PARTS.find((p) => p.id === set)!.from + x;
      expect(`${id} ${at > SCREENS[screen][0] && at < SCREENS[screen][1]}`).toBe(`${id} true`);
    }
  });
  it('gives the bass and the electric guitar only after the violões, and before the first festival', () => {
    const order = JOURNEY.map((s) => s.id);
    const place = (id: string) => FACTS.find((f) => f.id === id)!.place!;
    expect(['violoes', 'avo', 'dupla', 'festivais'].map((id) => order.indexOf(place(id).set))).toEqual([2, 2, 3, 4]);
    expect(place('dupla').x).toBeLessThan(SWAP.half);
  });
  it('begins with Gui alone, and tells of his twin only when he comes', () => {
    expect(JOURNEY.slice(0, 3).map((s) => s.id)).toEqual(['titulo', 'infancia', 'natal']);
    const { set, x } = FACTS.find((f) => f.id === 'gemeo')!.place!;
    expect([set, x > TWIN.x]).toEqual(['infancia', true]);
    for (const l of LANGUAGES) expect(JSON.stringify([WORDS[l].phases.titulo, WORDS[l].phases.violao])).not.toMatch(/Rafa|gêmeo|twin|gemelo/);
  });
  it('shows the papers of who already finished, and says that the other course goes on', () => {
    const papers = FACTS.filter((f) => f.certificate);
    expect(papers.map((f) => f.id).toSorted()).toEqual(['mit', 'uscs']);
    for (const { certificate } of papers) expect(readFileSync(`public/${certificate!.image}`).subarray(8, 12).toString('latin1')).toBe('WEBP');
    expect(FACTS.find((f) => f.id === 'insper')!.short.pt).toMatch(/andamento/);
  });
  it('writes dates in each language', () => {
    expect(writeDate('2013-08-28', 'pt')).toBe('28 ago 2013');
    expect(writeDate('2013-08-28', 'en')).toBe('Aug 28, 2013');
    expect(writeDate('2025-10/', 'es')).toBe('oct/2025 – hoy');
  });
  it('counts uses instead of trusting anybody', () => {
    const [java] = countUses([{ id: 'java', name: { pt: 'Java', en: 'Java', es: 'Java' }, group: 'linguagens' }], FACTS, CRATES);
    expect(java.uses).toHaveLength(FACTS.filter((f) => f.tech?.includes('java')).length + CRATES.filter((c) => c.tech.includes('java')).length);
  });
  it('has the levels that Guilherme gave, and no others', () => {
    const level = (group: string) => Object.fromEntries(SKILLS.filter((s) => s.group === group).map((s) => [s.name.pt, WORDS.pt.skills.levels[s.level! - 1]]));
    expect(level('linguagens')).toEqual({ Java: 'Especialista', TypeScript: 'Avançado', Python: 'Avançado', Golang: 'Intermediário', 'C#': 'Intermediário' });
    expect(level('frameworks')).toEqual({ 'Spring Boot': 'Especialista', Quarkus: 'Avançado', Angular: 'Avançado', Gin: 'Intermediário', '.NET': 'Intermediário' });
    expect(SKILLS.filter((s) => s.level && !['linguagens', 'frameworks'].includes(s.group!))).toEqual([]);
  });
  it('gives each area a panel of its own, where every skill has its icon and nothing touches', () => {
    const { tiles, panels, badges, length } = layPanels(SKILLS);
    const icons = readFileSync('public/images/tech.svg', 'utf8');
    expect(length).toBeLessThanOrEqual(WALL);
    expect(panels.map((p) => p.id)).toEqual(GROUPS);
    expect(tiles.map((t) => t.id).toSorted()).toEqual(SKILLS.filter((s) => s.group).map((s) => s.id).toSorted());
    for (const t of tiles) {
      const panel = panels.find((p) => p.id === t.group)!;
      expect(t.x - PANEL.icon / 2 > panel.from && t.x < panel.to && t.from >= panel.from && t.to <= panel.to + 1e-9).toBe(true);
      expect(tileAt({ tiles, panels, badges, length }, (t.from + t.to) / 2)!.id).toBe(t.id);
      expect(icons).toContain(`id="${t.id}"`);
    }
    for (const [i, p] of panels.entries()) if (i) expect(p.from).toBeGreaterThan(panels[i - 1].to + 1);
    for (const b of badges) expect(panels.every((p) => b.x < p.from || b.x > p.to)).toBe(true);
  });
  it('has the tools of observability that he works with', () => {
    expect(SKILLS.filter((s) => s.group === 'observabilidade').map((s) => `${s.name.pt}${s.by ? ` (${s.by})` : ''}`)).toEqual(['Datadog', 'CloudWatch (AWS)', 'Log Analytics (Azure)', 'Splunk', 'AppDynamics', 'Grafana']);
  });
  it('puts this very site first among his projects, with a door to its code', () => {
    const shop = FACTS.filter((f) => f.place?.set === 'loja' && f.featured);
    // He stops a little before each work, so that he does not stand in front of it.
    expect(shop).toHaveLength(PLAYERS.length);
    for (const [i, { place }] of shop.entries()) expect(Math.round((PLAYERS[i] - place!.x) * 10) / 10).toBe(i ? 1.8 : 2);
    expect(shop[0]).toMatchObject({ id: 'portfolio', repos: [{ name: 'guifami.github.io', side: 'front' }] });
    for (const l of LANGUAGES) expect(JSON.stringify(exportResume(l, FACTS, SKILLS, CRATES))).toContain(shop[0].title[l]);
  });
  it('says the same things in the three languages', () => {
    const shape = (it: unknown): unknown => (Array.isArray(it) ? it.map(shape) : it && typeof it === 'object' ? Object.fromEntries(Object.entries(it).map(([k, v]) => [k, shape(v)])) : typeof it);
    for (const l of LANGUAGES) expect(shape(WORDS[l])).toEqual(shape(WORDS.pt));
  });
  it('exports a résumé without private data', () => {
    for (const l of LANGUAGES) {
      const text = JSON.stringify(exportResume(l, FACTS, SKILLS, CRATES));
      expect(text).not.toMatch(/"(phone|email|birth\w*|postalCode)"/);
      expect(text).toContain('Bradesco');
    }
  });
});
