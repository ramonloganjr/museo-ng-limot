import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test as base, expect, type Page } from '@playwright/test';

/** Every address in the build. Shared year pages are one template, so three of them stand for all. */
export const PAGES = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name.endsWith('.html'))
  .map((e) => `/${relative('dist', join(e.parentPath, e.name)).replaceAll('\\', '/').replace(/index\.html$/, '')}`)
  .filter((p) => !/\/panahon\/\d{4}\//.test(p) || ['/panahon/1950/', '/panahon/1998/', '/en/panahon/2026/'].includes(p))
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
export const tier = (page: Page) => page.evaluate(() => document.documentElement.dataset['tier'] ?? 'core');
