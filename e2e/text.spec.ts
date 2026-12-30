import { inflateRawSync } from 'node:zlib';
import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

const GAME = ['/', '/en/', '/es/'];
const PROFILE = ['/perfil/', '/en/profile/', '/es/perfil/'];
const BRIEF = ['/resumo/', '/en/brief/', '/es/resumen/'];
const RESUME = ['/curriculo/', '/en/resume/', '/es/curriculum/'];
const PAGES = [...GAME, ...PROFILE, ...BRIEF, ...RESUME, '/nada-aqui'];
/** The text of a Word file, as a program that knows nothing about Word would take it: from the first to the last word, one paragraph in each line. */
const wordsOf = (file: Buffer): string => {
  const at = file.indexOf('word/document.xml') - 30;
  const [size, name, more] = [file.readUInt32LE(at + 18), file.readUInt16LE(at + 26), file.readUInt16LE(at + 28)];
  const from = at + 30 + name + more;
  const xml = inflateRawSync(file.subarray(from, from + size)).toString('utf8');
  expect(xml).not.toMatch(/<w:(tbl|drawing|pict|txbxContent)\b/);
  return xml.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
};
const tidy = async (page: Page) => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`);

test.describe('without movement', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const path of PAGES) test(`${path} is accessible, fits the screen and has no error`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/nada-aqui')) errors.push(`${r.status()} ${r.url()}`); });
    await page.goto(path);
    expect(await tidy(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(await page.locator('h1').count()).toBe(1);
    expect(errors).toEqual([]);
  });

  test('loads no 3D, and still tells everything', async ({ page }) => {
    const heavy: string[] = [];
    page.on('request', (r) => { if (/world\/|three|noite-/.test(r.url())) heavy.push(r.url()); });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Programa do Jô' })).toBeVisible();
    await expect(page.locator('#violao img')).toBeVisible();
    expect(heavy).toEqual([]);
  });

  test('YouTube only enters after a click', async ({ page, baseURL }) => {
    const outside: string[] = [];
    page.on('request', (r) => { if (!r.url().startsWith(new URL(baseURL!).origin) && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
    await page.route(/youtube/, (route) => route.fulfill({ body: 'video' }));
    await page.goto('/');
    await page.locator('[id="o-meu-cao"] summary').click();
    expect(outside).toEqual([]);
    await page.locator('[id="o-meu-cao"] app-video a').first().click();
    await expect.poll(() => outside.length).toBeGreaterThan(0);
    for (const url of outside) expect(new URL(url).hostname).toBe('www.youtube-nocookie.com');
  });

  test('the Incident waits for a person', async ({ page }) => {
    await page.goto('/#incidente');
    const panel = page.locator('app-incident');
    await panel.getByRole('button', { name: 'Pelo serviço mais lento' }).click();
    await panel.getByRole('button', { name: 'Pedir para olhar de novo' }).click({ timeout: 15_000 });
    await panel.getByRole('button', { name: 'Aprovar a correção' }).click({ timeout: 15_000 });
    await expect(panel).toContainText('quem decidiu foi uma pessoa');
  });

  test('the diploma and the certificate open over the page, and close with Escape', async ({ page }) => {
    await page.goto('/');
    for (const [id, name, wide] of [['uscs', 'Ver o diploma', 1500], ['mit', 'Ver o certificado', 1500]] as const) {
      const open = page.locator(`[id="${id}"]`).getByRole('link', { name });
      await open.click();
      const sheet = page.getByRole('dialog', { name });
      await expect.poll(() => sheet.locator('img').evaluate((it: HTMLImageElement) => it.naturalWidth)).toBe(wide);
      const box = (await sheet.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height);
      expect(await tidy(page)).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(sheet).toHaveCount(0);
      await expect(open).toBeFocused();
    }
    // This course goes on until 2027: there is nothing to show yet.
    await expect(page.locator('[id="insper"]')).toContainText('Em andamento');
    await expect(page.locator('[id="insper"] app-paper')).toHaveCount(0);
  });

  test('the repositories of a project stay in a line, and say which part they are', async ({ page }) => {
    await page.goto('/');
    const list = page.locator('app-repos').filter({ hasText: 'break-my-prod-web' }).filter({ hasText: 'break-my-prod-api' });
    await expect(list.locator('.side')).toHaveText(['Frontend', 'Backend']);
    const boxes = async (what: string) => list.locator(what).evaluateAll((all) => all.map((e) => { const { left, right, top, bottom } = e.getBoundingClientRect(); return { left, right, top, bottom }; }));
    const [links, sides] = [await boxes('a'), await boxes('.side')];
    expect(links[0].left).toBeCloseTo(links[1].left, 0);
    expect(sides[0].left).toBeCloseTo(sides[1].left, 0);
    expect(sides[0].right).toBeCloseTo(sides[1].right, 0);
    expect(links[1].top).toBeGreaterThanOrEqual(links[0].bottom);
    // Each name in one line only.
    for (const a of await list.locator('a').all()) expect(await a.evaluate((e) => { const range = document.createRange(); range.selectNodeContents(e.firstChild!); return range.getClientRects().length; })).toBe(1);
    await page.goto('/perfil/');
    for (const [name, side] of [['break-my-prod-web', 'Frontend'], ['break-my-prod-api', 'Backend']]) await expect(page.getByRole('link', { name, exact: false })).toContainText(side);
  });

  test('the pages to read lead to each other, to the game and to the other languages', async ({ page }) => {
    await page.goto('/');
    await page.locator('.ways').getByRole('link', { name: 'Tenho 30 segundos' }).click();
    await expect(page).toHaveURL(/\/resumo\/?$/);
    // Read in one look: one screen on a computer, and less than two on a phone.
    expect(await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toBeLessThan(page.viewportSize()!.width > 1000 ? 1.05 : 2);
    await page.getByRole('link', { name: 'Perfil completo' }).click();
    await expect(page).toHaveURL(/\/perfil\/?$/);
    const bar = page.locator('app-bar');
    await bar.getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(/\/en\/profile\/?$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await bar.getByRole('link', { name: 'Résumé' }).click();
    await expect(page).toHaveURL(/\/en\/resume\/?$/);
    await bar.getByRole('link', { name: 'Playable version' }).click();
    await expect(page).toHaveURL(/\/en\/?$/);
    await expect(page.locator('.ways').getByRole('link', { name: 'I have 30 seconds' })).toBeVisible();
  });

  test('each page to read opens at its top, and going back returns to the same place', async ({ page }) => {
    const depth = () => page.evaluate(() => Math.round(scrollY));
    const bar = page.locator('app-bar');
    await page.goto('/perfil/');
    // A step of the way up leads to its job.
    await page.locator('.climb a').first().click();
    await expect.poll(() => page.locator('.jobs article').last().evaluate((e) => Math.round(e.getBoundingClientRect().top))).toBeLessThan(200);
    const before = await depth();
    expect(before).toBeGreaterThan(500);
    await page.evaluate(() => document.querySelector<HTMLElement>('app-bar .pages a[href*="curriculo"]')!.click());
    await expect(page).toHaveURL(/\/curriculo\/?$/);
    await expect.poll(depth).toBe(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/perfil\/?#/);
    await expect.poll(depth).toBe(before);
    // Another language stays at the same part of the page.
    await bar.getByRole('link', { name: 'English' }).evaluate((a: HTMLElement) => a.click());
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    expect(await depth()).toBeGreaterThan(500);
  });

  test('the profile shows sharp pictures, and all of them arrive', async ({ page }) => {
    await page.goto('/perfil/');
    const pictures = page.locator('main img');
    // Four projects, the CD and the cover of the game.
    expect(await pictures.count()).toBe(6);
    for (const it of await pictures.all()) {
      await it.scrollIntoViewIfNeeded();
      await expect.poll(() => it.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeTruthy();
      // At least as many pixels as the screen shows.
      const [has, needs] = await it.evaluate(async (i: HTMLImageElement) => [(await createImageBitmap(await (await fetch(i.currentSrc)).blob())).width, i.getBoundingClientRect().width * Math.min(2, devicePixelRatio)]);
      expect(has, await it.getAttribute('src') ?? '').toBeGreaterThanOrEqual(needs * 0.95);
    }
  });

  test('there is a résumé for each kind of job, in a PDF and in a Word file that any program can read', async ({ page }) => {
    const titles = { '/curriculo/': ['Resumo profissional', 'Experiência profissional', 'Habilidades técnicas', 'Formação acadêmica'], '/en/resume/': ['Professional Summary', 'Professional Experience', 'Technical Skills', 'Education'], '/es/curriculum/': ['Resumen profesional', 'Experiencia profesional', 'Habilidades técnicas', 'Formación académica'] };
    for (const path of RESUME) {
      await page.goto(path);
      const files = await page.locator('.files a').evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href));
      expect(files.map((url) => url.split('.').at(-1))).toEqual(['pdf', 'docx', 'pdf', 'docx', 'pdf', 'docx']);
      for (const url of files) {
        const file = await (await page.request.get(url)).body();
        if (url.endsWith('.pdf')) { expect(file.subarray(0, 5).toString('latin1')).toBe('%PDF-'); expect(file.length).toBeLessThan(300_000); continue; }
        const text = wordsOf(file);
        const lines = text.split('\n').map((it) => it.trim());
        expect(lines[0]).toBe('Guilherme Ruiz da Silva');
        // Who reads it finds how to answer, but no telephone.
        expect(lines[2]).toContain('gutu.ruiz.silva@gmail.com');
        expect(text).not.toMatch(/\(?\b\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/);
        const order = titles[path as keyof typeof titles].map((it) => lines.indexOf(it));
        expect(order.every((at, i) => at > (order[i - 1] ?? 0)), `${url}: ${order}`).toBe(true);
        // Each job says its company, its place and its months.
        expect(text.match(/Bradesco/g)!.length).toBeGreaterThan(1);
        expect(text).toMatch(/(10\/2025|Oct 2025) – (atual|Present|actualidad)/);
      }
    }
  });

  test('the page of the résumé shows the version that was chosen', async ({ page }) => {
    await page.goto('/curriculo/');
    const paper = page.locator('.paper');
    await expect(paper.locator('.headline')).toContainText('Tech Lead');
    await page.locator('.versions').getByRole('link', { name: 'Backend Java', exact: true }).click();
    await expect(paper.locator('.headline')).toContainText('Backend');
    await expect(page.locator('.versions li.on')).toHaveCount(1);
    // The choice goes along to another language, and it has an address of its own.
    await page.locator('.others').getByRole('link', { name: 'English' }).click();
    await expect(page).toHaveURL(/\/en\/resume\/?#backend-java$/);
    await expect(paper.locator('.headline')).toContainText('Backend');
  });

  test('the other projects have a search', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Buscar nos projetos').fill('pix');
    await expect(page.locator('app-crates')).toContainText('PIX Payments');
    await expect(page.locator('app-crates')).not.toContainText('Pokédex');
    await page.getByLabel('Buscar nos projetos').fill('zzz');
    await expect(page.locator('app-crates')).toContainText('Nenhum projeto');
  });
});

test('works without JavaScript', async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto(new URL('/en/', baseURL).href);
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Raul Gil' })).toBeVisible();
});

test('speaks to search engines, messengers and agents', async ({ request }) => {
  for (const path of PAGES.slice(0, -1)) {
    const html = await (await request.get(path)).text();
    expect(html).toContain('rel="canonical"');
    expect(html.match(/hreflang=/g)!.length).toBeGreaterThanOrEqual(4);
    expect(html).toContain('"@type":"Person"');
    const image = /property="og:image" content="([^"]+)"/.exec(html)![1];
    expect((await request.get(new URL(image).pathname)).status()).toBe(200);
  }
  for (const path of ['/sitemap.xml', '/robots.txt', '/llms.txt', '/en/llms.txt', '/resume.json', '/en/resume.json', '/es/resume.json', '/pdf/guilherme-ruiz-curriculo.pdf', '/pdf/guilherme-ruiz-resume.pdf', '/pdf/guilherme-ruiz-curriculum.pdf']) expect((await request.get(path)).status(), path).toBe(200);
  expect((await request.get('/nada-aqui')).status()).toBe(404);
});
