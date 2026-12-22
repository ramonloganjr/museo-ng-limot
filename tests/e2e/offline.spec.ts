import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from '../../scripts/serve.ts';
import { expect, ROOM, test } from './helpers.ts';

test.use({ serviceWorkers: 'allow' });

/** Its own copy of the site, so a test can publish a correction. */
let dir = '';
let site: Awaited<ReturnType<typeof serve>>;
test.beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'museo-offline-'));
  cpSync('dist', dir, { recursive: true, filter: (f) => !/[\\/](cards|pagefind)[\\/]/.test(f) });
  site = await serve(dir);
});
test.afterEach(async () => { await site.close(); rmSync(dir, { recursive: true, force: true }); });

/** Polls from here. waitForFunction does not wait for an async check: the promise itself counts as a yes. */
const ready = (page: import('@playwright/test').Page) => expect.poll(() => page.evaluate(async () => {
  await navigator.serviceWorker.ready;
  const c = await caches.open('museo-pages');
  return !!(await c.match(location.pathname)) && !!navigator.serviceWorker.controller;
}), { message: 'the page is kept on the phone', timeout: 15_000 }).toBe(true);

test('a saved room opens offline, with its content date', async ({ page, context }) => {
  await page.goto(site.url + ROOM);
  const button = page.locator('[data-save] button');
  await expect(button).toHaveText(/I-save ang silid na ito \(\d+\sKB\)/);
  const date = /Petsa ng nilalaman: (.+\d{4})/.exec((await page.locator('footer').textContent())!)![1]!;
  await button.click();
  await expect(page.locator('[data-save] [role=status]')).toContainText('Naka-save na');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('main h2')).toHaveCount(8);
  await expect(page.locator('#notice')).toContainText(`Offline ka. Ang binabasa mo ay mula noong ${date}.`);
  // It keeps its own type and layout, not a bare page.
  expect(await page.evaluate(() => document.fonts.check('800 40px Archivo', 'ng'))).toBe(true);
  await context.setOffline(false);
  await page.locator('[data-save] button').click();
  await expect(page.locator('[data-save] [role=status]')).toContainText('Inalis na');
  expect(await page.evaluate(() => caches.has('museo-saved'))).toBe(false);
});

test('a saved recording plays offline, and leaves with its room', async ({ page, context }) => {
  await page.goto(`${site.url}/silid/boses-ng-baha/`);
  const kept = () => page.evaluate(async () => (await (await caches.open('museo-saved')).keys()).map((r) => new URL(r.url).pathname).filter((p) => p.startsWith('/boses/')).length);
  await page.locator('[data-save] button').click();
  await expect(page.locator('[data-save] [role=status]')).toContainText('Naka-save na');
  expect(await kept()).toBe(await page.locator('.band').count());
  await context.setOffline(true);
  await page.reload();
  await page.locator('.band__go').first().click();
  await expect.poll(() => page.locator('audio').first().evaluate((a: HTMLAudioElement) => a.currentTime), { timeout: 15_000 }).toBeGreaterThan(0);
  await context.setOffline(false);
  await page.locator('[data-save] button').click();
  await expect(page.locator('[data-save] [role=status]')).toContainText('Inalis na');
  expect(await page.evaluate(() => caches.has('museo-saved'))).toBe(false);
});
test('Tanong sa Museo answers with no signal at all', async ({ page, context }) => {
  await page.goto(`${site.url}/tanong/`);
  await page.locator('[data-save] button').click();
  await expect(page.locator('[data-save] [role=status]')).toContainText('Naka-save na');
  await context.setOffline(true);
  await page.reload();
  await page.locator('#tanong').fill('Ano ang ghost project?');
  await page.keyboard.press('Enter');
  await expect(page.locator('#sagot h2')).toHaveText('Ghost project');
});

test('a page opened before works offline, and a new one says it is missing', async ({ page, context }) => {
  await page.goto(`${site.url}/orasan/`);
  await ready(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.clock__n')).toBeVisible();
  await page.goto(`${site.url}/metodo/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Wala pa sa phone mo ang pahinang ito');
  await expect(page.locator('[data-kept] a')).toHaveAttribute('href', '/orasan/');
});

test('a corrected fact replaces the saved copy as soon as the signal returns', async ({ page, context }) => {
  await page.goto(site.url + ROOM);
  await page.locator('[data-save] button').click();
  await expect(page.locator('[data-save] [role=status]')).toContainText('Naka-save na');
  await ready(page);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#notice')).toBeVisible();

  const file = join(dir, 'silid/pork-barrel/index.html');
  writeFileSync(file, readFileSync(file, 'utf8').replaceAll('Kathambuhay', 'Kathambuhay (itinama)'));
  const v = JSON.parse(readFileSync(join(dir, 'version.json'), 'utf8'));
  writeFileSync(join(dir, 'version.json'), JSON.stringify({ ...v, version: 'corrected' }));

  await context.setOffline(false);
  await expect(page.locator('#notice'), 'retries until the signal really works').toContainText('May bagong bersiyon ang pahinang ito.', { timeout: 12_000 });
  const saved = await page.evaluate(async (p) => (await (await caches.open('museo-saved')).match(p))!.text(), ROOM);
  expect(saved).toContain('(itinama)');
  await page.getByRole('button', { name: 'Buksan ang bago' }).click();
  await expect(page.locator('main')).toContainText('(itinama)');
});

test('a withdrawn page is removed from the phone', async ({ page, context }) => {
  const path = '/kaso/gamot-na-expired/';
  await page.goto(site.url + path);
  await ready(page);
  await page.goto(`${site.url}/orasan/`);
  await ready(page);
  await context.setOffline(true);
  rmSync(join(dir, 'kaso/gamot-na-expired'), { recursive: true });
  writeFileSync(join(dir, 'version.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(dir, 'version.json'), 'utf8')), version: 'withdrawn' }));
  await context.setOffline(false);
  await expect.poll(() => page.evaluate(async (p) => !!(await (await caches.open('museo-pages')).match(p)), path)).toBe(false);
});

test('a shared year page is never kept on the phone', async ({ page }) => {
  await page.goto(`${site.url}/orasan/`);
  await ready(page);
  await page.goto(`${site.url}/panahon/1998/`);
  await page.waitForTimeout(800);
  const kept = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => r.url)))).flat());
  expect(kept.filter((u) => u.includes('1998'))).toEqual([]);
});

test('"erase everything" really does', async ({ page }) => {
  await page.goto(`${site.url}/metodo/privacy/`);
  await ready(page);
  await page.evaluate(() => { localStorage.setItem('museo:lite', '0'); localStorage.setItem('museo:ink', '["piso"]'); });
  await page.getByRole('button', { name: 'Burahin ang lahat sa phone na ito' }).click();
  await expect(page.locator('[data-clear] [role=status]')).toContainText('Nabura na');
  expect(await page.evaluate(async () => ({ store: { ...localStorage }, caches: (await caches.keys()).length, workers: (await navigator.serviceWorker.getRegistrations()).length }))).toEqual({ store: {}, caches: 0, workers: 0 });
});
