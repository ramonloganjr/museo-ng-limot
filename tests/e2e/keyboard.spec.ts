import type { Page } from '@playwright/test';
import { expect, ROOM, test } from './helpers.ts';

/** Where the keyboard is now, and whether a visitor can see it. */
const stop = (page: Page) => page.evaluate(() => {
  const e = document.activeElement as HTMLElement | null;
  if (!e || e === document.body) return null;
  const all = [...document.querySelectorAll('*')];
  const r = e.getBoundingClientRect();
  // A radio button or checkbox here is drawn by its label, so the label carries the mark.
  const s = getComputedStyle(e.matches('[type=radio], [type=checkbox]') ? e.closest('label')! : e);
  // The bars float over the page. They may not hide any edge of the control that has the focus, unless it is too tall to fit between them.
  const under = (y: number) => { const bar = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.x + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, y)))?.closest('.top, .tabs, .notice'); return Boolean(bar && !bar.contains(e)); };
  const middle = r.y + r.height / 2;
  return { covered: (r.height < innerHeight / 2 ? [r.top + 2, middle, r.bottom - 2] : [middle]).some(under), id: all.indexOf(e), ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2, shown: r.bottom > 0 && r.top < innerHeight && r.width > 0, name: `${e.tagName} ${e.textContent?.trim().slice(0, 24)}` };
});

for (const path of ['/', ROOM, '/panahon/', '/orasan/', '/kaso/binhing-hindi-dumating/', '/paraan/', '/silid/', '/nasaan-na-sila/', '/paraan/ghost-project/', '/silid/magkano-dapat/', '/silid/hindi-naitayo/', '/silid/ikaw-ang-engineer/', '/metodo/privacy/', '/hanap/', '/silid/limot-wrapped/', '/silid/palusot-bingo/', '/silid/boses-ng-baha/', '/silid/bulwagan-ng-tapang/', '/klase/', '/tanong/', '/bayan/', '/bayan/special-geographic-area/']) {
  test(`${path} can be walked with Tab alone, in order, with a visible mark`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.keyboard.press('Tab');
    await expect(page.locator('.skip')).toBeFocused();
    const total = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('a[href], button, input, textarea, audio, summary')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && !(e as HTMLButtonElement).disabled && !e.matches('[type=radio]:not(:checked)')).length);
    const seen: NonNullable<Awaited<ReturnType<typeof stop>>>[] = [];
    for (let i = 0; i < total + 5; i++) {
      const now = await stop(page);
      if (!now) break;
      seen.push(now);
      await page.keyboard.press('Tab');
    }
    expect(seen.length, 'every control is reached').toBeGreaterThanOrEqual(total);
    expect(seen.filter((s) => !s.ring).map((s) => s.name), 'without a focus ring').toEqual([]);
    expect(seen.filter((s) => !s.shown).map((s) => s.name), 'focused off screen').toEqual([]);
    expect(seen.filter((s) => s.covered).map((s) => s.name), 'hidden behind a bar').toEqual([]);
    seen.forEach((s, i) => i && expect(s.id, `${s.name} comes after ${seen[i - 1]!.name}`).toBeGreaterThan(seen[i - 1]!.id));
  });
}
// Walking down, the page brings each control up from below. Walking back, it comes from under the top bar.
for (const path of ['/metodo/privacy/', '/kaso/binhing-hindi-dumating/', '/silid/magkano-dapat/']) {
  test(`${path} can be walked backwards with text at 200%, and no bar hides the way`, async ({ page }, info) => {
    if (info.project.name === 'desktop') await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await page.locator('.foot a').last().focus();
    const hidden: string[] = [];
    let steps = 0;
    for (let now = await stop(page); now; now = await stop(page), steps++) {
      if (now.covered || !now.shown) hidden.push(now.name);
      await page.keyboard.press('Shift+Tab');
    }
    expect(steps).toBeGreaterThan(20);
    expect(hidden).toEqual([]);
  });
}
test('the top bar keeps to one line, with full-size buttons, at every width', async ({ page }, info) => {
  const [from, to, step] = info.project.name === 'phone' ? [280, 896, 8] : [904, 1800, 32];
  const bad: string[] = [];
  for (const path of ['/metodo/', '/en/metodo/']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    for (let width = from!; width <= to!; width += step!) {
      await page.setViewportSize({ width, height: 800 });
      const { tall, small } = await page.evaluate(() => ({
        tall: document.querySelector('.top')!.getBoundingClientRect().height / parseFloat(getComputedStyle(document.documentElement).fontSize) > 3.6,
        small: [...document.querySelectorAll('.top a, .top button')].filter((e) => { const r = e.getBoundingClientRect(); return e.checkVisibility({ visibilityProperty: true }) && (r.width < 43.9 || r.height < 43.9); }).map((e) => e.textContent?.trim()),
      }));
      if (tall) bad.push(`${path} ${width}px: two lines`);
      if (small.length) bad.push(`${path} ${width}px: small ${small.join(', ')}`);
    }
  }
  expect(bad).toEqual([]);
});
test('the skip link, drawers, and Lite switch work from the keyboard', async ({ page }) => {
  await page.goto(ROOM);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#laman$/);
  const drawer = page.locator('details.drawer').first();
  await drawer.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(drawer).toHaveAttribute('open', '');
  await page.locator('#lite').focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#lite')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('#lite')).toHaveAttribute('aria-pressed', 'true');
});
