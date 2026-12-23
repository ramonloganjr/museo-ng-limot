/** The Phase 2 rooms. What matters most: each one works, and says the same thing, with no script at all. */
import type { Page } from '@playwright/test';
import { token } from '../../src/styles/palette.ts';
import { expect, rgb, test, tier } from './helpers.ts';

const LEDGER = '/nasaan-na-sila/';
const RECEIPTS = '/silid/magkano-dapat/';
const WING = '/silid/hindi-naitayo/';
const STORY = '/silid/ikaw-ang-engineer/';
const TRICK = '/paraan/ghost-project/';
const digits = (s: string) => Number(s.replace(/[^\d.]/g, ''));
const shown = (page: Page, css: string) => page.locator(css).filter({ visible: true });
/** Serves the page as an older browser would see it, one that skips every rule built on :has(). */
const withoutHas = (page: Page) => page.route(/\.css$/, async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replaceAll(/@supports selector\(:has\(\w+\)\)/g, '@supports selector(:not-a-thing(a))') }); });

async function filters(page: Page) {
  await page.goto(LEDGER);
  const all = await page.locator('.charge').count();
  await expect(shown(page, '.charge')).toHaveCount(all);
  let sum = 0;
  for (const status of ['accused', 'charged', 'convicted', 'acquitted', 'dismissed']) {
    const thumb = page.locator('.thumb', { has: page.locator(`[value=${status}]`) });
    await thumb.click();
    const said = digits((await thumb.locator('.thumb__n').textContent())!.split(' ')[0]!);
    await expect(shown(page, '.charge'), status).toHaveCount(said);
    await expect(shown(page, `.charge[data-r=${status}]`), status).toHaveCount(said);
    // Nobody is reduced to the result that was filtered for.
    for (const person of await shown(page, '.person').all()) await expect(person.locator('.person__tally')).toBeVisible();
    await expect(shown(page, '.reg__none')).toHaveCount(said ? 0 : 1);
    sum += said;
  }
  expect(sum, 'the five results add up to every charge').toBe(all);
  for (const status of ['any', 'accused', 'charged', 'convicted', 'acquitted', 'dismissed']) for (const end of ['any', 'final', 'open']) {
    await page.locator('.thumb', { has: page.locator(`[name=r][value=${status}]`) }).click();
    await page.locator('.thumb', { has: page.locator(`[name=e][value=${end}]`) }).click();
    const want = await page.locator(`.charge${status === 'any' ? '' : `[data-r=${status}]`}${end === 'any' ? '' : `[data-e=${end}]`}`).count();
    await expect(shown(page, '.charge'), `${status} and ${end}`).toHaveCount(want);
    await expect(shown(page, '.reg__none'), `${status} and ${end}`).toHaveCount(want ? 0 : 1);
  }
}
/** Follows every choice from the first page. Returns each road taken, page by page. */
async function roads(page: Page) {
  await page.goto(STORY);
  const done: string[][] = [];
  const walk = async (road: string[]): Promise<void> => {
    await page.goto(`${STORY}#${road.at(-1)}`);
    await expect(shown(page, '.leaf'), 'one page is open at a time').toHaveCount(1);
    const links = await shown(page, '.leaf .choice').evaluateAll((as) => as.map((a) => a.getAttribute('href')!.slice(1)));
    if (!links.length) {
      await expect(shown(page, '.after__meaning')).toHaveCount(1);
      done.push(road);
      return;
    }
    for (const to of links) await walk([...road, to]);
  };
  await walk([(await page.locator('.leaf').first().getAttribute('id'))!]);
  return done;
}

test.describe('without a script', () => {
  test.use({ javaScriptEnabled: false });
  test('Nasaan Na Sila filters every charge, and the counts are true', async ({ page }) => { test.slow(); await filters(page); });
  test('the story reaches all five endings, and never ends early', async ({ page }) => {
    const all = await roads(page);
    expect(new Set(all.map((r) => r.at(-1))).size).toBe(5);
    for (const r of all) expect(r.length, r.join(' > ')).toBeGreaterThanOrEqual(3);
    await shown(page, '.after__go .btn').click();
    await expect(shown(page, '.leaf h2')).toHaveText('Ang sobre');
  });
  test('a choice is a plain link, and Back undoes it', async ({ page }) => {
    await page.goto(STORY);
    const first = await shown(page, '.leaf h2').textContent();
    await shown(page, '.leaf .choice').first().click();
    await expect(shown(page, '.leaf h2')).not.toHaveText(first!);
    await page.goBack();
    await expect(shown(page, '.leaf h2')).toHaveText(first!);
  });
  test('every receipt opens and shows both prices', async ({ page }) => {
    await page.goto(RECEIPTS);
    for (const r of await page.locator('.receipt').all()) {
      await r.locator('summary').click();
      const prices = (await r.locator('dd.figure').allTextContents()).map(digits);
      expect(prices[1]!).toBeGreaterThan(prices[0]!);
      expect(await r.locator('.receipt__refs a, .receipt__refs li').count()).toBeGreaterThanOrEqual(2);
    }
  });
  test('the Unbuilt Wing does the sum it prints, for every building', async ({ page }) => {
    await page.goto(WING);
    const seen = new Set<string>();
    for (const pick of await page.locator('.wing__pick label').all()) {
      await pick.click();
      for (const made of await shown(page, '.level__made').all()) {
        const sum = (await made.locator('.level__sum span').last().textContent())!;
        const [pesos, cost] = [...sum.matchAll(/₱([\d,]+)/g)].map((m) => digits(m[1]!));
        const n = digits((await made.locator('.level__n b').textContent())!);
        expect(n, sum).toBe(Math.floor(pesos! / cost!));
        seen.add(sum);
      }
      await expect(shown(page, '.wing__cost > [data-unit]')).toHaveCount(1);
    }
    expect(seen.size).toBe((await page.locator('.wing__pick label').count()) * (await page.locator('.level').count()));
  });
  test('an older browser gets everything at once, with page numbers to turn to', async ({ page }) => {
    await withoutHas(page);
    await page.goto(STORY);
    await expect(shown(page, '.leaf')).toHaveCount(await page.locator('.leaf').count());
    await expect(shown(page, '.choice .leaf__turn').first()).toContainText('pahina 2');
    await page.goto(WING);
    await expect(page.locator('.wing__pick')).toBeHidden();
    await expect(shown(page, '.level__made')).toHaveCount(await page.locator('.level__made').count());
    await page.goto(LEDGER);
    await expect(page.locator('.thumbs')).toBeHidden();
    await expect(shown(page, '.charge')).toHaveCount(await page.locator('.charge').count());
  });
});

test('a guess is put into words, and is not kept anywhere', async ({ page }) => {
  await page.goto(RECEIPTS);
  const asked: string[] = [];
  await page.waitForLoadState('networkidle');
  const receipt = page.locator('.receipt').first();
  const slider = receipt.locator('input');
  const fair = Number(await receipt.getAttribute('data-fair'));
  await slider.focus();
  await page.keyboard.press('Home');
  await expect(receipt.locator('output')).toHaveText('₱0');
  await page.keyboard.press('ArrowRight');
  const guess = Number(await slider.inputValue());
  expect(guess).toBeGreaterThan(0);
  await expect(slider).toHaveAttribute('aria-valuetext', `₱${guess.toLocaleString('en-PH')}`);
  await expect(receipt.locator('.receipt__said')).toBeEmpty();
  await expect(receipt.getByText('Buksan ang resibo')).toBeVisible();
  page.on('request', (r) => asked.push(r.url()));
  const before = await page.evaluate(() => JSON.stringify(localStorage));
  await receipt.locator('summary').click();
  await expect(receipt.locator('.receipt__said')).toContainText(`₱${guess.toLocaleString('en-PH')}. Mas mababa ito nang ₱${(fair - guess).toLocaleString('en-PH')}`);
  await expect(receipt.getByText('Isara ang resibo')).toBeVisible();
  // The bars end on the real prices, on the same scale as the slider.
  const max = Number(await slider.getAttribute('max'));
  await expect.poll(async () => Math.round(Number(await receipt.locator('.bar--fair').getAttribute('width')))).toBe(Math.round((fair / max) * 1000));
  expect(asked).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(before);
  expect(new URL(page.url()).search + new URL(page.url()).hash).toBe('');
});

test('the numbers on the ruler are always in the picture, on a folded phone and with very large text', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone', 'it sets its own sizes');
  await page.goto(STORY);
  for (const [width, height, zoom] of [[280, 653, 100], [280, 653, 200], [360, 740, 200], [844, 390, 100], [2560, 1440, 200]] as const) {
    await page.setViewportSize({ width, height });
    await page.evaluate((z) => { document.documentElement.style.fontSize = `${z}%`; }, zoom);
    const cut = await page.locator('.flood').first().evaluate((svg) => { const r = svg.getBoundingClientRect(); return [...svg.querySelectorAll('.flood__mark')].filter((m) => { const q = m.getBoundingClientRect(); return q.left < r.left || q.top < r.top; }).length; });
    expect(cut, `${width} by ${height} at ${zoom}% text`).toBe(0);
  }
});
test('the river ends exactly where the printed picture has it, on every page of every road', async ({ page }) => {
  test.slow();
  const picture = () => shown(page, '.leaf .flood').evaluate((s) => [...s.querySelectorAll('[data-water], [data-wall-shape], [data-steel-shape]')].map((e) => e.getAttribute('d')));
  const printed = new Map<string, unknown>();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(STORY);
  const all = await roads(page);
  for (const id of new Set(all.flat())) { await page.goto(`${STORY}#${id}`); printed.set(id, await picture()); }
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  // One road to each ending, walked by hand with the motion on.
  for (const road of new Map(all.map((r) => [r.at(-1), r])).values()) {
    await page.goto('/404.html').catch(() => undefined);
    await page.goto(STORY);
    await expect.poll(() => tier(page)).toBe('full');
    for (const to of road.slice(1)) {
      await page.locator(`.leaf .choice[href="#${to}"]`).filter({ visible: true }).click();
      await expect.poll(picture, { message: road.join(' > '), timeout: 9000 }).toEqual(printed.get(to));
    }
  }
});
test('the wall fails only where the story says so, and Lite stops it halfway without a trace', async ({ page }) => {
  await page.goto(`${STORY}#pumirma`);
  await expect.poll(() => tier(page)).toBe('full');
  const wall = shown(page, '.leaf .flood').locator('[data-wall-shape]');
  await page.locator('.leaf .choice[href="#bumigay"]').click();
  const end = await page.locator('#bumigay .flood').getAttribute('data-broken');
  expect(end).not.toBeNull();
  await page.waitForTimeout(500);
  const moving = await wall.getAttribute('d');
  await page.locator('#lite').click();
  await expect.poll(() => tier(page)).toBe('core');
  const still = await wall.getAttribute('d');
  expect(still).not.toBe(moving);
  await page.waitForTimeout(400);
  expect(await wall.getAttribute('d'), 'nothing keeps drawing after Lite').toBe(still);
});
test('the story keeps your page through the skip link and the other language, and stores nothing', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await page.goto(STORY);
  await page.waitForLoadState('networkidle');
  const kept = await page.evaluate(() => JSON.stringify(localStorage));
  await page.locator('.choice[href="#kinuha"]').click();
  await page.locator('.skip').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#kinuha')).toBeFocused();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(kept);
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/silid\/ikaw-ang-engineer\/#kinuha$/);
  await expect(page.locator('#kinuha')).toBeVisible();
  expect(asked.filter((u) => u.includes('kinuha')), 'the choice never leaves the phone').toEqual([]);
});

test('the unbuilt drawings are drawn by reading, and are simply there when nothing may move', async ({ page }, info) => {
  await page.goto(WING);
  const clip = () => page.locator('.level__draw').first().evaluate((e) => getComputedStyle(e).clipPath);
  if (await page.evaluate(() => CSS.supports('animation-timeline: view()'))) {
    await page.locator('.level').first().evaluate((e, block) => e.scrollIntoView({ block: block as ScrollLogicalPosition }), info.project.name === 'phone' ? 'start' : 'center');
    await expect.poll(async () => (await clip()).replace(/ 0%|0px|0%/g, '0').replace(/[^\d.]+/g, ' ').trim().split(' ').every((n) => Number(n) === 0)).toBe(true);
  }
  // A scroll-driven animation lets go on the next frame, not in the same instant.
  await page.locator('#lite').click();
  await expect.poll(clip).toBe('none');
  await page.emulateMedia({ media: 'print' });
  await expect.poll(clip).toBe('none');
});
test('a trick diagram can be replayed, and the button is gone when there is nothing to replay', async ({ page }) => {
  await page.goto(TRICK);
  const again = page.getByRole('button', { name: 'Ulitin ang drawing' });
  await expect(again).toBeVisible();
  await page.locator('.diagram').evaluate((d) => d.getAnimations({ subtree: true }).forEach((a) => a.finish()));
  await again.click();
  expect(await page.locator('.diagram').evaluate((d) => d.getAnimations({ subtree: true }).some((a) => a.playState === 'running'))).toBe(true);
  await page.locator('#lite').click();
  await expect(again).toBeHidden();
  await page.locator('#lite').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(again).toBeHidden();
});
for (const path of [RECEIPTS, STORY]) test(`${path} loads no motion code in Lite Mode, and survives losing it`, async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await page.addInitScript(() => localStorage.setItem('museo:lite', '1'));
  await page.goto(path);
  await page.waitForTimeout(1200);
  expect(asked.filter((u) => /\.woff2|\/(gsap|room|receipts|flood)[.-]/.test(u))).toEqual([]);
  await page.route(/\/_astro\/(gsap|receipts|flood)\..*\.js/, (r) => r.abort());
  await page.locator('#lite').click();
  await page.waitForTimeout(600);
  expect(await tier(page)).toBe('core');
  if (path === STORY) { await page.locator('.choice[href="#kinuha"]').click(); await expect(page.locator('#kinuha')).toBeVisible(); }
  else { await page.locator('.receipt summary').first().click(); await expect(page.locator('.receipt__paid').first()).toBeVisible(); }
});
test('every room in the museum ends with one thing to do in five minutes', async ({ page }) => {
  await page.goto('/silid/');
  const rooms = await page.locator('a.room').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')!))]);
  expect(rooms).toHaveLength(13);
  for (const path of [...rooms, '/panahon/1998/', '/paraan/', TRICK]) {
    await page.goto(path);
    await expect(page.locator('.five'), path).toHaveCount(1);
    await expect(page.locator('.five a.btn'), path).toHaveAttribute('href', /^https:\/\//);
  }
});
test('drawings stay visible in high-contrast themes, light and dark', async ({ page }) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ forcedColors: 'active', colorScheme, reducedMotion: 'reduce' });
    await page.goto(TRICK);
    // Dark ink on pale paper: the ink may not turn into the paper's colour.
    expect(await page.locator('.diagram').evaluate((e) => getComputedStyle(e).color), colorScheme).toBe(rgb(token('ink')));
    await page.goto(WING);
    // Pale ink: the sheet behind it stays dark.
    expect(await page.locator('.level__draw').first().evaluate((e) => getComputedStyle(e).backgroundColor), colorScheme).toBe(rgb(token('water-4')));
  }
});
