// node studio/print.ts [badges] [stills] [cover] [share] [pdf]: the pictures and papers of the site. They need a graphics card or a
// browser, so they are made here and kept in public/. "share" uses what "cover" draws. The Word files come from studio/papers.ts.
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { type Browser, chromium } from 'playwright';
import { LANGUAGES } from '../src/app/domain/content.ts';
import { type ResumeBook, layOut } from '../src/app/domain/cv.ts';
import { PAGES } from '../src/app/domain/head.ts';
import { type Profile, climb, drawClimb } from '../src/app/domain/profile.ts';
import { WORDS } from '../src/app/domain/words.ts';
import { SHEETS, markOf, page as paperOf } from './papers.ts';

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const wants = process.argv.slice(2);
const wish = (name: string) => !wants.length || wants.includes(name);
const data = (path: string, type: string) => `data:${type};base64,${readFileSync(ROOT + path).toString('base64')}`;
const read = <T>(path: string) => JSON.parse(readFileSync(ROOT + path, 'utf8')) as T;
const kb = (path: string) => `${path} ${Math.round(statSync(ROOT + path).size / 1000)} kB`;

/** Where each phase poses for its picture. */
const STILLS: Record<string, string> = { violao: 'infancia-32.4', noar: 'programas-32.8', conversor: 'conversor-9', cidade: 'cidade-21.5', habilidades: 'paineis-8', pix: 'pix-5.5', formacao: 'formacao-12.4', loja: 'loja-19.2', piano: 'piano-16.5', show: 'show-32.4' };

/** Turns a picture into WebP inside the browser, which already knows how. It is drawn at twice the size, so that every edge comes out clean. */
async function pack(browser: Browser, from: string, to: string, quality: number, wide?: number): Promise<void> {
  const page = await browser.newPage();
  const text = await page.evaluate(async ([url, q, w]) => {
    let image: ImageBitmap | OffscreenCanvas = await createImageBitmap(await (await fetch(url as string)).blob());
    // Half at a time: one long step would skip pixels.
    for (const end = (w as number | undefined) ?? image.width; ; ) {
      const next = Math.max(end, Math.ceil(image.width / 2));
      const canvas: OffscreenCanvas = new OffscreenCanvas(next, Math.round((image.height * next) / image.width));
      const pen = canvas.getContext('2d')!;
      pen.imageSmoothingQuality = 'high';
      pen.drawImage(image, 0, 0, canvas.width, canvas.height);
      image = canvas;
      if (next === end) break;
    }
    const bytes = new Uint8Array(await (await (image as OffscreenCanvas).convertToBlob({ type: 'image/webp', quality: q as number })).arrayBuffer());
    let out = '';
    for (const byte of bytes) out += String.fromCharCode(byte);
    return btoa(out);
  }, [data(from, 'image/png'), quality, wide] as const);
  await page.close();
  writeFileSync(ROOT + to, Buffer.from(text, 'base64'));
  console.log(kb(to));
}

const shoot = (args: string[]) => run('node', ['studio/shoot.ts', ...args], { cwd: ROOT });
await Promise.all([
  wish('stills') && shoot([...Object.values(STILLS).map((at) => `${at.replace('-', ':')}:1600:900:2`), '--tag=-still', '--state={"lit":1}']),
  wish('cover') && shoot(['titulo:0:2560:1200:2', '--rest=1', '--tag=-cover', '--state={"on":1,"pull":1}']),
  // The first frame of the game, for while the 3D is getting ready. Wider than most screens, because the page cuts the sides.
  wish('cover') && shoot(['titulo:0:1680:800:1.8', 'titulo:0:520:800:1.6:middle', '--rest=1', '--tag=-first']),
]);
const browser = await chromium.launch({ channel: 'chrome' });
if (wish('badges')) {
  // The badges of the Itaú, from their drawings.
  await Promise.all(readdirSync(`${ROOT}studio/badges`).filter((f) => f.endsWith('.svg')).map(async (file) => {
    const page = await browser.newPage({ viewport: { width: 600, height: 600 } });
    await page.setContent(`<style>body{margin:0}svg{display:block;width:600px;height:600px}</style>${readFileSync(`${ROOT}studio/badges/${file}`, 'utf8')}`);
    const shot = `studio/out/${file.replace('.svg', '.png')}`;
    await page.screenshot({ path: ROOT + shot, omitBackground: true });
    await page.close();
    await pack(browser, shot, `public/images/${file.replace('.svg', '.webp')}`, 0.9);
  }));
}
if (wish('stills')) {
  mkdirSync(`${ROOT}public/stills`, { recursive: true });
  await Promise.all(Object.entries(STILLS).map(([phase, at]) => pack(browser, `studio/out/${at}-wide-still.png`, `public/stills/${phase}.webp`, 0.84, 1600)));
}
if (wish('cover')) await Promise.all([
  ...[2560, 1280].map((wide) => pack(browser, 'studio/out/titulo-0-wide-cover.png', `public/images/capa-${wide}.webp`, 0.86, wide)),
  ...[3024, 1680].map((wide) => pack(browser, 'studio/out/titulo-0-wide-first.png', `public/images/noite-${wide}.webp`, 0.8, wide)),
  pack(browser, 'studio/out/titulo-0-tall-first.png', 'public/images/noite-832.webp', 0.8),
]);
if (wish('share')) {
  mkdirSync(`${ROOT}public/share`, { recursive: true });
  const font = (family: string, path: string) => `@font-face{font-family:${family};font-weight:100 900;font-stretch:50% 150%;src:url(${data(path, 'font/woff2')})}`;
  const fonts = font('Sign', 'node_modules/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2') + font('Text', 'node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-standard-normal.woff2');
  const book = read<ResumeBook>('content/resume.json');
  const profile = read<Profile>('content/profile.json');
  const line = drawClimb(climb(book).steps, 1200, 210, 12);
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const l of LANGUAGES) {
    const w = WORDS[l];
    const sheet = layOut(book, 'tech-lead', l);
    const inside: Record<(typeof PAGES)[number], string> = {
      game: `<body class="night"><img src="${data('public/images/capa-1280.webp', 'image/webp')}" style="position:absolute;left:-60px;top:-28px;width:1320px"><div class="foot"><b>${w.phases.titulo[1].split('. ')[1] ?? w.name}</b><p>${w.role}</p></div>`,
      profile: `<body class="night"><div class="top"><p>${book.contact.name}</p><b>${profile.statement[l]}</b></div><svg viewBox="0 0 1200 210"><path d="${line}V210H0Z" fill="#5fe0d2" opacity=".13"/><path d="${line}" fill="none" stroke="#5fe0d2" stroke-width="5"/></svg>`,
      brief: `<body><div class="top"><b>${book.contact.name}</b><p>${profile.brief.role[l]}</p></div><ul>${profile.brief.results.map((r) => `<li><span>${r.about[l]}</span><strong>${r.value[l]}</strong><p>${r.text[l]}</p></li>`).join('')}</ul>`,
      cv: `<body class="desk"><div class="top"><b>${w.page.nav.cv}</b><p>${book.contact.name}</p><p>PDF, Word</p></div><article><h1>${sheet.name}</h1><h4>${sheet.headline}</h4><h2>${sheet.titles.summary}</h2><p>${sheet.summary}</p><h2>${sheet.titles.jobs}</h2>${sheet.jobs.slice(0, 2).map((job) => `<h3>${job.title} | ${job.when}</h3>${job.lines.map((it) => `<p>• ${it}</p>`).join('')}`).join('')}</article>`,
    };
    for (const kind of PAGES) {
      await page.setContent(`<!doctype html><style>${fonts}*{margin:0;padding:0;box-sizing:border-box}body{width:1200px;height:630px;position:relative;overflow:hidden;background:#fff;color:#0b1f2c;font:500 30px/1.32 Text}
        .night{background:#071826;color:#f3f7f8}.desk{background:#e6ecef}b{display:block;font:600 66px/1.06 Sign;letter-spacing:-.022em;text-wrap:balance}
        .top{padding:66px 72px 0}.top p{color:#465967}.night .top p{color:#b8c9d2;margin-bottom:20px}.night .top b{font-size:74px}body:not(.night) .top p{margin-top:14px}
        .foot{position:absolute;inset:auto 0 0;padding:34px 60px 40px;background:#071826}.foot b{font-size:50px}.foot p{margin-top:10px;color:#d5e0e5}svg{position:absolute;left:0;bottom:0;width:1200px;height:210px;overflow:visible}
        ul{position:absolute;inset:auto 72px 72px;display:grid;grid-template-columns:repeat(3,1fr);border-top:2px solid #0b1f2c;list-style:none}li{padding:26px 26px 0;border-left:1px solid #d6dee3}li:first-child{padding-left:0;border:0}li span{display:block;font-size:24px;color:#465967}strong{display:block;font:600 52px/1.1 Sign;letter-spacing:-.025em}li p{margin-top:12px;font-size:25px;line-height:1.35}
        .desk .top{width:460px;padding-top:180px}article{position:absolute;left:500px;top:52px;width:640px;height:760px;padding:52px 54px;background:#fff;box-shadow:0 30px 70px -24px rgb(11 31 44/.45);font:400 15px/1.45 Arial;color:#111}article h1{font:700 29px/1.2 Arial}article h4{font:700 16px/1.4 Arial}article h2{margin:18px 0 8px;border-bottom:1px solid #777;font:700 17px/1.4 Arial}article h3{margin-top:8px;font:700 15px/1.45 Arial}article p{margin-top:3px}</style>${inside[kind]}`);
      await page.evaluate(() => document.fonts.ready);
      const path = `public/share/${kind}-${l}.jpg`;
      await page.screenshot({ path: ROOT + path, type: 'jpeg', quality: 86 });
      console.log(kb(path));
    }
  }
}
if (wish('pdf')) {
  mkdirSync(`${ROOT}public/pdf`, { recursive: true });
  await Promise.all(SHEETS.map(async (sheet) => {
    const page = await browser.newPage();
    await page.setContent(paperOf(sheet));
    const path = `public/pdf/${sheet.file}.pdf`;
    await page.pdf({ path: ROOT + path, preferCSSPageSize: true, tagged: true, outline: true });
    console.log(kb(path));
  }));
  // What each one was printed from. The build compares, and refuses an old paper.
  writeFileSync(`${ROOT}studio/papers.json`, `${JSON.stringify(Object.fromEntries(SHEETS.map((sheet) => [sheet.file, markOf(sheet)])), null, 2)}\n`);
}
await browser.close();
