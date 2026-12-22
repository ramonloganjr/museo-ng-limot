import { expect, test } from './helpers.ts';
test('every dataset file downloads, carries SAMPLE in its name, and parses', async ({ page, request }) => {
  await page.goto('/en/metodo/datos/');
  const files = await page.locator('.files a').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
  expect(files).toHaveLength(12);
  for (const f of files) {
    expect(f).toContain('SAMPLE');
    const res = await request.get(f);
    expect(res.status(), f).toBe(200);
    const body = await res.text();
    if (f.endsWith('.json')) expect(JSON.parse(body)).toMatchObject({ sample: true, version: '0.3.1', license: 'MIT' });
    else expect(body.split('\r\n').length, f).toBeGreaterThan(2);
  }
});
