import { expect, ROOM, test } from './helpers.ts';

for (const path of ['/', ROOM, '/panahon/', '/orasan/', '/kaso/binhing-hindi-dumating/', '/paraan/', '/silid/', '/nasaan-na-sila/', '/paraan/ghost-project/', '/silid/magkano-dapat/', '/silid/hindi-naitayo/', '/silid/ikaw-ang-engineer/', '/metodo/privacy/', '/hanap/', '/silid/limot-wrapped/', '/silid/palusot-bingo/', '/silid/boses-ng-baha/', '/silid/bulwagan-ng-tapang/', '/klase/', '/tanong/']) {
  test(`${path} can be walked with Tab alone, in order, with a visible mark`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    await page.keyboard.press('Tab');
    await expect(page.locator('.skip')).toBeFocused();
    const total = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('a[href], button, input, textarea, audio, summary')].filter((e) => e.checkVisibility({ visibilityProperty: true }) && !(e as HTMLButtonElement).disabled && !e.matches('[type=radio]:not(:checked)')).length);
    const seen: { id: number; ring: boolean; shown: boolean; name: string }[] = [];
    for (let i = 0; i < total + 5; i++) {
      const now = await page.evaluate(() => {
        const e = document.activeElement as HTMLElement | null;
        if (!e || e === document.body) return null;
        const all = [...document.querySelectorAll('*')];
        const r = e.getBoundingClientRect();
        // A radio button or checkbox here is drawn by its label, so the label carries the mark.
        const s = getComputedStyle(e.matches('[type=radio], [type=checkbox]') ? e.closest('label')! : e);
        return { id: all.indexOf(e), ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2, shown: r.bottom > 0 && r.top < innerHeight && r.width > 0, name: `${e.tagName} ${e.textContent?.trim().slice(0, 24)}` };
      });
      if (!now) break;
      seen.push(now);
      await page.keyboard.press('Tab');
    }
    expect(seen.length, 'every control is reached').toBeGreaterThanOrEqual(total);
    expect(seen.filter((s) => !s.ring).map((s) => s.name), 'without a focus ring').toEqual([]);
    expect(seen.filter((s) => !s.shown).map((s) => s.name), 'focused off screen').toEqual([]);
    seen.forEach((s, i) => i && expect(s.id, `${s.name} comes after ${seen[i - 1]!.name}`).toBeGreaterThan(seen[i - 1]!.id));
  });
}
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
