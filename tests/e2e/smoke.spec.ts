import { expect, ROOM, sideways, test, tier } from './helpers.ts';

/** The same short visit in every browser engine. */
test('a visitor follows the peso from the lobby to the end of the room', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('11 sentimo');
  await page.getByRole('link', { name: 'Sundan ang piso' }).click();
  await expect(page).toHaveURL(new RegExp(`${ROOM}$`));
  await expect.poll(() => tier(page), { timeout: 12_000 }).not.toBe('core');
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 500) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(30); }
  await expect(page.locator('.five a.pull')).toBeVisible();
  await expect(page.locator('.five a.pull')).toHaveAttribute('href', /^https:\/\/www\.ombudsman\.gov\.ph\//);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});
test('the peso sign and enye come from our own fonts', async ({ page }) => {
  await page.goto(ROOM);
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(async () => {
    const ask = async (font: string, text: string) => (await document.fonts.load(font, text)).map((f) => f.status);
    return [await ask('800 40px Archivo', '₱'), await ask('800 40px Archivo', 'ñ'), await ask('16px "Courier Prime"', '₱'), await ask('16px "Courier Prime"', 'ñ')];
  });
  for (const faces of loaded) { expect(faces.length).toBeGreaterThan(0); expect(new Set(faces)).toEqual(new Set(['loaded'])); }
});
