/** The Phase 3 rooms: the promises each one makes on its own page, tested the way a visitor would find out. */
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Page } from '@playwright/test';
import { packEntries, START } from '../../src/integrations/pack.ts';
import { contrast, expect, PAGES, sideways, test } from './helpers.ts';

const VOICES = '/silid/boses-ng-baha/';
const BINGO = '/silid/palusot-bingo/';
const WRAPPED = '/silid/limot-wrapped/';
const COURAGE = '/silid/bulwagan-ng-tapang/';
const ASK = '/tanong/';
const shown = (page: Page, css: string) => page.locator(css).filter({ visible: true });
const kept = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage, c: document.cookie }));
const hand = async (page: Page, q: string) => { await page.locator('#tanong').fill(q); await page.keyboard.press('Enter'); };

test.describe('Boses ng Baha', () => {
  test('nothing plays or downloads until the visitor asks, and only one plays at a time', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (r) => r.url().includes('/boses/') && asked.push(r.url()));
    await page.goto(VOICES);
    await page.waitForLoadState('networkidle');
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 500) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(20); }
    expect(asked).toEqual([]);
    expect(await page.locator('audio').evaluateAll((as) => (as as HTMLAudioElement[]).every((a) => a.paused && !a.autoplay))).toBe(true);
    const go = page.locator('.band__go');
    const time = (i: number) => page.locator('audio').nth(i).evaluate((a: HTMLAudioElement) => a.currentTime);
    await go.first().click();
    // A busy computer can take a while to open its sound device.
    await expect.poll(() => time(0), { timeout: 15_000 }).toBeGreaterThan(0);
    expect(asked).toHaveLength(1);
    await expect(page.locator('audio').first()).toBeFocused();
    await shown(page, '.band__go').first().click();
    await expect.poll(() => time(1), { timeout: 15_000 }).toBeGreaterThan(0);
    expect(await page.locator('audio').first().evaluate((a: HTMLAudioElement) => a.paused)).toBe(true);
  });
  test('a lost recording says so, and the words are still there', async ({ page }) => {
    await page.route(/\/boses\/.*\.mp3/, (r) => r.abort());
    await page.goto(VOICES);
    await page.locator('.band__go').first().click();
    await expect(page.locator('.band__status').first()).toContainText('Nakasulat pa rin ang lahat ng maririnig');
    await expect(page.locator('.band__go').first()).toBeEnabled();
    for (const band of await page.locator('.band').all()) expect(await band.locator('.band__words li').filter({ visible: true }).count()).toBeGreaterThan(1);
  });
  test('every heading and every line under water can be read, down to the floor', async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(VOICES);
      await page.evaluate(() => document.fonts.ready);
      const words = await page.locator('.band h2, .band__words li, .tide__floor h2, .tide__floor li').filter({ visible: true }).all();
      expect(words.length).toBeGreaterThan(12);
      for (const text of words) expect(await contrast(text), `${colorScheme}: ${(await text.textContent())!.trim().slice(0, 40)}`).toBeGreaterThan(4.5);
    }
  });
  test('the glass bars can still be read over the darkest water', async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.goto(VOICES);
      await page.evaluate(() => document.fonts.ready);
      const tabs = page.locator('.tabs .tab');
      // The bar sits at the top of a wide screen and at the bottom of a phone, so the floor is brought to wherever it is.
      const bar = (await tabs.first().boundingBox())!;
      await page.locator('.tide__floor').evaluate((floor, y) => { const r = floor.getBoundingClientRect(); scrollTo(0, scrollY + r.top + r.height / 2 - y); }, bar.y + bar.height / 2);
      for (const tab of await tabs.all()) expect(await contrast(tab), `${colorScheme}: ${await tab.innerText()}`).toBeGreaterThan(4.5);
    }
  });
  test.describe('without a script', () => {
    test.use({ javaScriptEnabled: false });
    test('the browser\'s own player is there', async ({ page }) => {
      await page.goto(VOICES);
      const n = await page.locator('.band').count();
      await expect(page.locator('audio[controls][preload=none][src^="/boses/"]').filter({ visible: true })).toHaveCount(n);
      await expect(shown(page, '.band__go')).toHaveCount(0);
    });
  });
});

test.describe('Palusot Bingo', () => {
  test.describe('without a script', () => {
    test.use({ javaScriptEnabled: false });
    test('every line on the card can win, and nothing else does', async ({ page }) => {
      await page.goto(BINGO);
      const n = await shown(page, '.spot').count();
      const side = Math.sqrt(n);
      expect([3, 4]).toContain(side);
      const at = (i: number) => page.locator('.spot label').nth(i);
      const row = Array.from({ length: side }, (_, i) => i);
      const lines = [...row.map((r) => row.map((c) => r * side + c)), ...row.map((c) => row.map((r) => r * side + c)), row.map((i) => i * side + i), row.map((i) => i * side + side - 1 - i)];
      for (const line of lines) {
        for (const i of line) { await expect(page.locator('.bingo__line'), `${line} before the last hole`).toBeHidden(); await at(i).click(); }
        await expect(page.locator('.bingo__line'), String(line)).toBeVisible();
        await expect(shown(page, '.asks li')).toHaveCount(side);
        for (const i of line) await at(i).click();
      }
    });
  });
  test('another card is a clean one, and the marks go nowhere', async ({ page }) => {
    await page.goto(BINGO);
    await page.waitForLoadState('networkidle');
    const asked: string[] = [];
    page.on('request', (r) => asked.push(r.url()));
    const before = await kept(page);
    const card = () => page.locator('.spot__says').allTextContents();
    const old = await card();
    await page.locator('.spot label').first().click();
    await expect(shown(page, '.asks li')).toHaveCount(1);
    await page.getByRole('button', { name: 'Ibang card' }).click();
    await expect(shown(page, '.asks li')).toHaveCount(0);
    const fresh = await card();
    expect(fresh).not.toEqual(old);
    expect(new Set(fresh).size).toBe(16);
    // The question under a hole always belongs to the excuse in it.
    const pairs = new Map(await page.locator('.excuses div').evaluateAll((ds) => ds.map((d) => [d.querySelector('dt')!.textContent!.replaceAll('"', ''), d.querySelector('dd')!.textContent!] as const)));
    await page.locator('.spot label').nth(4).click();
    await expect(shown(page, '.asks strong')).toHaveText(pairs.get(fresh[4]!)!);
    expect(asked).toEqual([]);
    expect(await kept(page)).toBe(before);
  });
});

test.describe('Limot Wrapped without a script', () => {
  test.use({ javaScriptEnabled: false });
  test('can be torn off leaf by leaf, to the end and back', async ({ page }) => {
  // The leaves slide by CSS. Without the slide, a test does not have to chase them.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(WRAPPED);
  await expect(page.locator('.leaf__month')).toHaveText(/^\p{L}+$/u);
  const leaves = await page.locator('.leaf').evaluateAll((ls) => ls.map((l) => l.id));
  for (const to of leaves.slice(1)) {
    await page.locator(`.leaf:has(+ #${to}) .leaf__next`).click();
    await expect(page).toHaveURL(new RegExp(`#${to}$`));
    await expect(page.locator(`#${to} h2`)).toBeInViewport();
  }
  await page.locator(`#${leaves.at(-1)} .leaf__turn a`).first().click();
  await expect(page.locator(`#${leaves.at(-2)} h2`)).toBeInViewport();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
  });
});

test('the Hall of Courage never names a person who did not choose to be public', async ({ page }) => {
  const data = readdirSync('content/cases').map((f) => JSON.parse(readFileSync(join('content/cases', f), 'utf8')) as { deeds?: { id: string; who: { kind: string; name?: string; called?: { fil: string } } }[] });
  await page.goto(COURAGE);
  const deeds = data.flatMap((d) => d.deeds ?? []);
  expect(deeds.length).toBeGreaterThan(3);
  for (const d of deeds) {
    await expect(page.locator(`section[aria-labelledby="${d.id}"]`)).toContainText(d.who.kind === 'public-official' ? d.who.name! : d.who.called!.fil);
    if (d.who.kind !== 'public-official') expect(d.who.name).toBeUndefined();
  }
  // A person honoured here is not in a legal process, so no legal stamp may appear beside them.
  await expect(page.locator('main .stamp')).toHaveCount(0);
});

test.describe('Classroom Mode', () => {
  test('every quiz and answer key prints on one sheet, and no answer is on the quiz', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'one printer is enough');
    for (const path of PAGES.filter((p) => /\/klase\/.+\/(pagsusulit|susi)\/$/.test(p))) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      for (const format of ['A4', 'Letter']) {
        const pdf = (await page.pdf({ format })).toString('latin1');
        expect([...pdf.matchAll(/\/Type\s*\/Page[^s]/g)], `${path} on ${format}`).toHaveLength(1);
      }
    }
  });
  test('the offline pack downloads at the size it says, and opens from a folder with no signal', async ({ page, request, browser }, info) => {
    test.skip(info.project.name !== 'desktop', 'the pack is the same file');
    await page.goto('/klase/');
    const link = page.locator('a[href$=".zip"]').first();
    const said = Number(/([\d,]+)\s*KB/.exec((await link.locator('xpath=ancestor-or-self::*[contains(., "KB")][1]').textContent())!)![1]!.replaceAll(',', ''));
    const zip = await (await request.get((await link.getAttribute('href'))!)).body();
    expect(Math.ceil(zip.length / 1024)).toBe(said);
    expect(zip.subarray(0, 2).toString()).toBe('PK');
    const dir = mkdtempSync(join(tmpdir(), 'museo-klase-'));
    const pages = readdirSync('dist', { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.html')).map((e) => { const file = join(e.parentPath, e.name); return { path: `/${relative('dist', file).replaceAll('\\', '/').replace(/index\.html$/, '')}`, html: readFileSync(file, 'utf8') }; });
    for (const { name, body } of packEntries('dist', pages, 'fil', '')) { const file = join(dir, name); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, body); }
    const context = await browser.newContext({ offline: true });
    const p = await context.newPage();
    const missing: string[] = [];
    p.on('requestfailed', (r) => missing.push(r.url()));
    await p.goto(pathToFileURL(join(dir, START.fil)).href);
    await p.locator('main a[href*="pagsusulit"]').first().click();
    await expect(p.locator('h1')).toBeVisible();
    // The window has no script here, so handing over a question leads to the full list of answers.
    await p.goto(pathToFileURL(join(dir, 'museo/tanong/index.html')).href);
    await p.locator('.slip button').click();
    await expect(p.locator('#lahat h2')).toBeInViewport();
    // Search, the other language, and the Lite switch need the site, so the copy may not offer them.
    await expect(p.locator('header button, header a[hreflang], a[href*="hanap"]')).toHaveCount(0);
    for (const bar of ['.top', '.foot']) await expect(p.locator(bar)).not.toContainText('Hanapin');
    expect(missing).toEqual([]);
    await context.close();
    rmSync(dir, { recursive: true, force: true });
  });
});

test.describe('Tanong sa Museo', () => {
  test('answers with the printed card, cites its page, and sends nothing', async ({ page }) => {
    await page.goto(ASK);
    await page.waitForLoadState('networkidle');
    const asked: string[] = [];
    page.on('request', (r) => asked.push(r.url()));
    const before = await kept(page);
    await hand(page, 'Bakit ibinasura ang kaso ng upuan?');
    await expect(page.locator('#sagot h2')).toHaveText('Mga Upuang Walang Paa');
    await expect(page.locator('#sagot h2')).toBeFocused();
    await expect(page.locator('#sagot h2')).toBeInViewport();
    await expect(page.locator('#sagot .says__say')).toHaveText('Ibinasura ang mga kaso dahil sa sobrang tagal ng paglilitis.');
    await expect(page.locator('#sagot .says__go a')).toHaveAttribute('href', '/kaso/mga-upuang-walang-paa/#tala');
    await page.locator('#sagot .says__src summary').click();
    await expect(page.locator('#sagot .says__src li').first()).toBeVisible();
    expect(asked).toEqual([]);
    expect(await kept(page)).toBe(before);
    expect(new URL(page.url()).search + new URL(page.url()).hash).toBe('');
    await page.getByRole('link', { name: 'Magtanong ulit' }).click();
    await expect(page.locator('#tanong')).toBeFocused();
  });
  test('a person comes with every charge and every result', async ({ page }) => {
    await page.goto(ASK);
    await hand(page, 'Nahatulan ba si Teofilo Kathang-Isip?');
    await expect(page.locator('#sagot .says__lead')).toHaveText(['Teofilo Kathang-Isip']);
    await expect(page.locator('#sagot .stamp b')).toHaveText(['Nahatulan', 'Napawalang-sala']);
    const [a, b] = await page.locator('#sagot .stamp b').evaluateAll((s) => s.map((x) => getComputedStyle(x).fontSize));
    expect(a).toBe(b);
  });
  test('refuses to accuse, to guess, and to pass on a tip, and says why', async ({ page }) => {
    await page.goto(ASK);
    for (const [q, head] of [['Magnanakaw ba si Perla Di-Umano?', 'Hindi kami nagtatatak ng tao'], ['Ano ang lasa ng adobo?', 'Wala iyan sa mga exhibit'], ['May kaso ba si Maria Clara?', 'Wala sa museo ang pangalang iyan'], ['Gusto kong isumbong ang kapitan namin', 'Hindi kami tumatanggap ng sumbong'], ['', 'Walang nakasulat sa papel']] as const) {
      await hand(page, q);
      await expect(page.locator('#sagot h2'), q).toHaveText(head);
      await expect(page.locator('#sagot .says, #sagot .stamp'), q).toHaveCount(0);
      expect((await page.locator('#sagot .reply__in p').first().textContent())!.length).toBeGreaterThan(20);
    }
  });
  test('every example does what it promises, in both languages', async ({ page }) => {
    for (const path of [ASK, '/en/tanong/']) {
      await page.goto(path);
      const n = await page.locator('[data-ask]').count();
      expect(n).toBeGreaterThanOrEqual(8);
      for (let i = 0; i < n; i++) {
        const q = await page.locator('[data-ask]').nth(i).textContent();
        await page.locator('[data-ask]').nth(i).click();
        await expect(page.locator('#sagot q')).toHaveText(q!);
        await expect(page.locator('#sagot .reply__in > *').first(), q!).toBeVisible();
        expect(await sideways(page), q!).toBeLessThanOrEqual(0);
      }
    }
  });
  test('treats whatever is typed as plain text', async ({ page }) => {
    await page.goto(ASK);
    const evil = '<img src=x onerror=alert(1)> "][data-card="x';
    await hand(page, evil);
    await expect(page.locator('#sagot q')).toHaveText(evil);
    await expect(page.locator('#sagot img')).toHaveCount(0);
  });
  test.describe('without a script', () => {
    test.use({ javaScriptEnabled: false });
    test('leads to the same answers, and never puts the question in the address', async ({ page }) => {
      // The page turn covers the page for a third of a second, which a test would click straight into.
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(ASK);
      await page.locator('#tanong').fill('Sino ang kinasuhan sa parola?');
      await page.locator('.slip button').click();
      await expect(page).toHaveURL(/\/tanong\/\??#lahat$/);
      const drawer = page.locator('#lahat details.drawer').first();
      await drawer.locator('> summary').click();
      expect(await drawer.locator('.says').filter({ visible: true }).count()).toBeGreaterThan(5);
    });
  });
});
