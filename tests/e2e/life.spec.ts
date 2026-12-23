import { expect, test } from './helpers.ts';

const MARK = '1987';
test('a birth year fills the book and never leaves the page', async ({ page, context }) => {
  const sent: string[] = [];
  await page.goto('/panahon/');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  context.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''} ${JSON.stringify(r.headers())}`));

  await page.getByLabel('Taon ng kapanganakan mo').fill(MARK);
  await page.keyboard.press('Enter');
  const heading = page.getByRole('heading', { name: `Ipinanganak noong ${MARK}` });
  await expect(heading).toBeFocused();
  await expect(page.locator('.is-birth')).toContainText('Ipinanganak ka.');
  // Someone born in 1987 turned 1 in 1988.
  await expect(page.locator('.life__book tbody tr', { hasText: '1988' }).locator('.age')).toHaveText('1');
  await expect(page.locator('.life__big')).toContainText('4 sa 17');

  await page.waitForTimeout(500);
  expect(sent.filter((r) => r.includes(MARK))).toEqual([]);
  expect(page.url()).not.toContain(MARK);
  const stored = await page.evaluate(async () => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie, history.state, 'caches' in window ? await Promise.all((await caches.keys()).map(async (k) => (await (await caches.open(k)).keys()).map((r) => r.url))) : []]));
  expect(stored).not.toContain(MARK);
});

test('a wrong year is explained in words and keeps the focus on the field', async ({ page }) => {
  await page.goto('/panahon/');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  const field = page.getByLabel('Taon ng kapanganakan mo');
  const go = page.getByRole('button', { name: 'Isulat ang edad ko sa libro' });
  for (const [typed, says] of [['', 'Isulat muna ang taon.'], ['98', 'Apat na numero ang kailangan'], ['1949', 'Nagsisimula sa 1950'], ['2999', 'Hindi pa dumarating']] as const) {
    await field.fill(typed);
    await go.click();
    await expect(page.getByRole('alert')).toContainText(says);
    await expect(field).toBeFocused();
    await expect(field).toHaveAttribute('aria-invalid', 'true');
  }
  await field.fill('1998');
  await go.click();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('amounts are shown by type, with no grand total', async ({ page }) => {
  await page.goto('/en/panahon/1998/');
  const kinds = page.locator('.sums dt');
  await expect(kinds).toHaveText(['Alleged', 'Audited', 'Charged', 'Established by a court']);
  await expect(page.locator('.life__sum')).toContainText('Do not add these together');
  await expect(page.locator('.sums')).toContainText('unknown amount');
});

test('what an amount means is always written under it, never squeezed in beside it', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'it sets its own widths');
  await page.goto('/panahon/1998/');
  const beside: number[] = [];
  for (let width = 280; width <= 1560; width += 40) {
    await page.setViewportSize({ width, height: 900 });
    if (await page.locator('.sums > div').evaluateAll((rows) => rows.some((r) => { const [note, sum] = ['.sums__note', '.figure'].map((c) => r.querySelector(c)?.getBoundingClientRect()); return note && sum && note.top < sum.bottom - 2; }))) beside.push(width);
  }
  expect(beside).toEqual([]);
});
test('a year with no cases says so without claiming nothing happened', async ({ page }) => {
  await page.goto('/en/panahon/2026/');
  await expect(page.locator('.life__sum')).toContainText('That does not mean nothing happened');
  await expect(page.locator('.life__sum')).not.toContainText('0 of 0');
});

test('sharing says the year is in the link, and copies only when asked', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Clipboard permission can only be granted in Chromium');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(() => { Object.defineProperty(navigator, 'share', { value: undefined }); });
  await page.goto('/panahon/1998/');
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0);
  await expect(page.locator('.life__share')).toContainText('Nakasulat sa link ang 1998');
  // The box is there before the news, or a screen reader would not announce it.
  await expect(page.locator('.life__share [role=status]')).toHaveText('');
  await page.getByRole('button', { name: 'Ibahagi ang taong 1998' }).click();
  await expect(page.locator('.life__share [role=status]')).toHaveText('Nakopya ang link.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/panahon\/1998\/$/);
});
