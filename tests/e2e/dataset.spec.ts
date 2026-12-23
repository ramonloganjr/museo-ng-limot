import { fileSize } from '../../src/i18n/format.ts';
import { expect, test } from './helpers.ts';
test('every case file downloads, carries SAMPLE in its name, and parses', async ({ page, request }) => {
  await page.goto('/en/metodo/datos/');
  const files = await page.locator('h2#kaso ~ table').first().locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  expect(files).toHaveLength(12);
  for (const f of files) {
    expect(f).toContain('SAMPLE');
    const res = await request.get(f);
    expect(res.status(), f).toBe(200);
    const body = await res.text();
    if (f.endsWith('.json')) expect(JSON.parse(body)).toMatchObject({ sample: true, version: '0.4.0', license: 'MIT' });
    else expect(body.split('\r\n').length, f).toBeGreaterThan(2);
  }
});
test('the file of real records is never named as a sample, and holds every place in every year', async ({ page, request }) => {
  await page.goto('/en/metodo/datos/');
  const files = await page.locator('h2#audit ~ table a').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  expect(files).toHaveLength(1);
  expect(files[0]).toMatch(/\/museo-ng-limot-audit-opinions-\d{4}-\d{2}-\d{2}\.csv$/);
  const rows = (await (await request.get(files[0]!)).text()).trimEnd().split('\r\n');
  expect(rows[0]).toContain('psgc_code,place,kind,listed_under,region,year,opinion,page,report');
  // 1,724 places in nine reports.
  expect(rows).toHaveLength(1 + 1724 * 9);
});
test('every file is as large as the page says, so nobody on a small data plan is surprised', async ({ page, request }) => {
  for (const [path, links] of [['/metodo/datos/', 13], ['/bayan/', 1]] as const) {
    await page.goto(path);
    const files = await page.locator('main a[download]').evaluateAll((as) => as.map((a) => ({ href: a.getAttribute('href')!, words: (a.closest('tr') ?? a).textContent! })));
    expect(files, path).toHaveLength(links);
    for (const f of files) expect(f.words, f.href).toContain(fileSize((await (await request.get(f.href)).body()).length));
  }
});
