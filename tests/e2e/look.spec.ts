import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { token } from '../../src/styles/palette.ts';
import { contrast, expect, PAGES, rgb, sideways, test } from './helpers.ts';

/** The appearance: the device's own setting, light, or dark. And the two things that must stay right in all of them, the logo and the warning. */
const CANVAS = { light: rgb(token('canvas')), dark: rgb(token('canvas', 'dark')) };
const ground = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const kept = (page: Page) => page.evaluate(() => localStorage.getItem('museo:theme'));
const choose = async (page: Page, name: 'Auto' | 'Light' | 'Dark') => {
  const button = page.getByRole('button', { name: 'Itsura' });
  if (await button.getAttribute('aria-expanded') === 'false') await button.click();
  await page.locator('.look__sheet label', { hasText: name }).click();
  await expect(page.locator('.look__sheet').getByRole('radio', { name })).toBeChecked();
};

test('the appearance changes at once, and is kept for the next page and the next visit', async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.evaluate(() => { (window as unknown as { same: boolean }).same = true; });
  await page.getByRole('button', { name: 'Itsura' }).click();
  await expect(page.getByRole('radio', { name: 'Auto' })).toBeChecked();
  await choose(page, 'Dark');
  await expect.poll(() => ground(page)).toBe(CANVAS.dark);
  expect(await page.evaluate(() => (window as unknown as { same?: boolean }).same), 'the page was not loaded again').toBe(true);
  // The browser's own bar, scrollbars, and form fields follow too.
  expect(await page.evaluate(() => [...document.querySelectorAll<HTMLMetaElement>('meta[name=theme-color]')].filter((m) => matchMedia(m.media).matches).map((m) => m.content))).toEqual([token('canvas', 'dark')]);
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');

  await page.goto('/orasan/');
  expect(await ground(page), 'the next page').toBe(CANVAS.dark);
  const later = await context.newPage();
  await later.emulateMedia({ colorScheme: 'light' });
  await later.goto('/metodo/');
  expect(await ground(later), 'the next visit').toBe(CANVAS.dark);
  // A page that is still open in another tab changes with it.
  await choose(later, 'Light');
  await expect.poll(() => ground(page), 'the other tab').toBe(CANVAS.light);
  await choose(later, 'Auto');
  await expect.poll(() => later.evaluate(() => document.documentElement.hasAttribute('data-theme'))).toBe(false);
  expect(await kept(later), 'nothing is kept when it follows the device').toBeNull();
});

test('Auto follows the device while the page is open, and a choice does not', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/metodo/');
  expect(await ground(page)).toBe(CANVAS.light);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => ground(page)).toBe(CANVAS.dark);
  await choose(page, 'Light');
  await expect.poll(() => ground(page)).toBe(CANVAS.light);
  await page.emulateMedia({ colorScheme: 'light' });
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(await ground(page)).toBe(CANVAS.light);
  await choose(page, 'Auto');
  await expect.poll(() => ground(page)).toBe(CANVAS.dark);
});

for (const [chosen, device] of [['dark', 'light'], ['light', 'dark']] as const) test(`a chosen ${chosen} appearance is there from the first frame, on a ${device} device`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: device });
  await page.addInitScript({ content: `localStorage.setItem('museo:theme', '${chosen}'); window.shown = []; (function look() { if (document.body) { var s = getComputedStyle(document.body); shown.push(s.backgroundColor + ' under ' + s.color + ', ' + getComputedStyle(document.documentElement).colorScheme); } requestAnimationFrame(look); })();` });
  // The scripts come late. The first frames may not wait for them, and may not show the other scheme meanwhile.
  await page.route(/\/_astro\/[^/]*\.js$/, async (r) => { await new Promise((go) => setTimeout(go, 500)); await r.continue(); });
  for (const path of ['/', '/bayan/', '/silid/pork-barrel/', '/en/metodo/privacy/']) {
    await page.goto(path);
    await expect(page.locator('#lite')).toBeVisible();
    const frames = await page.evaluate(() => (window as unknown as { shown: string[] }).shown);
    expect(frames.length, path).toBeGreaterThan(5);
    expect([...new Set(frames)], path).toEqual([`${CANVAS[chosen]} under ${rgb(token('ink', chosen))}, ${chosen}`]);
  }
});

for (const [language, there] of [['Filipino', (p: string) => !p.startsWith('/en/')], ['English', (p: string) => p.startsWith('/en/')]] as const) {
  test(`every part of every page has the same colours, whoever chose them, in ${language}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'the colours do not depend on the screen');
    test.setTimeout(90_000);
    // The button for the appearance shows what was chosen, so its picture is the one thing that may differ.
    const colours = () => page.evaluate(() => [...document.querySelectorAll('body, body *')].filter((e) => !e.closest('.look .icon')).map((e) => { const s = getComputedStyle(e); return [s.color, s.backgroundColor, s.backgroundImage, s.borderTopColor, s.outlineColor, s.boxShadow, s.fill, s.stroke, s.opacity, s.display].join(' '); }));
    const bad: string[] = [];
    for (const path of PAGES.filter(there)) {
      await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
      await page.goto(path);
      const device: Record<string, string[]> = { light: await colours() };
      await page.emulateMedia({ colorScheme: 'dark' });
      device['dark'] = await colours();
      if (device['dark'].join() === device['light']!.join()) bad.push(`${path} looks the same in light and dark`);
      for (const [chosen, other] of [['light', 'dark'], ['dark', 'light']] as const) {
        await page.emulateMedia({ colorScheme: other });
        await page.locator('html').evaluate((e, t) => { e.dataset['theme'] = t; }, chosen);
        const now = await colours();
        const at = now.findIndex((c, i) => c !== device[chosen]![i]);
        if (at >= 0) bad.push(`${path} ${chosen}: ${now[at]} instead of ${device[chosen]![at]}`);
      }
    }
    expect(bad).toEqual([]);
  });
}

test('the choice is made with the keyboard alone, and Escape leads back', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/metodo/');
  const [button, sheet] = [page.getByRole('button', { name: 'Itsura' }), page.getByRole('group', { name: 'Itsura' })];
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(sheet).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: 'Auto' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
  await expect.poll(() => ground(page)).toBe(CANVAS.dark);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(button).toBeFocused();
  // It also folds when the visitor walks on, or presses somewhere else.
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.locator('#lite')).toBeFocused();
  await expect(sheet).toBeHidden();
  await button.click();
  await expect(sheet).toBeVisible();
  await page.mouse.click(5, 400);
  await expect(sheet).toBeHidden();
});

test('the choice works when the browser refuses to keep anything', async ({ page }) => {
  await page.addInitScript({ content: `Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } });` });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/metodo/');
  await choose(page, 'Dark');
  await expect.poll(() => ground(page)).toBe(CANVAS.dark);
  await page.goto('/orasan/');
  expect(await ground(page)).toBe(CANVAS.light);
});

test('erasing what the phone keeps brings the appearance back to Auto', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/metodo/privacy/');
  await choose(page, 'Dark');
  await expect.poll(() => ground(page)).toBe(CANVAS.dark);
  await page.getByRole('button', { name: 'Burahin ang lahat sa phone na ito' }).click();
  await expect(page.locator('[data-clear] [role=status]')).toContainText('Nabura na');
  await expect.poll(() => ground(page)).toBe(CANVAS.light);
  expect(await kept(page)).toBeNull();
  await page.getByRole('button', { name: 'Itsura' }).click();
  await expect(page.getByRole('radio', { name: 'Auto' })).toBeChecked();
});

test('the sheet fits on the screen, with full-size choices, however small the screen or large the text', async ({ page }) => {
  // It grows a little as it opens, so it is measured at rest.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/metodo/');
  await page.getByRole('button', { name: 'Appearance' }).click();
  for (const [width, height, size] of [[280, 653, '100%'], [320, 256, '100%'], [360, 740, '200%'], [280, 653, '200%'], [740, 360, '100%'], [1440, 900, '200%'], [3840, 2160, '100%']] as const) {
    await page.setViewportSize({ width, height });
    await page.locator('html').evaluate((e, s) => { e.style.fontSize = s; }, size);
    const at = `${width}x${height}, text ${size}`;
    const box = (await page.locator('#look').boundingBox())!;
    expect(box.x, at).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, at).toBeLessThanOrEqual(width);
    expect(await sideways(page), at).toBeLessThanOrEqual(0);
    for (const r of await page.locator('#look label').evaluateAll((all) => all.map((e) => e.getBoundingClientRect().height))) expect(r, at).toBeGreaterThanOrEqual(43.9);
    expect(await page.locator('#look label > span').evaluateAll((all) => all.map((e) => { const word = document.createRange(); word.selectNodeContents(e.firstChild!); return `${e.firstChild!.textContent} on ${word.getClientRects().length}`; })), at).toEqual(['System on 1', 'Light on 1', 'Dark on 1']);
    // On a screen too short for it, the last choice can still be scrolled to.
    await page.locator('#look label').last().scrollIntoViewIfNeeded();
    await expect(page.locator('#look label').last(), at).toBeInViewport({ ratio: .9 });
  }
});

test('without a script there is no button for it, and the page still follows the device', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark' });
  const page = await context.newPage();
  await page.goto(`${baseURL!}/`);
  expect(await ground(page)).toBe(CANVAS.dark);
  await expect(page.locator('.look')).toBeHidden();
  await expect(page.locator('.top .logo--night')).toBeVisible();
  await context.close();
});

test('the logo is the official file, whole and in proportion, in the version made for the ground it stands on', async ({ page, request }) => {
  const FILES = { day: 'museo-logo_light-background.svg', night: 'museo-logo_dark-background.svg', leaf: 'museo-logo_icon.svg' };
  for (const colorScheme of ['light', 'dark'] as const) for (const [width, place, which] of [[280, '.top', 'leaf'], [360, '.top', ''], [1440, '.top', ''], [360, '.foot', ''], [1440, '.foot', '']] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ colorScheme });
    await page.goto('/metodo/');
    const logo = page.locator(`${place} .logo`).filter({ visible: true });
    const at = `${place} at ${width}px in ${colorScheme}`;
    await expect(logo, at).toHaveCount(1);
    await logo.scrollIntoViewIfNeeded();
    await expect.poll(() => logo.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0), at).toBe(true);
    const { src, alt, wide, natural } = await logo.evaluate((e: HTMLImageElement) => { const r = e.getBoundingClientRect(); return { src: e.currentSrc, alt: e.alt, wide: r.width / r.height, natural: e.naturalWidth / e.naturalHeight }; });
    const file = FILES[which || (colorScheme === 'light' ? 'day' : 'night')];
    expect((await (await request.get(src)).body()).equals(readFileSync(`branding/${file}`)), `${at} is ${file}, byte for byte`).toBe(true);
    expect(Math.abs(wide / natural - 1), `${at} is not stretched`).toBeLessThan(.02);
    expect(alt).toBe('Museo ng Limot');
    expect(await contrast(logo), at).toBeGreaterThan(3);
  }
});

test('the sample warning is white on strong red, in the same words, on every screen and in both schemes', async ({ page }) => {
  const WORDS = { '/': 'SAMPLE DATA. Kathang-isip ang lahat dito.', '/en/': 'SAMPLE DATA. Everything here is fictional.' };
  for (const [path, words] of Object.entries(WORDS)) for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto(path);
    for (const width of [280, 360, 768, 1440, 3840]) {
      await page.setViewportSize({ width, height: 800 });
      const label = page.locator('.sample p');
      const at = `${path} at ${width}px in ${colorScheme}`;
      await expect(label, at).toBeInViewport({ ratio: 1 });
      expect((await label.innerText()).replace(/\s+/g, ' ').trim(), at).toBe(words);
      await expect(label, at).toHaveCSS('background-color', rgb(token('warn')));
      await expect(label, at).toHaveCSS('color', 'rgb(255, 255, 255)');
      expect(await label.evaluate((e) => { const s = getComputedStyle(e); return Math.min(parseFloat(s.borderTopLeftRadius), parseFloat(s.paddingTop), parseFloat(s.paddingLeft)); }), at).toBeGreaterThanOrEqual(8);
      expect(await contrast(label.locator('span')), at).toBeGreaterThan(4.5);
    }
  }
});

test('paper stays light, whatever was chosen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/metodo/');
  await choose(page, 'Dark');
  await expect.poll(() => ground(page)).toBe(CANVAS.dark);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('h1')).toHaveCSS('color', rgb(token('ink')));
  await expect(page.locator('.look')).toBeHidden();
  await expect(page.locator('.logo--night').first()).toBeHidden();
});
