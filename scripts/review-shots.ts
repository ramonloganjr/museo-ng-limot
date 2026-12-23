/** npm run review:shots -- <out folder>. The first screen of every page at the five review widths, as one sheet per page. Some are taken in the dark too. */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { serve } from './serve.ts';

const out = process.argv[2] ?? 'docs/review';
const PAGES: Record<string, string> = { lobby: '/', room: '/silid/pork-barrel/', panahon: '/panahon/', 'panahon-1998': '/panahon/1998/', orasan: '/orasan/', kaso: '/kaso/binhing-hindi-dumating/', paraan: '/paraan/', 'paraan-ghost': '/paraan/ghost-project/', silid: '/silid/', nasaan: '/nasaan-na-sila/', magkano: '/silid/magkano-dapat/', 'hindi-naitayo': '/silid/hindi-naitayo/', engineer: '/silid/ikaw-ang-engineer/', 'engineer-wakas': '/silid/ikaw-ang-engineer/#bumigay', wrapped: '/silid/limot-wrapped/', bingo: '/silid/palusot-bingo/', boses: '/silid/boses-ng-baha/', tapang: '/silid/bulwagan-ng-tapang/', bayan: '/bayan/', 'bayan-cebu': '/bayan/cebu/', klase: '/klase/', aralin: '/klase/ang-sobre/', pagsusulit: '/klase/ang-sobre/pagsusulit/', tanong: '/tanong/', metodo: '/metodo/', memo: '/metodo/pagpili/', hanap: '/hanap/', offline: '/offline/', '404': '/wala-rito/' };
const DARK = ['lobby', 'room', 'kaso', 'bayan', 'bayan-cebu', 'paraan-ghost', 'boses', 'tanong'];
const SIZES = [[280, 653], [360, 740], [768, 1024], [1440, 900], [2560, 1440]] as const;
const TALL = 620;
mkdirSync(out, { recursive: true });
const { url, close } = await serve('dist');
const browser = await chromium.launch();
const sheets = [...Object.entries(PAGES).map(([name, path]) => ({ name, path, colorScheme: 'light' as const })), ...DARK.map((name) => ({ name: `${name}-dark`, path: PAGES[name]!, colorScheme: 'dark' as const }))];
await Promise.all(sheets.map(async ({ name, path, colorScheme }) => {
  const context = await browser.newContext({ colorScheme, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const page = await context.newPage();
  const tiles: { input: Buffer; left: number; top: number }[] = [];
  let x = 0;
  for (const [width, height] of SIZES) {
    await page.setViewportSize({ width, height });
    await page.goto(url + path);
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    // The dark logo is only asked for once it is shown, so the page is ready before its logo is.
    await page.waitForFunction(() => [...document.images].filter((i) => i.checkVisibility() && i.getBoundingClientRect().top < innerHeight).every((i) => i.complete && i.naturalWidth > 0));
    const input = await sharp(await page.screenshot()).resize({ height: TALL }).png().toBuffer();
    tiles.push({ input, left: x, top: 0 });
    x += Math.round((width * TALL) / height) + 14;
  }
  await sharp({ create: { width: x - 14, height: TALL, channels: 3, background: '#8a8a8a' } }).composite(tiles).png({ palette: true, colours: 64, effort: 10 }).toFile(join(out, `${name}.png`));
  await context.close();
}));
await browser.close();
await close();
