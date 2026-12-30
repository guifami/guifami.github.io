// node studio/shoot.ts <set>:<x>[:width:height:ratio:tier] …
// Opens the world in a real browser and saves what the visitor would see at that place.
import { readFileSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PAGE = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#000}canvas{display:block}</style><canvas></canvas><script type="module" src="/main.js"></script>`;
const ENTRY = `
import { World } from './src/world/world.ts';
import { TIERS } from './src/world/print.ts';
import { PLACES } from './src/world/places.ts';
window.shoot = async ({ set, x, w, h, ratio, tier, gl, state, rest, way, time }) => {
  const canvas = document.querySelector('canvas');
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
  const t0 = performance.now();
  if (!window.world) { window.world = await World.open(canvas, '/public/', PLACES, TIERS[tier], gl); }
  const world = window.world;
  world.resize(w, h, ratio);
  const i = PLACES.findIndex((p) => p.id === set);
  const s = PLACES[i].from + x;
  const ids = PLACES.filter((p) => s > p.from - 14 && s < p.from + p.act.length + 14).map((p) => p.id);
  await Promise.all(ids.map((id) => world.load(id)));
  const loaded = performance.now() - t0;
  const still = { pulse: { time: time ?? 3.3, tick: time === undefined ? 32.2 : time * 9.75, kick: 0.6, snare: 0, tune: 0.6 }, rest: rest ?? 0, way: way ?? 1, speed: 0, tall: Math.max(0, Math.min(1, (1.25 - w / h) / 0.6)) };
  for (let i = 0; i < 3; i++) { world.frame(s, still, { [set]: state ?? {} }); await new Promise(requestAnimationFrame); }
  await new Promise((r) => setTimeout(r, 250));
  const t = performance.now();
  for (let i = 0; i < 20; i++) { world.frame(s + i * 1e-4, still, { [set]: state ?? {} }); await new Promise(requestAnimationFrame); }
  const ms = (performance.now() - t) / 20;
  world.frame(s, still, { [set]: state ?? {} });
  return { loaded: Math.round(loaded), ms: +ms.toFixed(1), gpu: world.renderer.backend.constructor.name };
};`;
const TYPES: Record<string, string> = { '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript' };

const shots = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const flag = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const bundle = await build({ stdin: { contents: ENTRY, resolveDir: ROOT, loader: 'ts' }, bundle: true, format: 'esm', target: 'es2022', write: false, logLevel: 'error' });
const server = createServer((request, response) => {
  const path = new URL(request.url!, 'http://x').pathname;
  if (path === '/') return void response.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
  if (path === '/main.js') return void response.writeHead(200, { 'content-type': 'text/javascript' }).end(bundle.outputFiles[0].contents);
  if (path === '/favicon.ico') return void response.writeHead(204).end();
  try {
    if (!path.startsWith('/public/') || path.includes('..')) throw 0;
    const body = readFileSync(join(ROOT, path));
    response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
const { port } = server.address() as { port: number };
await mkdir(join(ROOT, 'studio/out'), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--use-angle=metal'] });
// Shots of the same size share one page, so that nothing loads twice.
const groups = Map.groupBy(shots, (text) => text.split(':').slice(2).join(':'));
await Promise.all([...groups].map(async ([key, list]) => {
  const [w = '1440', h = '810', ratio = '1', tier = 'high'] = key ? key.split(':') : [];
  const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +ratio });
  const seen = new Set<string>();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !seen.has(m.text())) { seen.add(m.text()); if (seen.size < 6) console.log(`[console] ${m.text().slice(0, 900)}`); } });
  page.on('pageerror', (e) => console.log(`[page] ${e.stack?.slice(0, 900)}`));
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForFunction('window.shoot');
  for (const text of list) {
    const [set, x] = text.split(':');
    try {
      const facts = await page.evaluate((a) => (window as any).shoot(a), { set, x: +x, w: +w, h: +h, ratio: +ratio, tier, gl: !!flag('gl'), time: flag('time') ? +flag('time')! : undefined, state: JSON.parse(flag('state') ?? 'null'), rest: flag('rest') ? +flag('rest')! : 0, way: flag('way') ? +flag('way')! : 1 });
      const file = `studio/out/${set}-${x}-${+w < +h ? 'tall' : 'wide'}${flag('tag') ?? ''}.png`;
      await page.screenshot({ path: join(ROOT, file) });
      console.log(text, JSON.stringify(facts));
    } catch (e) { console.log(`[${text}] ${String(e).slice(0, 900)}`); }
  }
}));
await browser.close();
server.close();
