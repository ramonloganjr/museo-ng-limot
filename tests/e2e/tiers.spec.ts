import type { Page } from '@playwright/test';
import { expect, ROOM, sideways, test, tier } from './helpers.ts';

const SCENES = 7;
const readable = async (page: Page) => {
  await expect(page.locator('main h2')).toHaveCount(SCENES + 1);
  // Nothing with words in it may be hidden or see-through, wherever the visitor is.
  const hidden = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main h1, main h2, main h3, main p, main li, main dt, main dd')]
    .filter((e) => !e.closest('details:not([open]), [hidden], .hidden, [data-wait], [aria-hidden=true]'))
    .filter((e) => !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
    .map((e) => e.textContent!.trim().slice(0, 40)));
  expect(hidden).toEqual([]);
};
const walk = async (page: Page) => {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 450) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(40); }
};

test.describe('Core', () => {
  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });
    test('the room reads as an article with working source drawers', async ({ page }) => {
      await page.goto(ROOM);
      await expect(page.locator('main h2')).toHaveCount(SCENES + 1);
      const drawer = page.locator('.s-piso details.drawer');
      await drawer.locator('summary').click();
      await expect(drawer.locator('blockquote').first()).toBeVisible();
      await expect(page.locator('#lite')).toBeHidden();
    });
    test('Sa Panahon Mo explains how to use the book by hand', async ({ page }) => {
      await page.goto('/panahon/');
      await expect(page.locator('.life__form')).toBeHidden();
      await expect(page.locator('.life__byhand')).toBeVisible();
      await expect(page.locator('.life__book tbody tr').first()).toBeVisible();
    });
  });
  test('reduced motion loads no motion code at all', async ({ page }) => {
    const asked: string[] = [];
    page.on('request', (r) => asked.push(r.url()));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(ROOM);
    await page.waitForTimeout(1500);
    expect(await tier(page)).toBe('core');
    expect(asked.filter((u) => /\/(gsap|room|ink-shader|ink-worker)[.-]/.test(u))).toEqual([]);
    await readable(page);
  });
  test('Lite Mode loads no fonts, no motion code, and keeps every fact', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('museo:lite', '1'));
    const asked: string[] = [];
    page.on('request', (r) => asked.push(r.url()));
    await page.goto(ROOM);
    await page.waitForTimeout(1500);
    expect(asked.filter((u) => /\.woff2|\/(gsap|room|ink-shader|ink-worker)[.-]/.test(u))).toEqual([]);
    await expect(page.locator('#lite')).toHaveAttribute('aria-pressed', 'true');
    await readable(page);
    expect(await sideways(page)).toBeLessThanOrEqual(0);
  });
  test('Lite Mode never breaks a number across two lines, whatever font the phone has', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('museo:lite', '1'));
    for (const font of ['', 'Verdana, sans-serif']) {
      for (const [path, number] of [['/orasan/', '.clock__n'], ['/orasan/', '.lane__days b'], ['/panahon/1998/', '.life__big .figure'], ['/silid/magkano-dapat/', '.receipt output'], ['/silid/hindi-naitayo/', '.level__n b'], ['/silid/limot-wrapped/', '.leaf__n'], ['/tanong/', '.says__figure'], ['/silid/bulwagan-ng-tapang/', '.deed__verb'], ['/silid/palusot-bingo/', '.spot__says'], ['/klase/', '.program__min b'], ['/silid/boses-ng-baha/', '.band__size']] as const) {
        await page.goto(path);
        if (font) await page.evaluate((f) => { document.documentElement.style.setProperty('--font', f); document.documentElement.style.setProperty('--font-display', f); }, font);
        const broken = await page.locator(number).evaluateAll((els) => els.flatMap((e) => {
          const text = document.createTreeWalker(e, NodeFilter.SHOW_TEXT).nextNode()!;
          return [...text.textContent!.matchAll(/\d[\d,]*/g)].filter((m) => {
            const r = document.createRange();
            r.setStart(text, m.index);
            r.setEnd(text, m.index + m[0].length);
            return new Set([...r.getClientRects()].map((c) => Math.round(c.top))).size > 1;
          }).map((m) => m[0]);
        }));
        expect(broken, `${number} in ${font || 'the usual font'}`).toEqual([]);
        expect(await sideways(page), path).toBeLessThanOrEqual(0);
      }
    }
  });
  test('Lite Mode turns on by itself when the browser asks to save data', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-lite', '');
  });
});

test('nothing moves when our fonts arrive late', async ({ page }) => {
  test.slow();
  await page.route(/\.woff2$/, async (r) => { await new Promise((ok) => setTimeout(ok, 900)); await r.continue(); });
  await page.addInitScript(() => {
    const w = window as unknown as { cls: number };
    w.cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number })[]) w.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  });
  for (const path of ['/', ROOM, '/panahon/', '/orasan/', '/kaso/binhing-hindi-dumating/', '/paraan/', '/paraan/ghost-project/', '/nasaan-na-sila/', '/silid/', '/silid/magkano-dapat/', '/silid/hindi-naitayo/', '/silid/ikaw-ang-engineer/', '/metodo/', '/metodo/halaga/', '/en/', '/en/orasan/', '/silid/limot-wrapped/', '/silid/palusot-bingo/', '/silid/boses-ng-baha/', '/silid/bulwagan-ng-tapang/', '/klase/', '/tanong/']) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    expect(await page.evaluate(() => (window as unknown as { cls: number }).cls), path).toBeLessThan(0.05);
  }
});

test.describe('Full', () => {
  test('blocked motion scripts leave a complete page and no error', async ({ page }) => {
    await page.route(/\/_astro\/(gsap|room|boot|pork-barrel).*\.js/, (r) => r.abort());
    await page.goto(ROOM);
    await walk(page);
    expect(await tier(page)).toBe('core');
    await readable(page);
  });
  test('every script blocked still leaves a complete page', async ({ page }) => {
    await page.route(/\.js(\?|$)/, (r) => r.abort());
    await page.goto(ROOM);
    await walk(page);
    await readable(page);
  });
  test('a very late script leaves the scene in view alone and starts with the ones ahead', async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((ok) => { release = ok; });
    await page.route(/\/_astro\/room\..*\.js/, async (r) => { await held; await r.continue(); });
    await page.goto(ROOM);
    await page.locator('.s-ngo').scrollIntoViewIfNeeded();
    await page.evaluate(() => document.querySelector('.s-ngo')!.scrollIntoView());
    await page.waitForTimeout(400);
    const before = await page.screenshot();
    const y = await page.evaluate(() => scrollY);
    release();
    await expect.poll(() => tier(page)).not.toBe('core');
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => scrollY), 'the page must not move under the reader').toBe(y);
    expect(before.equals(await page.screenshot()), 'the scene in view must look the same').toBe(true);
    await readable(page);
  });
  test('the scenes run, words stay readable, and nothing is left behind', async ({ page }) => {
    await page.route(/\/_astro\/ink-shader.*\.js/, (r) => r.abort());
    await page.goto(ROOM);
    await expect.poll(() => tier(page)).toBe('full');
    const line = page.locator('[data-words]');
    const whole = await line.innerHTML();
    await line.evaluate((e) => { const w = window as unknown as { most: number }; w.most = 0; new MutationObserver(() => { w.most = Math.max(w.most, e.querySelectorAll('.word').length); }).observe(e, { childList: true, subtree: true }); });
    await walk(page);
    await page.waitForTimeout(1200);
    await readable(page);
    // The key line landed word by word, and is one plain sentence again.
    expect(await page.evaluate(() => (window as unknown as { most: number }).most)).toBeGreaterThan(2);
    expect(await line.innerHTML()).toBe(whole);
    // The balance ends on the figure from the records.
    await expect(page.locator('.journey__left')).toContainText('0.11');
    // Ink that came back is remembered on this device only.
    expect(await page.evaluate(() => localStorage.getItem('museo:ink'))).toBeTruthy();
  });
  test('the sum left matches the map when a slow phone jumps down the page', async ({ page }) => {
    await page.goto(ROOM);
    await expect.poll(() => tier(page)).not.toBe('core');
    // The phone is busy while the page is measured again, so the jump and the new measurements land together.
    await page.evaluate(() => {
      scrollTo(0, document.documentElement.scrollHeight);
      const start = performance.now();
      while (performance.now() - start < 1100);
    });
    await expect(page.locator('[data-left]')).toHaveText('₱0.11');
  });
  test('a room that is printed halfway puts the true sum on paper, then goes on', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'one printer is enough');
    await page.goto(ROOM);
    await expect.poll(() => tier(page)).not.toBe('core');
    const left = page.locator('[data-left]');
    await expect(left).toHaveText('₱1.00');
    // This listener is added last, so it sees the page as the printer will.
    await page.evaluate(() => addEventListener('beforeprint', () => { document.body.dataset['paper'] = `${document.querySelector('[data-left]')!.textContent} ${document.querySelectorAll('.is-live, .ink__full[mask]').length}`; }));
    await page.pdf();
    await expect(page.locator('body')).toHaveAttribute('data-paper', '₱0.11 0');
    await expect.poll(() => tier(page)).not.toBe('core');
    await expect(left).toHaveText('₱1.00');
  });
  test('only the journey sticks, for no more than three screens', async ({ page }) => {
    await page.goto(ROOM);
    await expect.poll(() => tier(page)).not.toBe('core');
    const screens = await page.evaluate(() => {
      const box = document.querySelector<HTMLElement>('[data-journey]')!;
      return (box.offsetHeight - innerHeight) / innerHeight;
    });
    expect(screens).toBeLessThanOrEqual(3);
  });
  test('turning Lite on stops the motion at once', async ({ page }) => {
    await page.goto(ROOM);
    await expect.poll(() => tier(page)).not.toBe('core');
    await page.locator('#lite').click();
    await expect.poll(() => tier(page)).toBe('core');
    await readable(page);
  });
});

test.describe('Enhanced', () => {
  const cores = (page: Page, n: number) => page.addInitScript((n) => { Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => n }); }, n);
  // The site refuses this tier on a weak device, and GitHub's computers have two cores.
  test.beforeEach(({ page }) => cores(page, 8));
  test('a phone with two cores is never sent the shader', async ({ page }) => {
    let asked = false;
    page.on('request', (r) => { asked ||= /\/_astro\/ink-worker/.test(r.url()); });
    await cores(page, 2);
    await page.goto(ROOM);
    await expect.poll(() => tier(page), { timeout: 15_000 }).toBe('full');
    await walk(page);
    expect(await tier(page)).toBe('full');
    expect(asked).toBe(false);
  });
  test('one shader canvas at a time, and it cleans up after itself', async ({ page }) => {
    await page.addInitScript(() => { new MutationObserver((_, o) => { if (document.documentElement) { document.documentElement.setAttribute('data-force-shader', ''); o.disconnect(); } }).observe(document, { childList: true }); });
    // Waking the graphics chip froze the page for up to 0.4 seconds, so the page itself must never do it.
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) { document.documentElement.setAttribute('data-drew-here', ''); return (real as (...a: unknown[]) => unknown).apply(this, a); } as typeof real;
    });
    await page.goto(ROOM);
    await expect.poll(() => tier(page), { timeout: 15_000 }).toBe('enhanced');
    let most = 0;
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 300) {
      await page.evaluate((y) => scrollTo(0, y), y);
      await page.waitForTimeout(60);
      most = Math.max(most, await page.locator('canvas').count());
    }
    expect(most).toBeLessThanOrEqual(1);
    await expect(page.locator('html')).not.toHaveAttribute('data-drew-here');
    await readable(page);
  });
  test('without the shader worker, the ordinary ink stays', async ({ page }) => {
    let asked = false;
    await page.route(/\/_astro\/ink-worker.*\.js/, (r) => { asked = true; return r.abort(); });
    await page.goto(ROOM);
    await expect.poll(() => asked, { timeout: 15_000 }).toBe(true);
    await walk(page);
    expect(await tier(page)).toBe('full');
    expect(await page.locator('canvas').count()).toBe(0);
    await readable(page);
  });
});
