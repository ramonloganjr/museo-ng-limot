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
