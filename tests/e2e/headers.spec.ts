import { test as plain } from '@playwright/test';
import { expect, PAGES, test } from './helpers.ts';
test('every page sends the security headers', async ({ request }) => {
  for (const path of PAGES) {
    const h = (await request.get(path)).headers();
    expect(h['content-security-policy'], path).toContain("default-src 'none'");
    expect(h['content-security-policy'], path).not.toMatch(/unsafe-inline|unsafe-eval(?<!wasm-unsafe-eval)|https?:/);
    expect(h['content-security-policy']!.includes('wasm-unsafe-eval'), path).toBe(path.endsWith('/hanap/'));
    expect(h['content-security-policy']).toMatch(/frame-ancestors 'none'/);
    expect(h).toMatchObject({ 'strict-transport-security': 'max-age=31536000; includeSubDomains', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cross-origin-opener-policy': 'same-origin' });
    expect(h['permissions-policy']).toContain('geolocation=()');
  }
});
// The browser logs these on purpose, so this test skips the error watcher.
plain('the policy stops an injected script and an injected style', async ({ page }) => {
  await page.goto('/orasan/');
  const ran = await page.evaluate(async () => {
    const s = document.createElement('script');
    s.textContent = 'window.__injected = true';
    document.body.append(s);
    document.body.insertAdjacentHTML('beforeend', '<p id="x" style="position:fixed">x</p>');
    return { script: '__injected' in window, style: getComputedStyle(document.getElementById('x')!).position };
  });
  expect(ran).toEqual({ script: false, style: 'static' });
});
test('no page asks another site for anything', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (r) => { if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(r.url())) outside.push(r.url()); });
  for (const path of ['/', '/silid/pork-barrel/', '/panahon/', '/orasan/', '/kaso/binhing-hindi-dumating/', '/metodo/halaga/', '/silid/', '/nasaan-na-sila/', '/paraan/ghost-project/', '/silid/magkano-dapat/', '/silid/hindi-naitayo/', '/silid/ikaw-ang-engineer/', '/hanap/', '/silid/limot-wrapped/', '/silid/palusot-bingo/', '/silid/boses-ng-baha/', '/silid/bulwagan-ng-tapang/', '/klase/', '/tanong/']) { await page.goto(path); await page.waitForLoadState('networkidle'); }
  expect(outside).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
});
