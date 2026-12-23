import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { serve } from '../../scripts/serve.ts';
import { expect, ROOM, test } from './helpers.ts';

test.use({ serviceWorkers: 'allow' });

let dir = '';
let site: { url: string; close?: () => Promise<void> };
test.beforeEach(({ baseURL }) => { site = { url: baseURL! }; });
/** Its own copy of the site, for a test that publishes a correction. Copying is slow, so the other tests read the shared one, and pages that no correction here touches stay behind. */
const ownCopy = async () => {
  dir = mkdtempSync(join(tmpdir(), 'museo-offline-'));
  cpSync('dist', dir, { recursive: true, filter: (f) => !/[\\/](cards|pagefind|bayan|panahon|datos)([\\/]|$)/.test(f) });
  site = await serve(dir);
};
test.afterEach(async () => { await site.close?.(); if (dir) rmSync(dir, { recursive: true, force: true }); dir = ''; });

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
  // The message box is there, and empty, before there is any news. Otherwise a screen reader would not announce it.
  await expect(page.locator('#notice')).not.toHaveAttribute('hidden');
  await expect(page.locator('#notice')).toBeEmpty();
  await button.click();
  await expect(page.locator('[data-save] [role=status]')).toContainText('Naka-save na');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('main h2')).toHaveCount(8);
  await expect(page.locator('#notice')).toContainText(`Offline ka. Ang binabasa mo ay mula noong ${date}.`);
  // It keeps its own type and layout, not a bare page.
  await expect.poll(() => page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replaceAll('"', '')))).toContain('Inter');
  await context.setOffline(false);
  await page.locator('[data-save] button').click();
  await expect(page.locator('[data-save] [role=status]')).toContainText('Inalis na');
  expect(await page.evaluate(() => caches.has('museo-saved'))).toBe(false);
});

test('saving says so at once, and a failed save offers another try', async ({ page }) => {
  await page.addInitScript(() => {
    const add = Cache.prototype.addAll;
    let tries = 0;
    Cache.prototype.addAll = async function (urls) {
      await new Promise((go) => setTimeout(go, 700));
      if (tries++ === 0) throw new TypeError('The signal was lost');
      return add.call(this, urls);
    };
  });
  await page.goto(site.url + ROOM);
  const [button, status] = [page.locator('[data-save] button'), page.locator('[data-save] [role=status]')];
  await button.click();
  await expect(status).toContainText('Sine-save na');
  await expect(button).toBeDisabled();
  await expect(status).toContainText('Hindi na-save');
  await button.click();
  await expect(status).toContainText('Naka-save na');
  await expect(button).toHaveText('Alisin sa phone na ito');
});
test('a browser that cannot keep pages has no save button, and no hole in its place', async ({ page }) => {
  await page.addInitScript(() => { delete (Navigator.prototype as { serviceWorker?: unknown }).serviceWorker; });
  await page.goto(site.url + ROOM);
  await expect(page.locator('[data-save]')).toHaveCSS('display', 'none');
  const [lede, date] = [(await page.locator('.head .lede').boundingBox())!, (await page.locator('.head .verified').boundingBox())!];
  expect(date.y - lede.y - lede.height, 'space between the first sentence and the date').toBeLessThan(40);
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

test('the town finder works with no signal once it was used, and leads to the pages that were opened', async ({ page, context }) => {
  await page.goto(`${site.url}/bayan/siquijor/`);
  await ready(page);
  await page.goto(`${site.url}/bayan/`);
  await page.locator('#bayan').fill('Larena');
  await expect(page.locator('.finder__hits a')).toHaveCount(1);
  await ready(page);
  await context.setOffline(true);
  await page.reload();
  await page.locator('#bayan').fill('lazi');
  await page.locator('.finder__hits a').click();
  await expect(page.locator('#lazi')).toHaveAttribute('open', '');
  await page.goto(`${site.url}/bayan/abra/`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Wala pa sa phone mo ang pahinang ito');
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
  await ownCopy();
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
  await ownCopy();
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

/** Runs a line of code inside the worker, to make the phone's storage misbehave. */
const inWorker = async (context: import('@playwright/test').BrowserContext, code: string) => {
  const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
  await worker.evaluate(code);
};

test('a phone with no space left still shows every page, styled', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright reaches inside the worker only in Chromium');
  await page.goto(`${site.url}/orasan/`);
  await ready(page);
  await inWorker(context, `Cache.prototype.put = () => Promise.reject(new DOMException('full', 'QuotaExceededError'))`);
  await page.goto(`${site.url}/nasaan-na-sila/`);
  expect(await page.evaluate(() => [...document.styleSheets].length)).toBeGreaterThan(0);
  expect(await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => (r as PerformanceResourceTiming).responseStatus !== 200).map((r) => r.name))).toEqual([]);
  await expect(page.locator('.thumb').first()).toHaveCSS('display', /flex|grid/);
});

test('a phone whose storage is broken still opens pages', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright reaches inside the worker only in Chromium');
  await page.goto(`${site.url}/orasan/`);
  await ready(page);
  await inWorker(context, `const broken = () => Promise.reject(new DOMException('broken', 'UnknownError')); CacheStorage.prototype.open = CacheStorage.prototype.match = CacheStorage.prototype.keys = CacheStorage.prototype.has = broken`);
  const res = await page.goto(`${site.url}/metodo/`);
  expect(res!.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Suriin mo rin kami');
});

test('when a correction does not fit on the phone, the outdated copy goes', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright reaches inside the worker only in Chromium');
  await ownCopy();
  await page.goto(`${site.url}/orasan/`);
  await ready(page);
  const file = join(dir, 'orasan/index.html');
  writeFileSync(file, readFileSync(file, 'utf8').replaceAll('Pasok at labas', 'Pasok at labas (itinama)'));
  await inWorker(context, `Cache.prototype.put = () => Promise.reject(new DOMException('full', 'QuotaExceededError'))`);
  await page.reload();
  await expect(page.locator('#lahat')).toHaveText('Pasok at labas (itinama)');
  await expect.poll(() => page.evaluate(async () => !!(await caches.match('/orasan/', { cacheName: 'museo-pages' })))).toBe(false);
});

test('a correction still arrives when the server was busy the first time', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright reaches inside the worker only in Chromium');
  await ownCopy();
  await page.goto(`${site.url}/orasan/`);
  await ready(page);
  await page.goto(`${site.url}/metodo/`);
  await ready(page);
  const known = () => page.evaluate(async () => (await (await caches.match('/version.json', { cacheName: 'museo-meta' }))?.json())?.version);
  await expect.poll(known).toBeTruthy();
  const file = join(dir, 'orasan/index.html');
  writeFileSync(file, readFileSync(file, 'utf8').replaceAll('Pasok at labas', 'Pasok at labas (itinama)'));
  writeFileSync(join(dir, 'version.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(dir, 'version.json'), 'utf8')), version: 'corrected' }));
  await inWorker(context, `{ const real = self.fetch; let busy = 0; self.busy = () => busy; self.fetch = (r, o) => (r === '/orasan/' && busy++ === 0 ? Promise.resolve(new Response('busy', { status: 503 })) : real(r, o)); }`);
  await page.reload();
  await expect.poll(() => context.serviceWorkers()[0]!.evaluate('self.busy()')).toBeGreaterThan(0);
  expect(await known(), 'the update is not called finished').not.toBe('corrected');
  await page.reload();
  await expect.poll(known).toBe('corrected');
  expect(await page.evaluate(async () => (await caches.match('/orasan/', { cacheName: 'museo-pages' }))!.text())).toContain('(itinama)');
});

test('only pages are kept as pages, not a text file opened in the same tab', async ({ page }) => {
  await page.goto(`${site.url}/orasan/`);
  await ready(page);
  await page.goto(`${site.url}/licenses.txt`);
  await page.goto(`${site.url}/metodo/`);
  await ready(page);
  const kept = await page.evaluate(async () => (await (await caches.open('museo-pages')).keys()).map((r) => new URL(r.url).pathname));
  expect(kept.sort()).toEqual(['/metodo/', '/orasan/']);
});

test('the "no signal" card can try again, and opens the page once the signal is back', async ({ page, context }) => {
  await page.goto(`${site.url}/orasan/`);
  await ready(page);
  await context.setOffline(true);
  await page.goto(`${site.url}/metodo/`);
  const again = page.getByRole('button', { name: 'Subukan ulit' });
  await expect(again).toBeVisible();
  await context.setOffline(false);
  await again.click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Suriin mo rin kami');
});

test('"erase everything" stays true while the page is still open', async ({ page, context }) => {
  await page.goto(`${site.url}/metodo/privacy/`);
  await ready(page);
  await page.locator('#lite').click();
  await expect(page.locator('html')).toHaveAttribute('data-lite', '');
  await page.getByRole('button', { name: 'Burahin ang lahat sa phone na ito' }).click();
  await expect(page.locator('[data-clear] [role=status]')).toContainText('Nabura na');
  // Lite was a stored choice, so it is gone too, and the switch says so.
  await expect(page.locator('html')).not.toHaveAttribute('data-lite');
  await expect(page.locator('#lite')).toHaveAttribute('aria-pressed', 'false');
  // The old worker lives until this page closes. Fonts load through it, and a returning signal used to wake it up.
  await context.setOffline(true);
  await context.setOffline(false);
  await page.waitForTimeout(1500);
  expect(await page.evaluate(async () => ({ store: { ...localStorage }, caches: await caches.keys() }))).toEqual({ store: {}, caches: [] });
  // The next page starts afresh.
  await page.goto(`${site.url}/orasan/`);
  await ready(page);
});

test('"erase everything" really does', async ({ page }) => {
  await page.goto(`${site.url}/metodo/privacy/`);
  await ready(page);
  await page.evaluate(() => { localStorage.setItem('museo:lite', '0'); localStorage.setItem('museo:ink', '["piso"]'); });
  await page.getByRole('button', { name: 'Burahin ang lahat sa phone na ito' }).click();
  await expect(page.locator('[data-clear] [role=status]')).toContainText('Nabura na');
  expect(await page.evaluate(async () => ({ store: { ...localStorage }, caches: (await caches.keys()).length, workers: (await navigator.serviceWorker.getRegistrations()).length }))).toEqual({ store: {}, caches: 0, workers: 0 });
});
