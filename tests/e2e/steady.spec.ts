import { expect, ROOM, test } from './helpers.ts';

/** Late scripts may add things to a page. They may not push what the visitor is already looking at. */
for (const path of ['/', '/en/', ROOM, '/hanap/', '/en/silid/', '/metodo/']) {
  test(`${path} stands still when its scripts arrive`, async ({ page }) => {
    const places = async () => {
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      return page.evaluate(() => [...document.querySelectorAll('header a, h1')].map((e) => { const r = e.getBoundingClientRect(); return `${e.textContent!.trim()} ${Math.round(r.x)},${Math.round(r.y)}`; }));
    };
    await page.route('**/_astro/*.js', (r) => r.abort());
    await page.goto(path);
    await expect(page.locator('#lite')).toBeHidden();
    const before = await places();
    expect(before.length).toBeGreaterThan(5);
    await page.unroute('**/_astro/*.js');
    await page.goto(path);
    await expect(page.locator('#lite')).toBeVisible();
    expect(await places()).toEqual(before);
  });
}
