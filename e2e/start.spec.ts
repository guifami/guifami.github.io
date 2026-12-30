// The game has to open every time, and not only on the first visit with everything in order.
import { type Page, expect, test } from '@playwright/test';

const drawn = (page: Page, timeout = 25_000) => page.waitForSelector('app-game.drawn', { timeout });
const start = (page: Page) => page.getByRole('button', { name: 'Começar' });
const reading = (page: Page) => page.evaluate(() => !document.documentElement.classList.contains('game'));
/** Breaks what matches, as many times as asked, and then lets it pass. */
const breaks = async (page: Page, what: RegExp, times = Infinity) => {
  const count = { asked: 0 };
  await page.route(what, (route) => (count.asked++ < times ? route.fulfill({ status: 404, body: 'gone' }) : route.continue()));
  return count;
};
/** Nothing on the page asks to wait anymore. */
const arrived = (page: Page) => expect.poll(() => page.evaluate(() => document.querySelector('.wait') ? 'waiting' : document.querySelector('.notice')?.textContent), { timeout: 20_000 }).toBe('');
/** The world really follows the visitor: a figure frozen on the screen would not do. */
const walks = async (page: Page) => {
  const sign = page.locator('app-hud .set span').first();
  await page.evaluate(() => (location.hash = 'cidade'));
  await expect(sign).toHaveText('Carreira Profissional', { timeout: 15_000 });
  await arrived(page);
};

test.describe('the game opens @gpu', () => {
  test('on the second visit, on a reload, and with another tab open', async ({ page, context }) => {
    await page.goto('/');
    await drawn(page);
    await start(page).click();
    await page.reload();
    await drawn(page);
    const other = await context.newPage();
    await other.goto('/');
    await drawn(other);
    await walks(other);
  });

  test('again after the pages to read, by going back or by the door of the profile', async ({ page }) => {
    await page.goto('/');
    await drawn(page);
    await page.getByRole('button', { name: /Setlist/ }).click();
    await page.getByRole('link', { name: 'Ler sem jogar' }).click();
    await expect(page).toHaveURL(/\/perfil\/?$/);
    await expect(page.locator('h1')).toBeVisible();
    await page.goBack();
    await drawn(page);
    await walks(page);
    // The résumé opens at its top, and who goes back finds the story where it was.
    const depth = () => page.evaluate(() => Math.round(scrollY));
    const before = await depth();
    expect(before).toBeGreaterThan(3000);
    const resume = page.locator('app-hud').getByRole('link', { name: 'Currículo' });
    await resume.click();
    await expect(page).toHaveURL(/\/curriculo\/?$/);
    await expect.poll(depth).toBe(0);
    await page.goBack();
    await drawn(page);
    await expect.poll(depth).toBe(before);
    await resume.click();
    await expect(page).toHaveURL(/\/curriculo\/?$/);
    await page.locator('app-bar').getByRole('link', { name: 'Versão jogável' }).click();
    await drawn(page);
    await start(page).click();
    await expect(page.getByRole('button', { name: 'Desligar o som' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 10_000 }).toBeGreaterThan(100);
  });

  test('with a photograph of the cover while the 3D is on its way, and the lights wait for it', async ({ page }) => {
    let arrive = (): void => undefined;
    const late = new Promise<void>((done) => (arrive = done));
    await page.route(/world\/titulo/, async (route) => { await late; await route.continue(); });
    await page.goto('/');
    const photo = page.locator('picture.photo');
    await expect(photo).toHaveCSS('opacity', '1');
    // The letters are in the photograph: two names, one over the other, would be a mess.
    await expect(page.locator('.hero h1')).toHaveCSS('opacity', '0');
    await start(page).click();
    await page.waitForTimeout(2500);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    arrive();
    await drawn(page);
    await expect(photo).toBeHidden();
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 15_000 }).toBeGreaterThan(100);
  });

  test('with a line that says how much is missing, for who starts before everything is there', async ({ page }) => {
    let arrive = (): void => undefined;
    const late = new Promise<void>((done) => (arrive = done));
    // The cover is there, and the first room is still on its way.
    await page.route(/world\/infancia/, async (route) => { await late; await route.continue(); });
    await page.goto('/');
    const line = page.getByRole('progressbar', { name: 'Montando o palco' });
    await drawn(page);
    await expect(line).toHaveCount(0);
    await start(page).click();
    await expect(line).toBeVisible();
    await expect(page.locator('.hero')).toBeHidden();
    const part = async () => Number(await line.getAttribute('aria-valuenow'));
    expect(await part()).toBeGreaterThan(20);
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(1200);
    await page.keyboard.up('ArrowRight');
    expect(await part()).toBeLessThan(100);
    // Nobody walks into a room that is not there.
    expect(await page.evaluate(() => scrollY)).toBe(0);
    arrive();
    await expect(line).toHaveCount(0, { timeout: 20_000 });
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 15_000 }).toBeGreaterThan(100);
  });

  test('without the photograph of the cover for who arrives in the middle of the story', async ({ page }) => {
    await page.goto('/#cidade');
    await drawn(page);
    await expect(page.locator('picture.photo')).toHaveCount(0);
    await expect(page.locator('app-hud .set span').first()).toHaveText('Carreira Profissional', { timeout: 15_000 });
  });

  test('for who had asked to read in an older version', async ({ page }) => {
    await page.addInitScript(() => [localStorage, sessionStorage].forEach((it) => it.setItem('plugado.mode', 'read')));
    await page.goto('/');
    await drawn(page);
  });

  for (const [name, what] of [['page', /\/main-[^/]*\.js/], ['3D', /\/chunk-[^/]*\.js/]] as const) test(`when an old copy asks for a script of the ${name} that is not there anymore`, async ({ page }) => {
    await breaks(page, what, 1);
    await page.goto('/');
    await drawn(page);
    await walks(page);
  });

  test('when a set does not come at once', async ({ page }) => {
    const title = await breaks(page, /world\/titulo\.bin/, 2);
    const other = await breaks(page, /world\/infancia\.bin/, 4);
    await page.goto('/');
    await drawn(page);
    await expect.poll(() => other.asked, { timeout: 20_000 }).toBeGreaterThan(4);
    expect(title.asked).toBe(3);
    await page.evaluate(() => (location.hash = 'violoes'));
    await arrived(page);
  });

  test('when WebGPU does not answer', async ({ page }) => {
    await page.addInitScript(() => 'GPU' in window && ((window as any).GPU.prototype.requestAdapter = () => new Promise(() => undefined)));
    await page.goto('/');
    await expect(page.locator('.notice')).toHaveText('Montando o palco…', { timeout: 6000 });
    await drawn(page);
    await walks(page);
  });

  test('when WebGPU refuses, and when there is none', async ({ page, context }) => {
    await page.addInitScript(() => 'GPU' in window && ((window as any).GPU.prototype.requestAdapter = async () => null));
    await page.goto('/');
    await drawn(page);
    const none = await context.newPage();
    await none.addInitScript(() => Reflect.deleteProperty(Navigator.prototype, 'gpu'));
    await none.goto('/');
    await drawn(none);
    await walks(none);
  });

  test('when WebGPU says that it drew, and the screen is empty', async ({ page }) => {
    await page.addInitScript(() => 'GPUQueue' in window && ((window as any).GPUQueue.prototype.submit = () => undefined));
    await page.goto('/');
    await drawn(page);
    await walks(page);
  });

  test('again when the graphics card is lost', async ({ page }) => {
    await page.addInitScript(() => {
      if (!('GPUAdapter' in window)) return;
      const ask = (window as any).GPUAdapter.prototype.requestDevice;
      (window as any).GPUAdapter.prototype.requestDevice = async function (...it: unknown[]) {
        const device = await ask.apply(this, it);
        Object.defineProperty(device, 'lost', { value: new Promise((lose) => ((window as any).lose = () => lose({ reason: 'unknown', message: 'The computer slept' }))) });
        return device;
      };
    });
    await page.goto('/');
    await drawn(page);
    await page.locator('.world canvas').evaluate((it) => (it.id = 'lost'));
    await page.evaluate(() => (window as any).lose());
    await expect(page.locator('.world canvas:not(#lost)')).toBeVisible();
    await expect(page.locator('#lost')).toHaveCount(0);
    await walks(page);
  });

  test('again when WebGL is lost', async ({ page }) => {
    await page.goto('/?webgl');
    await drawn(page);
    await page.locator('.world canvas').evaluate((it: HTMLCanvasElement) => (it.id = 'lost') && it.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
    await expect(page.locator('.world canvas:not(#lost)')).toBeVisible();
    await walks(page);
    expect(await reading(page)).toBe(false);
  });

  test('for who asked the system for less movement, but only after the button', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('.notice')).toContainText('versão para ler');
    await start(page).click();
    await drawn(page);
  });
});

test.describe('when nothing works, the page is still there to read', () => {
  test('without the script of the page', async ({ page }) => {
    const main = await breaks(page, /\/main-[^/]*\.js/);
    await page.goto('/');
    await expect.poll(() => reading(page)).toBe(true);
    await page.waitForTimeout(500);
    expect(main.asked).toBe(2);
    await expect(page.getByRole('heading', { name: 'Carreira Profissional' })).toBeVisible();
    await start(page).click();
    await expect.poll(() => main.asked).toBeGreaterThan(2);
  });

  test('without the 3D, and says what to do', async ({ page }) => {
    const parts = await breaks(page, /world\/.*\.bin/);
    await page.goto('/');
    await expect(page.locator('.notice')).toContainText('não carregou', { timeout: 30_000 });
    expect(await reading(page)).toBe(true);
    await page.unroute(/world\/.*\.bin/);
    expect(parts.asked).toBeGreaterThan(0);
    await start(page).click();
    await page.waitForLoadState();
    await expect.poll(() => reading(page)).toBe(false);
  });

  test('without any way to draw', async ({ page }) => {
    await page.addInitScript(() => {
      Reflect.deleteProperty(Navigator.prototype, 'gpu');
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('/');
    await expect(page.locator('.notice')).toContainText('não desenha em 3D');
    await start(page).click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  });
});
