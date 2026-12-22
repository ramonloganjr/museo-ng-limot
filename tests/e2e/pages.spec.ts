import AxeBuilder from '@axe-core/playwright';
import { expect, PAGES, sideways, test } from './helpers.ts';

const LABELLED = /\/(kaso|panahon|orasan|paraan|silid)\/|^\/(en\/)?$/;

for (const path of PAGES) {
  test(`${path} is accessible, labelled, and never scrolls sideways`, async ({ page }, info) => {
    await page.goto(path);
    const en = path.startsWith('/en/');
    await expect(page.locator('html')).toHaveAttribute('lang', en ? 'en' : 'fil');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main')).toHaveCount(1);
    if (LABELLED.test(path)) await expect(page.getByText('SAMPLE DATA.').first()).toBeVisible();
    // Headings may not skip a level.
    const levels = await page.locator('h1,h2,h3,h4').evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])));
    levels.forEach((l, i) => i && expect(l - levels[i - 1]!, `heading ${i + 1} of ${path}`).toBeLessThanOrEqual(1));

    // 280 is a folded phone. 320 is a 1280px window at 400% zoom.
    const widths = info.project.name === 'phone' ? [280, 320, 360, 600] : [768, 1024, 1440, 2560, 3840];
    for (const width of widths) {
      await page.setViewportSize({ width, height: width === 320 ? 256 : 800 });
      expect(await sideways(page), `sideways scroll at ${width}px`).toBeLessThanOrEqual(0);
    }
    await page.setViewportSize(info.project.use.viewport!);
    // Text at twice the size, on the narrowest phone we test for it.
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(await sideways(page), 'sideways scroll with 200% text').toBeLessThanOrEqual(0);
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });

    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      const { violations } = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${v.impact}: ${v.id} on ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`), colorScheme).toEqual([]);
    }
  });
}

test('every control is at least 44 pixels tall on a phone', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone');
  const small: string[] = [];
  for (const path of PAGES.filter((p) => !p.startsWith('/en/'))) {
    await page.goto(path);
    small.push(...(await page.locator('a, button, input, summary').evaluateAll((els, path) => els
      .filter((e) => e.checkVisibility() && !e.matches('.skip') && !e.closest('p, dd, .sums, .source, .typed'))
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.height > 0 && r.height < 43.5)
      .map(({ e, r }) => `${path} ${e.tagName} "${e.textContent?.trim().slice(0, 30)}" ${Math.round(r.height)}px`), path)));
  }
  expect(small).toEqual([]);
});
