import AxeBuilder from '@axe-core/playwright';
import { expect, PAGES, sideways, test } from './helpers.ts';

const LABELLED = /\/(kaso|panahon|orasan|paraan|silid|nasaan-na-sila|tanong|klase)\/|^\/(en\/)?$/;
/** These hold no records: general excuses, and quizzes that send the class to the room. */
const NO_RECORDS = /\/(palusot-bingo|pagsusulit|susi)\/$/;

for (const path of PAGES) {
  test(`${path} is accessible, labelled, and never scrolls sideways`, async ({ page }, info) => {
    await page.goto(path);
    const en = path.startsWith('/en/');
    await expect(page.locator('html')).toHaveAttribute('lang', en ? 'en' : 'fil');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main')).toHaveCount(1);
    if (LABELLED.test(path) && !NO_RECORDS.test(path)) await expect(page.getByText('SAMPLE DATA.').first()).toBeVisible();
    // Headings may not skip a level.
    const levels = await page.locator('h1,h2,h3,h4').evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])));
    levels.forEach((l, i) => i && expect(l - levels[i - 1]!, `heading ${i + 1} of ${path}`).toBeLessThanOrEqual(1));

    // A squeezed column can stack a word one letter per line without ever overflowing.
    const stacked = () => page.evaluate(() => {
      const bad: string[] = [];
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const text = n.textContent!.trim();
        if (text.length < 5 || !n.parentElement!.checkVisibility() || n.parentElement!.closest('.hidden, svg, script, style')) continue;
        const range = document.createRange();
        // "4,66" on one line and "2" on the next is a different fact.
        for (const m of n.textContent!.matchAll(/₱?\d[\d,.]*\d/g)) {
          range.setStart(n, m.index);
          range.setEnd(n, m.index + m[0].length);
          if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) bad.push(`the number ${m[0]} is broken`);
        }
        range.selectNodeContents(n);
        const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
        if (lines > 1 && text.length / lines < 3) bad.push(`"${text.slice(0, 30)}" on ${lines} lines`);
      }
      return bad;
    });
    // 280 is a folded phone. 320 is a 1280px window at 400% zoom.
    const widths = info.project.name === 'phone' ? [280, 320, 360, 600] : [768, 1024, 1440, 2560, 3840];
    for (const width of widths) {
      await page.setViewportSize({ width, height: width === 320 ? 256 : 800 });
      expect(await sideways(page), `sideways scroll at ${width}px`).toBeLessThanOrEqual(0);
      expect(await stacked(), `squeezed words at ${width}px`).toEqual([]);
    }
    await page.setViewportSize(info.project.use.viewport!);
    // Text at twice the size, on the narrowest phone we test for it.
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    expect(await sideways(page), 'sideways scroll with 200% text').toBeLessThanOrEqual(0);
    expect(await stacked(), 'squeezed words with 200% text').toEqual([]);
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
    small.push(...(await page.locator('a, button, input, textarea, summary').evaluateAll((els, path) => els
      // A link inside a sentence may be as tall as its line. A link that is the whole paragraph is a button in all but name.
      .filter((e) => e.checkVisibility() && !e.matches('.skip') && (!e.closest('p, dd, .sums, .source, .typed') || (e.closest('p') && e.closest('p')!.textContent!.trim() === e.textContent!.trim())))
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.height > 0 && r.height < 43.5)
      .map(({ e, r }) => `${path} ${e.tagName} "${e.textContent?.trim().slice(0, 30)}" ${Math.round(r.height)}px`), path)));
  }
  expect(small).toEqual([]);
});
