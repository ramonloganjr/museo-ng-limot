import { expect, test } from './helpers.ts';
test('search loads its index only when used, and finds a case', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => r.url().includes('/pagefind/') && asked.push(r.url()));
  await page.goto('/hanap/');
  await page.waitForLoadState('networkidle');
  expect(asked).toEqual([]);
  await page.getByLabel('Salita, pangalan, o lugar').fill('binhi');
  await page.keyboard.press('Enter');
  await expect(page.locator('.hits a').first()).toBeVisible();
  await expect(page.locator('.hits')).toContainText('Binhing Hindi Dumating');
  expect(page.url()).not.toContain('binhi');
  await page.getByLabel('Salita, pangalan, o lugar').fill('zzxqv');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').first()).toContainText('Walang tumugma sa "zzxqv"');
});
test('results carry the names of their pages, and all of them can be reached', async ({ page }) => {
  await page.goto('/hanap/');
  const box = page.getByLabel('Salita, pangalan, o lugar');
  await box.fill('kaso');
  await page.keyboard.press('Enter');
  const status = page.locator('.find [role=status]');
  await expect(status).toContainText('pahina ang may "kaso"');
  const total = Number(/^(\d+)/.exec((await status.textContent())!)![1]);
  expect(total).toBeGreaterThan(12);
  const hits = page.locator('.hits a');
  await expect(hits).toHaveCount(12);
  const more = page.locator('[data-more-button]');
  while (await more.isVisible()) {
    const before = await hits.count();
    await more.click();
    await expect(hits).toHaveCount(Math.min(total, before + 12));
    await expect(hits.nth(before)).toBeFocused();
  }
  await expect(hits).toHaveCount(total);
  // The clock page's heading is a number of days. Its name is not.
  await expect(hits.filter({ hasText: 'Orasan ng Hustisya' })).toHaveCount(1);
  // A space next to a marked word is part of the sentence.
  const glued = await page.locator('.hits mark').evaluateAll((marks) => marks.filter((m) => /[\p{L}\d]$/u.test(m.previousSibling?.textContent ?? '') || /^[\p{L}\d]/u.test(m.nextSibling?.textContent ?? '')).map((m) => m.parentElement!.textContent));
  expect(glued).toEqual([]);
});
test('a value printed next to its label can be found', async ({ page }) => {
  await page.goto('/hanap/');
  await page.getByLabel('Salita, pangalan, o lugar').fill('Disyembre');
  await page.keyboard.press('Enter');
  await expect(page.locator('.find [role=status]')).toContainText('pahina ang may "Disyembre"');
  // On a memo the date is an element of its own, right after the words before it.
  await expect(page.locator('.hits')).toContainText(/ng Limot\. Disyembre \d+, 2026/);
});
test('a slow first search says it is working, and never mixes with the next one', async ({ page }) => {
  // The library is late, so both questions wait for it together.
  await page.route('**/pagefind/pagefind.js', async (r) => { await new Promise((ok) => setTimeout(ok, 800)); await r.continue(); });
  await page.goto('/hanap/');
  const box = page.getByLabel('Salita, pangalan, o lugar');
  await box.fill('kaso');
  await page.keyboard.press('Enter');
  const status = page.locator('.find [role=status]');
  await expect(status).toHaveText('Hinahanap…');
  await box.fill('binhi');
  await page.keyboard.press('Enter');
  await expect(status).toContainText('"binhi"');
  await page.waitForTimeout(400);
  await expect(status).toContainText('"binhi"');
  const links = await page.locator('.hits a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).pathname));
  expect(new Set(links).size).toBe(links.length);
  expect(links.length).toBe(Math.min(12, Number(/^(\d+)/.exec((await status.textContent())!)![1])));
});
test('the search box is there before its script, so the list never jumps', async ({ page, browser }, info) => {
  // Chromium reports an aborted page transition whenever Playwright intercepts requests. Visitors do not get it, so this test goes without transitions.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const top = () => page.locator('#listahan').evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
  await page.goto('/hanap/');
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const settled = await top();
  await page.route('**/_astro/hanap*.js', (r) => r.abort());
  await page.reload();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  expect(await top()).toBe(settled);
  // The script never arrived. The button still leads to the full list, and the word stays out of the address.
  await page.getByLabel('Salita, pangalan, o lugar').fill('binhi');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#listahan$/);
  expect(page.url()).not.toContain('binhi');
  // With scripts off there is no box to disappoint anyone.
  const off = await browser.newContext({ javaScriptEnabled: false, baseURL: info.project.use.baseURL! });
  const plain = await off.newPage();
  await plain.goto('/hanap/');
  await expect(plain.locator('.find form')).toBeHidden();
  await expect(plain.locator('.toc a').first()).toBeVisible();
  await off.close();
});
test('a failed index is admitted, and the full list stays', async ({ page }) => {
  await page.route('**/pagefind/**', (r) => r.abort());
  await page.goto('/en/hanap/');
  await page.getByLabel('A word, name, or place').fill('seed');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').first()).toContainText('Search could not load');
  await expect(page.locator('.toc a').first()).toBeVisible();
});
