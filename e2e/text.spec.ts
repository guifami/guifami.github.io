import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

const PAGES = ['/', '/en/', '/es/', '/resumo/', '/en/resume/', '/es/resumen/', '/nada-aqui'];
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
    page.on('request', (r) => { if (/world\/|three|models\//.test(r.url())) heavy.push(r.url()); });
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

  test('the Cão answers with a source, and shows what is typed as text', async ({ page }) => {
    const sent: string[] = [];
    page.on('request', (r) => { if (r.method() !== 'GET' || r.url().includes('Jô')) sent.push(r.url()); });
    await page.goto('/');
    await page.getByRole('button', { name: 'Perguntar ao Cão' }).click();
    const box = page.getByLabel('Sua pergunta');
    await expect(box).toBeFocused();
    await box.fill('Ele foi no Programa do Jô?');
    await box.press('Enter');
    await expect(page.locator('app-dog .answer')).toContainText('28 de agosto de 2013');
    await expect(page.locator('app-dog a').first()).toHaveAttribute('href', /globoplay\.globo\.com/);
    await box.fill('<img src=x onerror="window.hacked=1">');
    await box.press('Enter');
    await expect(page.locator('app-dog .asked')).toContainText('<img src=x');
    await expect(page.locator('app-dog')).toContainText('Nada do que você escreve sai daqui.');
    expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
    expect(await tidy(page)).toEqual([]);
    expect(sent).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.locator('app-dog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Perguntar ao Cão' })).toBeFocused();
  });

  test('the repositories of a project stay in a line, and say which part they are', async ({ page }) => {
    for (const path of ['/', '/resumo/']) {
      await page.goto(path);
      const list = page.locator('app-repos').filter({ hasText: 'break-my-prod-api' });
      await expect(list.locator('.side')).toHaveText(['Frontend', 'Backend']);
      const boxes = async (what: string) => list.locator(what).evaluateAll((all) => all.map((e) => { const { left, right, top, bottom } = e.getBoundingClientRect(); return { left, right, top, bottom }; }));
      const [links, sides] = [await boxes('a'), await boxes('.side')];
      expect(links[0].left).toBeCloseTo(links[1].left, 0);
      expect(sides[0].left).toBeCloseTo(sides[1].left, 0);
      expect(sides[0].right).toBeCloseTo(sides[1].right, 0);
      expect(links[1].top).toBeGreaterThanOrEqual(links[0].bottom);
      // Each name in one line only.
      for (const a of await list.locator('a').all()) expect(await a.evaluate((e) => { const range = document.createRange(); range.selectNodeContents(e.firstChild!); return range.getClientRects().length; })).toBe(1);
    }
  });

  test('the crates have a search', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Buscar nos discos').fill('pix');
    await expect(page.locator('app-crates')).toContainText('PIX Payments');
    await expect(page.locator('app-crates')).not.toContainText('Pokédex');
    await page.getByLabel('Buscar nos discos').fill('zzz');
    await expect(page.locator('app-crates')).toContainText('Nenhum disco');
  });

  test('a job post is compared here, and shown without a score', async ({ page }) => {
    await page.goto('/resumo/');
    await page.getByLabel('Descrição da vaga').fill('Java, Rust e React <script>window.hacked=1</script>');
    await page.getByRole('button', { name: 'Comparar' }).click();
    const list = page.locator('app-vacancy [role=status]');
    await expect(list).toContainText('Rust');
    await expect(list).not.toContainText('%');
    expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
    expect(await tidy(page)).toEqual([]);
  });
});

test('works without JavaScript', async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto(new URL('/en/', baseURL).href);
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Raul Gil' })).toBeVisible();
});

test('speaks to search engines, messengers and agents', async ({ request }) => {
  for (const path of PAGES.slice(0, 6)) {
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
