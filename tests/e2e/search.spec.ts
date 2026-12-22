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
test('a failed index is admitted, and the full list stays', async ({ page }) => {
  await page.route('**/pagefind/**', (r) => r.abort());
  await page.goto('/en/hanap/');
  await page.getByLabel('A word, name, or place').fill('seed');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status').first()).toContainText('Search could not load');
  await expect(page.locator('.toc a').first()).toBeVisible();
});
