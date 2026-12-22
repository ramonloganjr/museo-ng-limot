/** npm run shots -- <out folder> <widths> <paths...>  Options: --dark --lite --nojs --full --scroll */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { serve } from './serve.ts';

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const [out = 'shots', widths = '360,1440', ...paths] = args.filter((a) => !a.startsWith('--'));
mkdirSync(out, { recursive: true });
const HEIGHT: Record<number, number> = { 280: 653, 360: 740, 768: 1024, 1440: 900, 2560: 1440 };
const { url, close } = await serve('dist');
const jobs = paths.flatMap((p) => widths.split(',').map((w) => ({ p, w: Number(w) })));
const run = async ({ p, w }: (typeof jobs)[number]) => {
  // One browser each: full-page captures collide when pages share a headless shell.
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: w, height: HEIGHT[w] ?? 900 }, colorScheme: flag('dark') ? 'dark' : 'light', javaScriptEnabled: !flag('nojs'), reducedMotion: flag('full') && !flag('scroll') ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
  if (flag('lite')) await ctx.addInitScript(() => localStorage.setItem('museo:lite', '1'));
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url + p, { waitUntil: 'load' });
  if (!flag('nojs')) await page.evaluate(() => document.fonts.ready.then(() => undefined));
  if (flag('scroll')) {
    await page.waitForTimeout(1200);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 500) { await page.mouse.wheel(0, 500); await page.waitForTimeout(40); }
    await page.evaluate(() => scrollTo(0, 0));
  }
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const name = `${p.replace(/^\/|\/$/g, '').replaceAll('/', '_') || 'lobby'}-${w}${flag('dark') ? '-dark' : ''}${flag('lite') ? '-lite' : ''}${flag('nojs') ? '-nojs' : ''}.png`;
  // Parallel captures can collide in the headless shell, so a failed one is taken again.
  const shoot = () => page.screenshot({ path: join(out, name), fullPage: flag('full') });
  await shoot().catch(async () => { await page.waitForTimeout(400); await shoot(); });
  console.log(name, over > 0 ? `OVERFLOWS by ${over}px` : 'ok', errors.length ? errors.slice(0, 3) : '');
  await browser.close();
};
for (let i = 0; i < jobs.length; i += 6) await Promise.all(jobs.slice(i, i + 6).map(run));
await close();
