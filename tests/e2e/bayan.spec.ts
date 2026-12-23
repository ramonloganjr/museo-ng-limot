import { readFileSync } from 'node:fs';
import type { Audits } from '../../src/data/schema.ts';
import { placeId, readMarks } from '../../src/data/audits.ts';
import { OPINION } from '../../src/i18n/audits.ts';
import { formatDate } from '../../src/i18n/format.ts';
import { plain } from '../../src/i18n/text.ts';
import { expect, test } from './helpers.ts';

/** "Kumusta ang audit ng bayan mo?" The records behind it are real, so these check the pages against the file an editor approves. */
const audits = JSON.parse(readFileSync('content/reference/audits.json', 'utf8')) as Audits;
const years = audits.files.map((f) => f.year).sort();
const LIST = /\/_astro\/bayan-\w+\.json$/;

test('every printed opinion is the approved one, and leads to its page of the right report', async ({}, info) => {
  test.skip(info.project.name !== 'phone', 'this reads the files, not a screen');
  const url = new Map(audits.files.map((f) => [f.year, f.url]));
  let seen = 0;
  for (const lang of ['fil', 'en'] as const) for (const area of audits.areas) {
    const html = readFileSync(`dist/${lang === 'en' ? 'en/' : ''}bayan/${area.id}/index.html`, 'utf8');
    const rows = html.split(/<details\b/).slice(1);
    for (const p of area.places) {
      const at = `${lang} ${area.id} ${p.name}`;
      const mine = rows.filter((r) => r.slice(0, r.indexOf('>')).includes(` id="${placeId(p)}"`));
      expect(mine, at).toHaveLength(1);
      const printed = [...mine[0]!.matchAll(/<tr>\s*<th scope="row">(\d{4})<\/th>\s*<td>([\s\S]*?)<\/td>\s*<td>(?:<a href="([^"]+)")?/g)].map((m) => [Number(m[1]), m[2]!.replace(/<[^>]+>/g, ''), m[3]?.replaceAll('&amp;', '&') ?? null]);
      expect(printed, at).toEqual(readMarks(p.marks, years).map((y) => [y.year, plain(OPINION[y.state].word[lang]), y.page === null ? null : `${url.get(y.year)}#page=${y.page}`]).reverse());
      seen += printed.length;
    }
  }
  expect(seen).toBe(2 * years.length * audits.areas.reduce((n, a) => n + a.places.length, 0));
});

test('a town is found while its name is typed, opens on its own row, and nothing typed leaves the phone', async ({ page }) => {
  await page.goto('/bayan/');
  await page.waitForLoadState('networkidle');
  const [from, asked] = [page.url(), [] as string[]];
  page.on('request', (r) => asked.push(r.url()));
  const box = page.getByLabel('Lalawigan, lungsod, o bayan');
  await box.fill('san fernando cebu');
  await expect(page.locator('.finder [role=status]')).toHaveText('1 lugar ang tumugma sa "san fernando cebu".');
  expect(asked, 'only the whole list, once').toEqual([expect.stringMatching(LIST)]);
  expect(page.url()).toBe(from);
  expect(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]))).not.toMatch(/fernando/i);
  await box.press('Enter');
  await expect(page).toHaveURL(/\/bayan\/cebu\/#san-fernando$/);
  await expect(page.locator('#san-fernando')).toHaveAttribute('open', '');
  await expect(page.locator('#san-fernando tbody tr')).toHaveCount(years.length);
  await expect(page.locator('#san-fernando')).toBeInViewport();
  await page.goBack();
  await expect(box, 'the words are still there').toHaveValue('san fernando cebu');
  await expect(page.locator('.finder__hits li')).toHaveCount(1);
});

test('a shared name lists every town that has it, a few at a time', async ({ page }) => {
  await page.goto('/en/bayan/');
  const box = page.getByLabel('Province, city, or town');
  await box.fill('San Jose');
  const hits = page.locator('.finder__hits li');
  await expect(hits).toHaveCount(8);
  const all = Number(/^(\d+) places match/.exec((await page.locator('.finder [role=status]').textContent())!)![1]);
  expect(all).toBeGreaterThan(8);
  // Each says which province it is in. Otherwise two of them could not be told apart.
  for (const x of await hits.locator('.row__more').allTextContents()) expect(x).toBeTruthy();
  const more = page.getByRole('button', { name: /^Show \d+ more$/ });
  await more.click();
  await expect(hits.nth(8).locator('a')).toBeFocused();
  while (await more.isVisible()) await more.click();
  await expect(hits).toHaveCount(all);
  expect(new Set(await hits.locator('a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href))).size).toBe(all);
  await box.fill('Atlantis');
  await expect(page.locator('.finder [role=status]')).toContainText('No place matches "Atlantis".');
  await expect(page.locator('.finder__hits')).toBeHidden();
  await box.fill('');
  await expect(page.locator('.finder [role=status]')).toBeEmpty();
});

test('when the list cannot load the finder says so, offers another try, and the provinces are still there', async ({ page }) => {
  // First the signal drops. Then a public Wi-Fi answers with its own page.
  let answer: 'drop' | 'page' | 'list' = 'drop';
  await page.route(LIST, (r) => (answer === 'drop' ? r.abort() : answer === 'page' ? r.fulfill({ contentType: 'text/html', body: '<h1>Mag-log in</h1>' }) : r.continue()));
  await page.goto('/bayan/');
  await page.getByLabel('Lalawigan, lungsod, o bayan').fill('Baguio');
  const [status, again] = [page.locator('.finder [role=status]'), page.getByRole('button', { name: 'Subukan ulit' })];
  await expect(status).toHaveText('Hindi makuha ang listahan. Nasa ibaba pa rin ang bawat lalawigan.');
  answer = 'page';
  await again.click();
  await expect(status).toHaveText('Hindi makuha ang listahan. Nasa ibaba pa rin ang bawat lalawigan.');
  await expect(page.locator('.regions a')).toHaveCount(audits.areas.length);
  answer = 'list';
  await again.click();
  await expect(page.locator('.finder__hits a').first()).toContainText('Baguio City');
  await expect(again).toBeHidden();
});

test('the letters of a town are as large in its row, and in the list of the finder, as in the key', async ({ page }, info) => {
  const letters = (where: string) => page.locator(`${where} .marks i`).evaluateAll((all) => all.map((e) => e.getBoundingClientRect().width / parseFloat(getComputedStyle(document.documentElement).fontSize)));
  for (const width of info.project.name === 'phone' ? [320, 360, 412, 600] : [768, 1024, 1440, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/bayan/');
    const key = Math.min(...await letters('.means'));
    await page.getByLabel('Lalawigan, lungsod, o bayan').fill('san fernando');
    await expect(page.locator('.finder__hits li').first()).toBeVisible();
    expect(Math.min(...await letters('.finder__hits')), `found at ${width}px`).toBeCloseTo(key, 1);
    await page.goto('/bayan/cebu/');
    const rows = await letters('.town-row > summary');
    expect(rows.length, `rows at ${width}px`).toBeGreaterThan(9);
    expect(Math.min(...rows), `rows at ${width}px`).toBeCloseTo(key, 1);
  }
});

test('without a script the provinces lead to every record', async ({ browser, baseURL }) => {
  // Without motion, because Playwright presses the next page while the two still dissolve into each other.
  const context = await browser.newContext({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto(`${baseURL!}/bayan/`);
  await expect(page.locator('.finder')).toBeHidden();
  await expect(page.locator('.regions a')).toHaveCount(audits.areas.length);
  await page.locator('.regions a', { hasText: 'Siquijor' }).click();
  await expect(page.locator('.town-row')).toHaveCount(audits.areas.find((a) => a.id === 'siquijor')!.places.length);
  await page.locator('.town-row summary').first().click();
  await expect(page.locator('.town-row a').first()).toBeVisible();
  await context.close();
});

test('the official record and the open dataset are named apart, with dates, licence, and links', async ({ page }) => {
  for (const [path, lang, official, open] of [['/bayan/', 'fil', 'Opisyal na rekord', 'Talahanayan, hindi opisyal'], ['/en/bayan/', 'en', 'Official record', 'Open dataset, not official']] as const) {
    await page.goto(path);
    const [record, dataset] = [page.locator('.origin .card', { hasText: official }), page.locator('.origin .card', { hasText: open })];
    await expect(record).toContainText(audits.record.publisher);
    await expect(record).not.toContainText(audits.dataset.publisher);
    await record.locator('summary').click();
    expect(await record.locator('li a').evaluateAll((as) => as.map((a) => [a.textContent, (a as HTMLAnchorElement).href]))).toEqual(audits.files.map((f) => [String(f.year), f.url]));
    await expect(dataset).toContainText(audits.dataset.publisher);
    await expect(dataset).toContainText(formatDate(audits.dataset.updatedOn, lang));
    await expect(dataset).toContainText(formatDate(audits.accessedOn, lang));
    await expect(dataset.getByRole('link', { name: audits.dataset.license })).toHaveAttribute('href', audits.dataset.licenseUrl);
    await expect(dataset.locator(`a[href="${audits.dataset.url}"]`)).toBeVisible();
  }
});

test('the chart shows the same shares as its table', async ({ page }) => {
  await page.goto('/en/bayan/');
  await page.locator('summary', { hasText: 'All the numbers' }).click();
  const counts = await page.locator('.counts tbody tr').evaluateAll((rows) => rows.map((r) => [...r.children].map((c) => Number(c.textContent!.replaceAll(',', '')))));
  const bars = await page.locator('.shares tbody tr').evaluateAll((rows) => rows.map((r) => ({ year: Number(r.children[0]!.textContent), said: r.children[2]!.textContent, wide: ['unmodified', 'qualified', 'rest'].map((k) => parseFloat(r.querySelector(`rect.${k}`)!.getAttribute('width')!)) })));
  expect(bars.map((b) => b.year)).toEqual(years);
  counts.forEach(([year, u, q, a, d, n, all], i) => {
    expect(u! + q! + a! + d! + n!, `${year}`).toBe(all);
    expect(bars[i]!.said).toBe(`${Math.round((u! / all!) * 100)}%`);
    [u!, q!, a! + d! + n!].forEach((part, k) => expect(bars[i]!.wide[k]!, `${year}`).toBeCloseTo((part / all!) * 100, 1));
  });
});
