import { expect, test } from './helpers.ts';

test.describe('Orasan', () => {
  // Late evening in Los Angeles is already the next day in Manila.
  test.use({ timezoneId: 'America/Los_Angeles' });
  test('counts by the date in Manila, not on the visitor\'s phone', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-01T15:59:00Z')); // 23:59 on January 1 in Manila
    await page.goto('/orasan/');
    await expect(page.locator('.clock__n')).toHaveText('4,672');
    await page.clock.setFixedTime(new Date('2027-01-01T16:01:00Z')); // 00:01 on January 2 in Manila
    await page.reload();
    await expect(page.locator('.clock__n')).toHaveText('4,673');
  });
  test('a stopped clock stays stopped and an appealed one keeps running', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2030-06-01T04:00:00Z'));
    await page.goto('/orasan/');
    const stopped = page.locator('.card', { hasText: 'Multo sa Payroll' });
    await expect(stopped.locator('.card__days b')).toHaveText('6,150');
    await expect(stopped).toContainText('Huminto na ang orasan');
    const appealed = page.locator('.card', { hasText: 'Ang Binhing Hindi Dumating' });
    await expect(appealed.locator('.card__days b')).toHaveText('5,919');
    await expect(appealed).toContainText('May apela sa desisyon. Tumatakbo pa ang orasan.');
    await expect(appealed).toContainText('OUT');
    await expect(appealed.locator('.punch')).toContainText('wala pa');
  });
  test('a phone whose clock is set to the past never shows fewer days than have gone by', async ({ page }) => {
    const printed = /clock__n[^>]*>([\d,]+)</.exec(await (await page.request.get('/orasan/')).text())![1]!;
    await page.clock.setFixedTime(new Date('2007-01-01T04:00:00Z'));
    await page.goto('/orasan/');
    await expect(page.locator('.clock__n')).toHaveText(printed);
    expect(await page.locator('.card__days b').allTextContents()).not.toContainEqual(expect.stringContaining('-'));
  });
  test('every row is drawn on the same scale of years', async ({ page }) => {
    await page.goto('/orasan/');
    const scale = await page.locator('.scale svg rect').evaluateAll((r) => r.map((e) => Math.round(e.getBoundingClientRect().left)));
    expect(scale.length).toBeGreaterThan(1);
    for (const row of await page.locator('.card').all()) expect(await row.locator('.card__tick').evaluateAll((r) => r.map((e) => Math.round(e.getBoundingClientRect().left)))).toEqual(scale);
    // An open clock still runs off the edge of the page, without making it scroll sideways.
    const line = page.locator('.card[data-running] .card__line').first();
    const reach = await line.evaluate((e) => e.getBoundingClientRect().right + parseFloat(getComputedStyle(e, '::after').width) - document.documentElement.clientWidth);
    expect(Math.abs(reach)).toBeLessThan(1);
  });
  test('marks a record stale on day 91, not day 90', async ({ page }) => {
    const mark = page.locator('.card', { hasText: 'Ang Parola' }).locator('[data-stale]'); // verified 2026-12-10
    await page.clock.setFixedTime(new Date('2027-03-10T04:00:00Z'));
    await page.goto('/orasan/');
    await expect(mark).toBeHidden();
    await page.clock.setFixedTime(new Date('2027-03-11T04:00:00Z'));
    await page.reload();
    await expect(mark).toBeVisible();
  });
});
test('acquittals and dismissals are stamped as large as convictions', async ({ page }) => {
  await page.goto('/kaso/binhing-hindi-dumating/');
  const size = async (s: string) => page.locator(`.stamp[data-status=${s}] b`).first().evaluate((e) => [getComputedStyle(e).fontSize, getComputedStyle(e).color, getComputedStyle(e).fontWeight].join());
  const convicted = await size('convicted');
  for (const s of ['charged', 'acquitted', 'dismissed']) expect(await size(s)).toBe(convicted);
  // Each status has its own icon and its own words.
  const marks = await page.locator('.stamp').evaluateAll((els) => Object.fromEntries(els.map((e) => [e.getAttribute('data-status')!, `${e.querySelector('svg')!.innerHTML}|${e.textContent}`])));
  expect(new Set(Object.values(marks)).size).toBe(Object.keys(marks).length);
});
