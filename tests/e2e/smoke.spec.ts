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
  await expect(page.locator('.five a.btn')).toBeVisible();
  await expect(page.locator('.five a.btn')).toHaveAttribute('href', /^https:\/\/www\.ombudsman\.gov\.ph\//);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});
test('a visitor takes the envelope, signs, and sees the wall give way', async ({ page }) => {
  test.slow();
  await page.goto('/silid/ikaw-ang-engineer/');
  await expect.poll(() => tier(page), { timeout: 12_000 }).toBe('full');
  for (const to of ['kinuha', 'pumirma', 'bumigay']) await page.locator(`.choice[href="#${to}"]`).filter({ visible: true }).click();
  await expect(page.locator('#bumigay')).toBeVisible();
  await expect(page.locator('.leaf').filter({ visible: true })).toHaveCount(1);
  // The wall in two pieces, at rest: the picture the page was printed with.
  const wall = page.locator('#bumigay [data-wall-shape]');
  const printed = /id="bumigay"[\s\S]*?data-wall-shape[^>]*? d="([^"]+)"/.exec(await (await page.request.get('/silid/ikaw-ang-engineer/')).text())![1]!;
  await expect.poll(() => wall.getAttribute('d'), { timeout: 12_000 }).toBe(printed);
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});
test('a receipt opens on the two prices, and the list can be filtered', async ({ page }) => {
  await page.goto('/silid/magkano-dapat/');
  await page.locator('.receipt summary').first().click();
  await expect(page.locator('.receipt__paid').first()).toBeVisible();
  await expect(page.locator('.receipt__said').first()).toContainText('Hula mo');
  await page.goto('/nasaan-na-sila/');
  await page.locator('.thumb', { has: page.locator('[value=acquitted]') }).click();
  await expect(page.locator('.charge[data-r=convicted]').filter({ visible: true })).toHaveCount(0);
  await expect(page.locator('.charge[data-r=acquitted]').first()).toBeVisible();
  expect(await sideways(page)).toBeLessThanOrEqual(0);
});
test('the label and the bar stand on one ground at the top, and the bar has its own once the page passes under it', async ({ page }) => {
  // With no ground there may be no filter either. It would change the blue that shows through.
  const grounds = () => page.evaluate(() => [getComputedStyle(document.querySelector('.sample, .real')!), getComputedStyle(document.querySelector('.top')!, '::before')].map((s) => !/, 0\)$/.test(s.backgroundColor) ? s.backgroundColor : /^(none|saturate\(1\) blur\(0px\))?$/.test(s.backdropFilter) ? 'none' : s.backdropFilter));
  for (const path of ['/', '/bayan/']) for (const colorScheme of ['light', 'dark'] as const) for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    const at = `${path} in ${colorScheme}, motion: ${reducedMotion}`;
    await page.emulateMedia({ colorScheme, reducedMotion });
    await page.goto(path);
    const [label, bar] = await grounds();
    expect(bar, at).toBe(label);
    await page.evaluate(() => scrollTo({ top: 600, behavior: 'instant' }));
    await expect.poll(async () => (await grounds())[1], at).toMatch(/, 0\.8\d*\)$/);
  }
  // A page that fits on the screen never passes under the bar.
  await page.setViewportSize({ width: 800, height: 3000 });
  await page.goto('/metodo/');
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  const [label, bar] = await grounds();
  expect(bar, 'on a page too short to scroll').toBe(label);
});
test('in Lite Mode the bar gets a solid ground, and no filter that a cheap phone would have to draw', async ({ page }) => {
  await page.goto('/silid/');
  await page.locator('#lite').click();
  await expect(page.locator('html')).toHaveAttribute('data-lite', '');
  await page.evaluate(() => scrollTo({ top: 600, behavior: 'instant' }));
  const bar = () => page.evaluate(() => { const s = getComputedStyle(document.querySelector('.top')!, '::before'); return [s.backgroundColor === getComputedStyle(document.body).backgroundColor, s.backdropFilter]; });
  await expect.poll(bar).toEqual([true, 'none']);
});
test('the peso sign and enye come from our own fonts', async ({ page }) => {
  await page.goto(ROOM);
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(async () => {
    const ask = async (font: string, text: string) => (await document.fonts.load(font, text)).map((f) => f.status);
    return [await ask('700 40px Inter', '₱'), await ask('700 40px Inter', 'ñ'), await ask('400 17px Inter', '₱'), await ask('400 17px Inter', 'ñ')];
  });
  // The page itself asks for that font, and does not only know it.
  expect(await page.locator('h1').evaluate((e) => getComputedStyle(e).fontFamily.split(',')[0]!.replaceAll('"', ''))).toBe('Inter');
  for (const faces of loaded) { expect(faces.length).toBeGreaterThan(0); expect(new Set(faces)).toEqual(new Set(['loaded'])); }
});
test('a visitor asks the museum, and is refused when the question is an accusation', async ({ page }) => {
  await page.goto('/tanong/');
  await page.locator('#tanong').fill('Ano ang ghost project?');
  await page.getByRole('button', { name: 'Iabot' }).click();
  await expect(page.locator('#sagot h2')).toHaveText('Ghost project');
  await page.locator('#tanong').fill('Corrupt ba si Perla Di-Umano?');
  await page.keyboard.press('Enter');
  await expect(page.locator('#sagot h2')).toHaveText('Hindi kami nagtatatak ng tao');
});
test('a visitor punches a bingo card, then tears a leaf off the year', async ({ page }) => {
  await page.goto('/silid/palusot-bingo/');
  await expect(page.locator('.asks li').filter({ visible: true })).toHaveCount(0);
  await page.locator('.spot label').first().click();
  await expect(page.locator('.asks li').filter({ visible: true })).toHaveCount(1);
  await page.goto('/silid/limot-wrapped/');
  await page.locator('.leaf__next').first().click();
  await expect(page.locator('.leaf').nth(1).locator('h2')).toBeInViewport();
});
test('a visitor reads every word of a recording without playing it', async ({ page }) => {
  await page.goto('/silid/boses-ng-baha/');
  await expect(page.locator('.band__go').first()).toBeVisible();
  await expect(page.locator('.band__words li').first()).toBeVisible();
  expect(await page.locator('audio').evaluateAll((as) => (as as HTMLAudioElement[]).every((a) => a.paused))).toBe(true);
});

test('Lite chosen in one tab reaches the other open tabs', async ({ page, context }) => {
  await page.goto('/orasan/');
  const other = await context.newPage();
  await other.goto('/');
  await page.locator('#lite').click();
  await expect(other.locator('html')).toHaveAttribute('data-lite', '');
  await expect(other.locator('#lite')).toHaveAttribute('aria-pressed', 'true');
  await other.locator('#lite').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-lite');
  await expect(page.locator('#lite')).toHaveAttribute('aria-pressed', 'false');
});
