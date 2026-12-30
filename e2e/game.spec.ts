import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

const open = async (page: Page, path = '/') => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
  await page.goto(path);
  await page.waitForSelector('app-game.drawn', { timeout: 30_000 });
  return errors;
};
const place = (page: Page) => page.evaluate(() => scrollY);

test.describe('the game @gpu', () => {
  test('starts with one button, and the name comes before the 3D', async ({ page }) => {
    const errors = await open(page);
    await expect(page.locator('#titulo .role')).toBeVisible();
    await page.getByRole('button', { name: 'Começar' }).click();
    await expect.poll(() => place(page), { timeout: 8000 }).toBeGreaterThan(200);
    await expect(page.getByRole('button', { name: 'Desligar o som' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('starts with the plug too', async ({ page }) => {
    await open(page);
    const box = (await page.locator('.jack').boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    // The socket is in the post at the end of the name: up, and to the right.
    await page.mouse.move(x + 60, y - 190, { steps: 8 });
    await page.mouse.up();
    await expect(page.getByRole('button', { name: 'Desligar o som' })).toBeVisible();
  });

  test('begins with Gui alone, and meets his twin before the first music', async ({ page }) => {
    await open(page, '/#violao');
    await expect(page.locator('.lead.on')).not.toContainText(/Rafa|gêmeo/);
    await page.evaluate(() => (location.hash = 'gemeo'));
    await expect(page.locator('app-fact.near').getByRole('heading')).toHaveText('Rafael, meu irmão gêmeo');
    const twin = await place(page);
    await page.evaluate(() => (location.hash = 'violoes'));
    await expect(page.locator('app-fact.near').getByRole('heading')).toHaveText('O pedido ao Papai Noel');
    expect(await place(page)).toBeGreaterThan(twin);
  });

  test('walks with the keys, both ways', async ({ page }) => {
    await open(page, '/#dupla');
    await expect(page.locator('app-fact.near')).toContainText('Gui e Rafa');
    const before = await place(page);
    await page.keyboard.down('ArrowRight');
    await expect.poll(() => place(page)).toBeGreaterThan(before + 60);
    await page.keyboard.up('ArrowRight');
    await page.waitForTimeout(200);
    const after = await place(page);
    await page.waitForTimeout(300);
    expect(await place(page)).toBe(after);
    await page.keyboard.down('KeyA');
    await expect.poll(() => place(page)).toBeLessThan(after - 60);
    await page.keyboard.up('KeyA');
  });

  test('runs with two presses on the same key, and walks again after that', async ({ page }) => {
    await open(page, '/#cidade');
    /** Pixels in a second with the key held, once the pace is steady. */
    const pace = async (key: string) => {
      await page.waitForTimeout(500);
      return page.evaluate(() => new Promise<number>((done) => {
        const [y, t] = [scrollY, performance.now()];
        setTimeout(() => done(Math.abs(scrollY - y) / (performance.now() - t) * 1000), 700);
      })).finally(() => page.keyboard.up(key));
    };
    for (const key of ['ArrowRight', 'KeyA']) {
      await page.keyboard.down(key);
      const walk = await pace(key);
      await page.waitForTimeout(500);
      await page.keyboard.press(key);
      await page.keyboard.down(key);
      const run = await pace(key);
      expect(run / walk).toBeGreaterThan(1.5);
      await page.waitForTimeout(500);
      await page.keyboard.down(key);
      expect((await pace(key)) / walk).toBeLessThan(1.2);
    }
  });

  test('says how to walk, quietly, until the visitor has done it', async ({ page, isMobile }) => {
    await open(page);
    const hint = page.locator('.hint');
    await expect(hint).toBeVisible();
    await expect(hint).toContainText(isMobile ? 'Deslize o dedo' : 'Role a página ou use as setas');
    expect(await page.evaluate(() => { const [a, b] = ['.hint', '.ways a'].map((q) => document.querySelector(q)!.getBoundingClientRect()); return a.top >= b.bottom || a.left >= b.right; })).toBe(true);
    await page.getByRole('button', { name: 'Começar' }).click();
    await expect.poll(() => place(page), { timeout: 15_000 }).toBeGreaterThan(200);
    // The camera goes the whole avenue alone before it is their turn.
    await expect(hint).toBeVisible({ timeout: 20_000 });
    await page.keyboard.down('ArrowRight');
    await expect(hint).toBeHidden();
    await page.waitForTimeout(5000);
    await page.keyboard.up('ArrowRight');
    await page.waitForTimeout(2200);
    await expect(hint).toBeHidden();
  });

  test('opens every link at the right place, and has no error on the way', async ({ page }) => {
    test.slow();
    const errors = await open(page, '/#violoes');
    for (const id of ['festivais', 'programa-do-jo', 'estagio', 'pix-automatico', 'mit', 'desmonte-uma-ia', 'piano']) {
      await page.evaluate((it) => (location.hash = it), id);
      await expect(page.locator(`app-fact.near[id="${id}"], [id="${id}"] app-fact.near, app-fact.near`).first()).toBeVisible();
      await expect.poll(() => page.evaluate((it) => !!document.querySelector('app-fact.near')?.closest(`[id="${it}"]`), id)).toBe(true);
    }
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect(page.locator('app-contact.near')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('hangs the sign of each checkpoint at its door', async ({ page }) => {
    await open(page, '/#violao');
    for (const [id, title] of [['violao', 'Infância'], ['cidade', 'Carreira Profissional'], ['pix', 'Liderança Técnica'], ['formacao', 'Formação Acadêmica'], ['show', 'Contato']]) {
      await page.evaluate((it) => (location.hash = it), id);
      await expect(page.locator('.lead.on h2')).toHaveText(title);
      await expect(page.locator('app-fact.near')).toHaveCount(0);
      const box = (await page.locator('.lead.on').boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
    }
  });

  test('meets his family on the way to the stage', async ({ page }) => {
    await open(page, '/#pais');
    await expect(page.locator('app-fact.near').getByRole('heading')).toHaveText('Meus pais e minha avó');
  });

  test('has nothing hidden to collect', async ({ page }) => {
    await open(page, '/#dupla');
    await expect(page.locator('app-marks button')).toHaveCount(0);
    await page.getByRole('button', { name: /Setlist/ }).click();
    await expect(page.getByRole('dialog', { name: 'Setlist' })).not.toContainText('Palheta');
  });

  for (const at of ['', '#gemeo', '#dupla', '#cidade', '#estagio', '#skill-java', '#skill-lambda', '#skill-kafka', '#skill-datadog', '#incidente', '#formacao', '#uscs', '#insper', '#portfolio', '#contato']) test(`is accessible at "${at}"`, async ({ page }) => {
    await open(page, `/${at}`);
    await page.waitForTimeout(700);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(' | ')}`)).toEqual([]);
  });

  test('shows the skills by section, with a level only for languages and frameworks', async ({ page }) => {
    await open(page, '/#skill-java');
    const panel = page.locator('app-skills.near');
    await expect(panel.locator('section:not(.away) h3')).toHaveText(['Linguagens']);
    await expect(panel.locator('section:not(.away) .stack li')).toHaveText([/Java\s*Especialista/, /TypeScript\s*Avançado/, /Python\s*Avançado/, /Golang\s*Intermediário/, /C#\s*Intermediário/]);
    await expect(panel.locator('#skill-java .meter .on')).toHaveCount(4);
    await expect(panel.locator('#skill-go .meter .on')).toHaveCount(2);
    // The one in front of him is lit, and leads to where he used it.
    await expect(panel.locator('li.lit')).toHaveAttribute('id', 'skill-java');
    await expect(panel.locator('.used a').first()).toHaveAttribute('href', /^#/);
    await page.evaluate(() => (location.hash = 'skill-datadog'));
    await expect(panel.locator('section:not(.away) h3')).toHaveText(['Observabilidade']);
    await expect(panel.locator('section:not(.away) .stack li')).toHaveText([/Datadog/, /CloudWatch\s*AWS/, /Log Analytics\s*Azure/, /Splunk/, /AppDynamics/, /Grafana/]);
    await page.evaluate(() => (location.hash = 'skill-lambda'));
    await expect(panel.locator('section:not(.away) h3')).toHaveText(['AWS']);
    await expect(panel.getByAltText('Solutions Architect Associate').first()).toBeVisible();
    await expect(panel.getByAltText('Cloud Practitioner').first()).toBeVisible();
    await page.evaluate(() => (location.hash = 'skill-kafka'));
    await expect(panel.locator('section:not(.away) h3')).toHaveText(['Outras tecnologias']);
    const badges = panel.locator('section:not(.away) .proofs li');
    await expect(badges).toHaveText([/Arquitetura de Soluções Expert.*2023/, /RPA Automation Anywhere Expert.*2023/, /Hacka Itaú Pró.*2022/]);
    for (const link of await badges.locator('a').all()) expect(await link.getAttribute('href')).toMatch(/^https:\/\/www\.brasilopenbadge\.com\.br\/pages\/badge\/[0-9a-f]{32}/);
    // The three pictures arrive, and the card shows them whole, without a scroll of its own.
    await expect.poll(() => badges.locator('img').evaluateAll((all) => all.every((i) => (i as HTMLImageElement).naturalWidth === 600))).toBe(true);
    expect(await panel.evaluate((it) => it.scrollHeight - it.clientHeight)).toBeLessThanOrEqual(1);
  });

  test('shows this very site first among the projects, with a door to its code', async ({ page }) => {
    await open(page, '/#portfolio');
    const card = page.locator('app-fact.near');
    await expect(card.getByRole('heading')).toHaveText('Este portfólio');
    await expect(card.getByRole('link', { name: /Ver o código no GitHub/ })).toHaveAttribute('href', 'https://github.com/guifami/guifami.github.io');
  });

  test('ends with three ways to talk, and the e-mail is written on the page', async ({ page }) => {
    await open(page, '/#contato');
    const panel = page.locator('app-contact.near');
    await expect(panel.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute('href', /linkedin\.com/);
    await expect(panel.getByRole('link', { name: /GitHub/ })).toHaveAttribute('href', 'https://github.com/guifami');
    await panel.getByLabel('Assunto').fill('Vaga & café');
    const before = await place(page);
    await panel.getByLabel('Mensagem').click();
    await page.keyboard.type('Oi, Gui! da <b>');
    expect(await place(page)).toBe(before);
    const written = async () => {
      const link = new URL((await panel.getByRole('link', { name: 'Enviar e-mail' }).getAttribute('href'))!);
      return { to: link.protocol + link.pathname, ...Object.fromEntries(link.searchParams) };
    };
    await expect.poll(written).toEqual({ to: 'mailto:gutu.ruiz.silva@gmail.com', subject: 'Vaga & café', body: 'Oi, Gui! da <b>' });
    await expect(panel.getByRole('link', { name: /Gmail/ })).toHaveAttribute('href', /^https:\/\/mail\.google\.com\/mail\/\?view=cm.*su=Vaga%20%26%20caf%C3%A9/);
  });

  test('the music goes on from one phase to the next', async ({ page }) => {
    await page.addInitScript(() => {
      const connect = AudioNode.prototype.connect as (...a: unknown[]) => unknown;
      (AudioNode.prototype as { connect: unknown }).connect = function (this: AudioNode, to: unknown, ...rest: unknown[]) {
        if (to instanceof AudioDestinationNode) {
          const ear = this.context.createAnalyser();
          connect.call(this, ear);
          (globalThis as { ear?: AnalyserNode }).ear = ear;
        }
        return connect.call(this, to, ...rest);
      };
    });
    const loud = () => page.evaluate(async () => {
      const ear = (globalThis as { ear?: AnalyserNode }).ear!;
      const wave = new Float32Array(ear.fftSize);
      let top = 0;
      for (let i = 0; i < 20; i++) { ear.getFloatTimeDomainData(wave); top = Math.max(top, ...wave.map(Math.abs)); await new Promise((r) => setTimeout(r, 50)); }
      return Number.isFinite(top) ? top : -1;
    });
    await open(page);
    await page.getByRole('button', { name: 'Começar' }).click();
    await page.evaluate(() => (location.hash = 'dupla'));
    await page.waitForTimeout(900);
    await page.evaluate(() => scrollBy(0, 150));
    await page.waitForTimeout(700);
    expect(await loud()).toBeGreaterThan(0.01);
    for (const phase of ['cidade', 'portfolio']) {
      await page.evaluate((to) => (location.hash = to), phase);
      await page.waitForTimeout(2500);
      expect(await loud()).toBeGreaterThan(0.01);
    }
  });
});
