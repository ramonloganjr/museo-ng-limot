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
    // Real records say that they are real, in the same place, and never carry both labels.
    if (/\/bayan\//.test(path)) {
      await expect(page.locator('.real')).toContainText(en ? 'REAL RECORDS.' : 'TOTOONG REKORD.');
      await expect(page.getByText('SAMPLE DATA')).toHaveCount(0);
    }
    // Headings may not skip a level.
    const levels = await page.locator('h1,h2,h3,h4').evaluateAll((hs) => hs.map((h) => Number(h.tagName[1])));
    levels.forEach((l, i) => i && expect(l - levels[i - 1]!, `heading ${i + 1} of ${path}`).toBeLessThanOrEqual(1));

    // A squeezed column can stack a word one letter per line, and a card can cut a word off, and the page never scrolls sideways.
    const lost = (large = false) => page.evaluate((large) => {
      const bad: string[] = [];
      const edges = new Map<Element, [left: number, right: number]>();
      /** How far to the left and right a word inside this element can be seen. */
      const seen = (e: Element | null): [number, number] => {
        if (!e) return [0, document.documentElement.clientWidth];
        const known = edges.get(e);
        if (known) return known;
        const { clipPath, overflowX, position } = getComputedStyle(e);
        let edge = /auto|scroll/.test(overflowX) ? [-Infinity, Infinity] as [number, number] : seen(position === 'fixed' ? null : e.parentElement);
        if (/clip|hidden/.test(overflowX)) { const r = e.getBoundingClientRect(); edge = [Math.max(edge[0], r.left), Math.min(edge[1], r.right)]; }
        // Words for a screen reader alone. They are hidden from the eye on purpose.
        if (clipPath === 'inset(50%)') edge = [-Infinity, Infinity];
        edges.set(e, edge);
        return edge;
      };
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const text = n.textContent!.trim();
        if (!text || !n.parentElement!.checkVisibility({ visibilityProperty: true }) || n.parentElement!.closest('.hidden, .skip, svg, script, style')) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        const [left, right] = seen(n.parentElement);
        if ([...range.getClientRects()].some((r) => r.left < left - 1.5 || r.right > right + 1.5)) bad.push(`"${text.slice(0, 30)}" is cut off`);
        // "4,66" on one line and "2" on the next is a different fact. With letters of the usual size, every word fits on a line.
        // At twice the size, words of up to six letters do, and so does every headline, every fold-out's label, every status, and every opinion.
        const whole = !large || n.parentElement!.closest('h1, h2, h3, h4, .clock__what, .leaf__month, summary, .stamp, .pick, .means dt, .years');
        for (const m of n.parentElement!.closest('code') ? [] : n.textContent!.matchAll(/₱?\d[\d,.]*\d|(?<![\p{L}\p{N}])\p{L}{2,}(?![\p{L}\p{N}])/gu)) {
          if (!whole && /^\p{L}{7}/u.test(m[0])) continue;
          range.setStart(n, m.index);
          range.setEnd(n, m.index + m[0].length);
          if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) bad.push(`"${m[0]}" is broken`);
        }
        if (text.length < 5) continue;
        range.selectNodeContents(n);
        const lines = new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
        if (lines > 1 && text.length / lines < 3) bad.push(`"${text.slice(0, 30)}" on ${lines} lines`);
      }
      // An arrow on a line of its own points at nothing. And a link that fits on one line has no reason to take two.
      for (const icon of document.querySelectorAll('.go .icon, .open .icon')) {
        if (!icon.checkVisibility({ visibilityProperty: true })) continue;
        const link = icon.closest<HTMLElement>('.go, .open')!;
        const name = `"${link.textContent!.trim().slice(0, 40)}"`;
        const lines = () => {
          const all: DOMRect[] = [];
          const words = document.createTreeWalker(link, NodeFilter.SHOW_TEXT);
          for (let n = words.nextNode(); n; n = words.nextNode()) {
            if (!n.textContent!.trim() || n.parentElement!.closest('.hidden')) continue;
            const range = document.createRange();
            range.selectNodeContents(n);
            all.push(...range.getClientRects());
          }
          return all;
        };
        const now = lines();
        if (icon.getBoundingClientRect().top > now.at(-1)!.bottom - 4) bad.push(`the arrow of ${name} stands alone`);
        if (now.at(-1)!.top < now[0]!.bottom - 4) continue;
        const room = link.parentElement!;
        link.style.whiteSpace = 'nowrap';
        const needed = lines().at(-1)!.right + parseFloat(getComputedStyle(link).paddingRight);
        link.style.whiteSpace = '';
        if (needed < room.getBoundingClientRect().right - parseFloat(getComputedStyle(room).paddingRight) - 1) bad.push(`${name} takes two lines and needs one`);
      }
      return bad;
    }, large);
    /**
     * Words that stay whole only because this computer sets them a little shorter than another one does. GitHub's Linux sets a letter up to
     * half a pixel wider than Windows, so small words grow the most. Elsewhere, space between the letters stands in for that: what passes
     * here passes there. Everywhere, a word needs 2% more than that. An average letter is a little over half as wide as the text is tall.
     */
    const tight = async (large = false) => {
      const space = (extra: number | null) => page.evaluate((extra) => {
        const all = [...document.querySelectorAll<HTMLElement>('body *')].filter((e) => [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim()));
        for (const e of all) e.style.letterSpacing = '';
        if (extra === null) return;
        const now = all.map((e) => parseFloat(getComputedStyle(e).letterSpacing) || 0);
        all.forEach((e, i) => { e.style.letterSpacing = `calc(${now[i]! + extra}px + .011em)`; });
      }, extra);
      await space(process.platform === 'linux' ? 0 : .5);
      const broken = (await lost(large)).filter((what) => what.endsWith('is broken'));
      await space(null);
      return broken;
    };
    // 280 and 344 are the outer screens of folding phones. 320 is a 1280px window at 400% zoom.
    const widths = info.project.name === 'phone' ? [280, 320, 344, 360, 412, 600] : [768, 820, 1024, 1180, 1440, 2560, 3840];
    for (const width of widths) {
      await page.setViewportSize({ width, height: width === 320 ? 256 : 800 });
      expect(await sideways(page), `sideways scroll at ${width}px`).toBeLessThanOrEqual(0);
      expect(await lost(), `lost words at ${width}px`).toEqual([]);
      expect(await tight(), `words without room to spare at ${width}px`).toEqual([]);
    }
    await page.setViewportSize(info.project.use.viewport!);
    // Everything that folds out is open from here on, because what is inside it has to work too.
    await page.locator('details').evaluateAll((all) => all.forEach((d) => { (d as HTMLDetailsElement).open = true; }));
    const narrow = info.project.name === 'phone' ? 280 : 768;
    await page.setViewportSize({ width: narrow, height: 800 });
    expect(await lost(), `lost words at ${narrow}px with everything open`).toEqual([]);
    expect(await tight(), `words without room to spare at ${narrow}px with everything open`).toEqual([]);
    // Text at twice the size. Then the same before Inter lands, when a font the phone already has stands in for it.
    const style = (css: Record<string, string>) => page.locator('html').evaluate((e, css) => Object.entries(css).forEach(([k, v]) => e.style.setProperty(k, v)), css);
    await style({ 'font-size': '200%' });
    for (const state of ['in Inter', 'before Inter lands']) {
      if (state !== 'in Inter') await style({ '--font': "'Museo Arial', 'Museo Roboto', sans-serif", '--font-display': "'Museo Arial Display', 'Museo Roboto Display', sans-serif" });
      // A tablet too. It has room for two columns of normal letters, and not for two of these.
      for (const width of info.project.name === 'phone' ? [360] : [768, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await sideways(page), `sideways scroll at ${width}px with 200% text ${state}`).toBeLessThanOrEqual(0);
        expect(await lost(true), `lost words at ${width}px with 200% text ${state}`).toEqual([]);
        if (state === 'in Inter') expect(await tight(true), `words without room to spare at ${width}px with 200% text`).toEqual([]);
      }
    }
    await page.setViewportSize(info.project.use.viewport!);
    await style({ 'font-size': '', '--font': '', '--font-display': '' });
    // The same from the browser's own setting, which moves every breakpoint too.
    const browser = await page.context().newCDPSession(page);
    await browser.send('Page.setFontSizes', { fontSizes: { standard: 32 } });
    expect(await sideways(page), 'sideways scroll when the browser is set to large text').toBeLessThanOrEqual(0);
    expect(await lost(true), 'lost words when the browser is set to large text').toEqual([]);
    await browser.send('Page.setFontSizes', { fontSizes: { standard: 16 } });

    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      const { violations } = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${v.impact}: ${v.id} on ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`), colorScheme).toEqual([]);
    }
  });
}

for (const [language, there] of [['Filipino', (p: string) => !p.startsWith('/en/')], ['English', (p: string) => p.startsWith('/en/')]] as const) {
  test(`every control is at least 44 pixels tall on a phone, in ${language}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone');
    const small: string[] = [];
    for (const path of PAGES.filter(there)) {
      await page.goto(path);
      small.push(...(await page.locator('a, button, input, textarea, summary').evaluateAll((els, path) => els
        // A link inside a sentence may be as tall as its line. A link that is the whole paragraph is a button in all but name.
        .filter((e) => {
          const sentence = e.closest('p, .memo li');
          return e.checkVisibility() && !e.matches('.skip') && (!e.closest('p, dd, .source, .memo li') || sentence?.textContent!.trim() === e.textContent!.trim());
        })
        .map((e) => ({ e, r: e.getBoundingClientRect() }))
        .filter(({ r }) => r.height > 0 && r.height < 43.5)
        .map(({ e, r }) => `${path} ${e.tagName} "${e.textContent?.trim().slice(0, 30)}" ${Math.round(r.height)}px`), path)));
    }
    expect(small).toEqual([]);
  });
}

test('the page you are on has a line in the bar, not only a colour', async ({ page }) => {
  for (const [path, place] of [['/paraan/', '.tab'], ['/silid/magkano-dapat/', '.tab'], ['/en/kaso/binhing-hindi-dumating/', '.tab'], ['/hanap/', '.tool']] as const) {
    await page.goto(path);
    const marks = await page.locator(place).evaluateAll((all) => all.map((e) => { const line = getComputedStyle(e, '::after'); return { here: e.hasAttribute('aria-current'), line: line.content !== 'none' && parseFloat(line.borderTopWidth) >= 2 }; }));
    expect(marks.filter((m) => m.here), path).toHaveLength(1);
    expect(marks.filter((m) => m.here !== m.line), path).toEqual([]);
  }
});

test('paper gets the plain layout, however wide the sheet is', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one printer is enough');
  await page.setViewportSize({ width: 1300, height: 900 });
  // On a wide screen each of these stands beside something else.
  for (const [path, part] of [['/nasaan-na-sila/', '.reg__list'], ['/metodo/privacy/', '.memo > p:not(.memo__by)'], ['/kaso/binhing-hindi-dumating/', '.money__group dl']] as const) {
    await page.emulateMedia({ media: 'screen' });
    await page.goto(path);
    const from = () => page.locator(part).first().evaluate((e) => e.getBoundingClientRect().left - e.closest('main')!.getBoundingClientRect().left);
    expect(await from(), `${path} on a screen`).toBeGreaterThan(300);
    await page.emulateMedia({ media: 'print' });
    expect(await from(), `${path} on paper`).toBeLessThan(40);
  }
});

test('on paper every word can be read, nothing is wider than the sheet, and no button is printed', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one printer is enough');
  // An A4 sheet between its margins, printed by someone whose screen is dark.
  await page.setViewportSize({ width: 703, height: 1000 });
  await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
  const bad: string[] = [];
  for (const path of PAGES.filter((p) => !p.startsWith('/en/'))) {
    await page.goto(path);
    bad.push(...(await page.evaluate(() => {
      const found: string[] = [];
      const light = (css: string) => (css.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number).reduce((sum, v, i) => { const x = v / 255; return sum + [.2126, .7152, .0722][i]! * (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); }, .05);
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const box = n.parentElement!;
        if (!n.textContent!.trim() || box.closest('svg, script, style, template, .hidden') || !box.checkVisibility()) continue;
        // Printers leave out grey areas, so the ground is always white.
        if (1.05 / light(getComputedStyle(box).color) < 4.5) found.push(`"${n.textContent!.trim().slice(0, 30)}" is too pale`);
      }
      for (const e of document.querySelectorAll('button, .btn')) if (e.checkVisibility() && !e.closest('.five')) found.push(`the button "${e.textContent!.trim()}"`);
      if (document.getAnimations().some((a) => a.playState === 'running')) found.push('something still moves');
      return [...new Set(found)];
    })).map((what) => `${path} ${what}`));
    if (await sideways(page) > 0) bad.push(`${path} is wider than the sheet`);
  }
  expect(bad).toEqual([]);
  // Only the drawers that the reader opened are printed. With none open, their heading is not printed either.
  await page.goto('/tanong/');
  await expect(page.locator('#lahat')).toBeHidden();
  await page.locator('#lahat .drawers > .drawer').first().evaluate((d) => { (d as HTMLDetailsElement).open = true; });
  await expect(page.locator('#lahat')).toBeVisible();
});
