// node studio/print.ts [badges] [stills] [share] [pdf]: the pictures and papers of the site. They need a graphics card, so they are
// made here and kept in public/. "share" uses the stills, and "pdf" needs the site built and served (node e2e/serve.ts).
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { type Browser, chromium } from 'playwright';
import { LANGUAGES } from '../src/app/domain/content.ts';
import { PATHS } from '../src/app/domain/head.ts';
import { WORDS } from '../src/app/domain/words.ts';

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const wants = process.argv.slice(2);
const wish = (name: string) => !wants.length || wants.includes(name);
const data = (path: string, type: string) => `data:${type};base64,${readFileSync(ROOT + path).toString('base64')}`;
const kb = (path: string) => `${path} ${Math.round(statSync(ROOT + path).size / 1000)} kB`;

/** Where each phase poses for its picture. */
const STILLS: Record<string, string> = { violao: 'infancia-32.4', noar: 'programas-32.8', conversor: 'conversor-9', cidade: 'cidade-21.5', habilidades: 'paineis-8', pix: 'pix-5.5', formacao: 'formacao-12.4', loja: 'loja-19.2', piano: 'piano-16.5', show: 'show-32.4' };

/** Turns a picture into WebP or JPEG inside the browser, which already knows how. */
async function pack(browser: Browser, from: string, to: string, type: string, quality: number): Promise<void> {
  const page = await browser.newPage();
  const text = await page.evaluate(async ([url, kind, q]) => {
    const image = await createImageBitmap(await (await fetch(url as string)).blob());
    const canvas = new OffscreenCanvas(image.width, image.height);
    canvas.getContext('2d')!.drawImage(image, 0, 0);
    const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: kind as string, quality: q as number })).arrayBuffer());
    let out = '';
    for (const byte of bytes) out += String.fromCharCode(byte);
    return btoa(out);
  }, [data(from, 'image/png'), type, quality]);
  await page.close();
  writeFileSync(ROOT + to, Buffer.from(text, 'base64'));
  console.log(kb(to));
}

const shoot = (args: string[]) => run('node', ['studio/shoot.ts', ...args], { cwd: ROOT });
if (wish('stills')) {
  await Promise.all([
    shoot([...Object.values(STILLS).map((at) => `${at.replace('-', ':')}:1200:675:1`), '--tag=-still', '--state={"lit":1}']),
    shoot(['titulo:0:1200:436:1', '--rest=1', '--tag=-still', '--state={"on":1,"pull":1}']),
  ]);
}
const browser = await chromium.launch({ channel: 'chrome' });
if (wish('badges')) {
  // The badges of the Itaú, from their drawings.
  await Promise.all(readdirSync(`${ROOT}studio/badges`).filter((f) => f.endsWith('.svg')).map(async (file) => {
    const page = await browser.newPage({ viewport: { width: 600, height: 600 } });
    await page.setContent(`<style>body{margin:0}svg{display:block;width:600px;height:600px}</style>${readFileSync(`${ROOT}studio/badges/${file}`, 'utf8')}`);
    const shot = `studio/out/${file.replace('.svg', '.png')}`;
    await page.screenshot({ path: ROOT + shot, omitBackground: true });
    await page.close();
    await pack(browser, shot, `public/images/${file.replace('.svg', '.webp')}`, 'image/webp', 0.9);
  }));
}
if (wish('stills')) {
  mkdirSync(`${ROOT}public/stills`, { recursive: true });
  await Promise.all(Object.entries(STILLS).map(([phase, at]) => pack(browser, `studio/out/${at}-wide-still.png`, `public/stills/${phase}.webp`, 'image/webp', 0.8)));
}
if (wish('share')) {
  mkdirSync(`${ROOT}public/share`, { recursive: true });
  const font = (family: string, path: string) => `@font-face{font-family:${family};font-weight:100 900;font-stretch:50% 150%;src:url(${data(path, 'font/woff2')})}`;
  const fonts = font('Sign', 'node_modules/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2') + font('Text', 'node_modules/@fontsource-variable/instrument-sans/files/instrument-sans-latin-standard-normal.woff2');
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const l of LANGUAGES) {
    const w = WORDS[l];
    for (const kind of ['jogo', 'resumo'] as const) {
      const [picture, title, text] = kind === 'jogo' ? ['studio/out/titulo-0-wide-still.png', '', w.meta.title.split(':')[1].trim()] : ['studio/out/pix-5.5-wide-still.png', w.page.title, w.name];
      await page.setContent(`<style>${fonts}body{margin:0;width:1200px;height:630px;background:url(${data(picture, 'image/png')}) ${kind === 'jogo' ? 'top/100% auto no-repeat' : 'center/cover'};position:relative;overflow:hidden}
        div{position:absolute;left:0;right:0;bottom:0;padding:36px 56px 44px;background:#071826;color:#f4f8f9;border-top:6px solid #5fe0d2}
        b{font:640 54px/1.05 Sign;font-stretch:118%;display:block}b::first-letter{text-transform:uppercase}p{font:600 31px/1.25 Text;margin:12px 0 0}</style>
        <div><b>${kind === 'jogo' ? text : `${title}: ${text}`}</b><p>${w.role}</p></div>`);
      await page.evaluate(() => document.fonts.ready);
      const path = `public/share/${kind}-${l}.jpg`;
      await page.screenshot({ path: ROOT + path, type: 'jpeg', quality: 84 });
      console.log(kb(path));
    }
  }
}
if (wish('pdf')) {
  mkdirSync(`${ROOT}public/pdf`, { recursive: true });
  const names = { pt: 'guilherme-ruiz-curriculo', en: 'guilherme-ruiz-resume', es: 'guilherme-ruiz-curriculum' };
  await Promise.all(LANGUAGES.map(async (l) => {
    const page = await browser.newPage();
    await page.goto(`${process.env['SITE'] ?? 'http://127.0.0.1:4300'}/${PATHS.resume[l]}`);
    await page.evaluate(() => document.fonts.ready);
    const path = `public/pdf/${names[l]}.pdf`;
    await page.pdf({ path: ROOT + path, format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true, outline: true });
    console.log(kb(path));
  }));
}
await browser.close();
