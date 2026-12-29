// node e2e/measure.ts [load|run] [address]: the numbers of the README. It needs a graphics card.
// load: a middling phone (processor 4 times slower, 1.6 Mb/s, 150 ms). run: the whole way, frame by frame.
import { type Browser, type Page, chromium } from 'playwright';

const [what = 'load', base = 'http://127.0.0.1:4300/'] = process.argv.slice(2);
const browser: Browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const watch = (page: Page) => page.addInitScript(() => {
  const m = ((window as any).m = { lcp: 0, what: '', cls: 0, inp: 0, slow: '' });
  new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) { m.lcp = e.startTime; m.what = `${e.element?.tagName}.${e.element?.className}`; } }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) if (e.interactionId && e.duration > m.inp) { m.inp = e.duration; m.slow = `${e.name} ${e.target?.className}`; } }).observe({ type: 'event', durationThreshold: 16, buffered: true } as PerformanceObserverInit);
});

if (what === 'load') {
  for (const path of ['', 'resumo/']) {
    const page = await (await browser.newContext(phone)).newPage();
    await watch(page);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    let bytes = 0;
    cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));
    await page.goto(base + path, { waitUntil: 'load' });
    const text = bytes;
    if (!path) {
      await page.waitForSelector('app-game.drawn', { timeout: 60_000 });
      console.log('3D', Math.round(await page.evaluate(() => performance.now())), 'ms,', Math.round(bytes / 1000), 'kB');
      await page.getByRole('button', { name: 'Começar' }).tap();
      await page.waitForTimeout(2500);
      await page.getByRole('button', { name: /Setlist/ }).tap();
      await page.waitForTimeout(500);
      await page.locator('dialog').getByRole('button', { name: 'Fechar' }).tap();
      await page.waitForTimeout(500);
    }
    console.log(`/${path}`, Math.round(text / 1000), 'kB', JSON.stringify(await page.evaluate(() => (window as any).m)));
  }
} else {
  const slow = Number(process.env['SLOW'] ?? 1);
  const wide = process.env['WIDE'];
  const page = await (await browser.newContext(wide ? { viewport: { width: 1440, height: 810 }, deviceScaleFactor: 2 } : phone)).newPage();
  await page.goto(base);
  await page.waitForSelector('app-game.drawn', { timeout: 60_000 });
  if (slow > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow });
  const out = await page.evaluate(async () => {
    const seconds = 45;
    const height = document.documentElement.scrollHeight - innerHeight;
    const by: Record<string, number[]> = {};
    const start = performance.now();
    let last = start;
    await new Promise<void>((done) => requestAnimationFrame(function step(now) {
      const t = (now - start) / 1000 / seconds;
      const name = document.querySelector('app-hud .set span')!.textContent!;
      (by[name] ??= []).push(now - last);
      last = now;
      scrollTo(0, t * height);
      if (t < 1) requestAnimationFrame(step); else done();
    }));
    return Object.entries(by).map(([name, all]) => { const s = all.toSorted((a, b) => a - b); return `${name}: ${(1000 / (all.reduce((a, b) => a + b) / all.length)).toFixed(0)} quadros/s, p95 ${s[Math.floor(s.length * 0.95)].toFixed(0)} ms, pior ${s.at(-1)!.toFixed(0)} ms`; });
  });
  console.log(out.join('\n'));
}
await browser.close();
