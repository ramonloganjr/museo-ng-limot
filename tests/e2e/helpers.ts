import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test as base, expect, type Locator, type Page } from '@playwright/test';
import sharp from 'sharp';

/** Provinces with many places, long names, empty years, or no province row stand for the other 80. The years are one template too. */
const STAND_INS = ['/panahon/1950/', '/panahon/1998/', '/en/panahon/2026/', '/bayan/lanao-del-sur/', '/en/bayan/maguindanao-del-sur/', '/bayan/special-geographic-area/', '/en/bayan/metro-manila/'];
/** Every address in the build, with a few pages for each template that is printed many times. */
export const PAGES = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name.endsWith('.html'))
  .map((e) => `/${relative('dist', join(e.parentPath, e.name)).replaceAll('\\', '/').replace(/index\.html$/, '')}`)
  .filter((p) => !/\/(panahon\/\d{4}|bayan\/[^/]+)\//.test(p) || STAND_INS.includes(p))
  .sort();
export const ROOM = '/silid/pork-barrel/';

/** Fails any test in which a page logs an error, throws, or breaks its own security policy. */
export const test = base.extend<{ strict: void }>({
  strict: [async ({ page }, use) => {
    const bad: string[] = [];
    page.on('pageerror', (e) => bad.push(`threw: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/net::ERR_(FAILED|INTERNET_DISCONNECTED)|Failed to load resource/.test(m.text())) bad.push(m.text()); });
    await use();
    expect(bad, 'errors in the page').toEqual([]);
  }, { auto: true }],
});
export { expect };

export const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** A colour from tokens.css, in the words a browser uses for it. */
export const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;

const luminance = (c: number) => [c >> 16, (c >> 8) & 255, c & 255].reduce((sum, v, i) => { const x = v / 255; return sum + [.2126, .7152, .0722][i]! * (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); }, .05);
/** The contrast of some words, measured on the picture itself, so whatever lies under them counts. The commonest colour is the ground, and the ink is the one furthest from it. */
export async function contrast(words: Locator) {
  const { data, info } = await sharp(await words.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const seen = new Map<number, number>();
  for (let i = 0; i < data.length; i += info.channels) { const c = data.readUIntBE(i, 3); seen.set(c, (seen.get(c) ?? 0) + 1); }
  const ground = luminance([...seen].sort((a, b) => b[1] - a[1])[0]![0]);
  return Math.max(...[...seen].filter(([, n]) => n > 4).map(([c]) => luminance(c)).map((l) => Math.max(l, ground) / Math.min(l, ground)));
}
export const tier = (page: Page) => page.evaluate(() => document.documentElement.dataset['tier'] ?? 'core');
