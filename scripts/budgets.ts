/**
 * npm run budgets. Measures the built preview in a real browser and fails when a budget is broken.
 * Bytes are counted by the server, compressed with gzip. A host that uses Brotli will send fewer.
 */
import { writeFileSync } from 'node:fs';
import type { ServerResponse } from 'node:http';
import { availableParallelism } from 'node:os';
import { chromium, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { serve } from './serve.ts';

const KB = 1024;
const PHONE = { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const PAGES = ['/', '/silid/pork-barrel/', '/panahon/', '/orasan/', '/kaso/binhing-hindi-dumating/', '/paraan/', '/metodo/', '/hanap/', '/silid/', '/nasaan-na-sila/', '/paraan/ghost-project/', '/silid/magkano-dapat/', '/silid/hindi-naitayo/', '/silid/ikaw-ang-engineer/', '/silid/limot-wrapped/', '/silid/palusot-bingo/', '/silid/boses-ng-baha/', '/silid/bulwagan-ng-tapang/', '/klase/', '/tanong/', '/bayan/', '/bayan/cebu/'];
/** Rooms with a script of their own, the tier each one ends on, and the box that loads something more when it is touched. */
const ROOMS = { 'Pork Barrel': ['/silid/pork-barrel/', 'enhanced'], 'Magkano Dapat': ['/silid/magkano-dapat/', 'full'], 'Ikaw ang Engineer': ['/silid/ikaw-ang-engineer/', 'full'], 'Hindi Naitayo': ['/silid/hindi-naitayo/', undefined], 'Limot Wrapped': ['/silid/limot-wrapped/', undefined], 'Palusot Bingo': ['/silid/palusot-bingo/', undefined], 'Boses ng Baha, without audio': ['/silid/boses-ng-baha/', undefined], 'Bulwagan ng Tapang': ['/silid/bulwagan-ng-tapang/', undefined], 'Klase': ['/klase/', undefined], 'Tanong sa Museo': ['/tanong/', undefined], 'Town audits, with the list of towns': ['/bayan/', undefined, '[data-places] input'] } as const;
const NETWORKS = [
  { name: '1.6 Mbps, 150 ms', down: 1.6e6, latency: 150, lcp: 2500 },
  { name: '400 Kbps, 400 ms', down: 4e5, latency: 400, lcp: 4000 },
];
const RUNS = 3;
/** Pages measured side by side. On a small computer they would slow each other down and spoil the timings. */
const SIDE_BY_SIDE = Math.max(1, Math.min(8, Math.floor(availableParallelism() / 2)));
type Row = { what: string; got: number; limit: number; unit: 'KB' | 'ms' | '' };
const rows: Row[] = [];
const notes: string[] = [];
const isMotion = (p: string) => /\/_astro\/(gsap|room|receipts|flood|ink-shader|ink-worker)[.-]/.test(p);
async function each<T, R>(items: readonly T[], work: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: SIDE_BY_SIDE }, async () => {
    for (let i = next++; i < items.length; i = next++) out[i] = await work(items[i]!);
  }));
  return out;
}
const median = (n: number[]) => [...n].sort((a, b) => a - b)[Math.floor(n.length / 2)]!;

/**
 * The site keeps its heaviest effect from weak devices, and GitHub's computers have two cores. This weighs what a strong phone gets.
 * It is text on purpose: tsx adds a helper to functions, and the browser does not know that helper.
 */
const STRONG_PHONE = `
  Object.defineProperty(Navigator.prototype, 'hardwareConcurrency', { get: () => 8 });
  new MutationObserver((_, o) => {
    if (!document.documentElement) return;
    document.documentElement.setAttribute('data-force-shader', '');
    o.disconnect();
  }).observe(document, { childList: true });
`;
async function weigh(browser: Browser, path: string, scroll = false, workers = false, best?: string, touch?: string) {
  const site = await serve('dist');
  const sent: { path: string; bytes: number }[] = [];
  site.server.on('request', (req, res: ServerResponse) => res.on('finish', () => {
    const head = Object.entries(res.getHeaders()).reduce((n, [k, v]) => n + k.length + String(v).length + 4, 20);
    sent.push({ path: req.url!, bytes: head + Number(res.getHeader('content-length') ?? 0) });
  }));
  const context = await browser.newContext({ ...PHONE, serviceWorkers: workers ? 'allow' : 'block' });
  const page = await context.newPage();
  if (scroll) await page.addInitScript({ content: STRONG_PHONE });
  await page.goto(site.url + path, { waitUntil: 'networkidle' });
  if (scroll && (await page.evaluate(() => navigator.hardwareConcurrency)) !== 8) throw new Error('The page was not shown a strong phone.');
  if (workers) await page.waitForTimeout(2500);
  if (touch) { await page.locator(touch).tap(); await page.waitForLoadState('networkidle'); }
  if (scroll) {
    // Bytes are weighed here, not pictures. A computer without a graphics chip may download the effect and then rightly not use it.
    const arrived = async () => (best === 'enhanced' ? sent.some((s) => /\/ink-worker[.-]/.test(s.path)) : (await page.evaluate(() => document.documentElement.dataset['tier'])) === best);
    for (const end = Date.now() + 20_000; best && !(await arrived()); await page.waitForTimeout(100)) {
      if (Date.now() < end) continue;
      throw new Error(`${path} never reached "${best}". ${JSON.stringify(await page.evaluate(() => ({ tier: document.documentElement.dataset['tier'] ?? 'core', cores: navigator.hardwareConcurrency, memory: (navigator as { deviceMemory?: number }).deviceMemory, still: matchMedia('(prefers-reduced-motion: reduce)').matches })))} Sent: ${sent.map((s) => s.path).filter((p) => p.endsWith('.js')).join(' ')}`);
    }
    await scrollAll(page);
  }
  await context.close();
  await site.close();
  const sum = (keep: (p: string) => boolean) => sent.filter((s) => keep(s.path)).reduce((n, s) => n + s.bytes, 0) / KB;
  return { all: sum(() => true), js: sum((p) => p.endsWith('.js') && !isMotion(p)), fonts: sum((p) => p.endsWith('.woff2')), room: sum((p) => /\/(gsap|room|receipts|flood)[.-]/.test(p)), shader: sum((p) => /\/ink-(shader|worker)[.-]/.test(p)), requests: sent.length };
}
type Weight = Awaited<ReturnType<typeof weigh>>;
async function scrollAll(page: Page) {
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 260) { await page.mouse.wheel(0, 260); await page.waitForTimeout(16); }
}
async function slow(context: BrowserContext, page: Page, n: (typeof NETWORKS)[number]) {
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: n.latency, downloadThroughput: n.down / 8, uploadThroughput: n.down / 16 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
}
const watch = () => {
  const w = window as unknown as { lcp: number; cls: number; inp: number; moved: string[] };
  w.lcp = 0; w.cls = 0; w.inp = 0; w.moved = [];
  new PerformanceObserver((l) => { for (const e of l.getEntries()) w.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  // Chromium excuses movement within half a second of a resize, and setting the phone's size is a resize. Nobody touches the page during these visits, so nothing is excused.
  new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { value: number; sources: { node: Node | null; previousRect: DOMRect; currentRect: DOMRect }[] })[]) {
    w.cls += e.value;
    w.moved.push(`${e.value.toFixed(3)} at ${Math.round(e.startTime)} ms: ${e.sources.map((s) => `${s.node?.nodeName.toLowerCase() ?? 'gone'} "${(s.node?.textContent ?? '').trim().slice(0, 24)}" from ${Math.round(s.previousRect.x)},${Math.round(s.previousRect.y)} to ${Math.round(s.currentRect.x)},${Math.round(s.currentRect.y)}`).join('; ')}`);
  } }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries() as (PerformanceEntry & { interactionId: number })[]) if (e.interactionId) w.inp = Math.max(w.inp, e.duration); }).observe({ type: 'event', buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
};
const read = (page: Page) => page.evaluate(() => { const w = window as unknown as { lcp: number; cls: number; inp: number; moved: string[] }; return { lcp: w.lcp, cls: w.cls, inp: w.inp, moved: w.moved }; });

async function visit(browser: Browser, url: string, path: string, n: (typeof NETWORKS)[number]) {
  const context = await browser.newContext({ ...PHONE, serviceWorkers: 'block' });
  const page = await context.newPage();
  await slow(context, page, n);
  await page.addInitScript(watch);
  await page.goto(url + path, { waitUntil: 'load', timeout: 60_000 });
  await page.waitForTimeout(1200);
  const first = await read(page);
  await scrollAll(page);
  await page.waitForTimeout(400);
  const { cls, moved } = await read(page);
  await context.close();
  return { lcp: first.lcp, cls, moved };
}
/** Each tap waits for the one before it, as a person would. "Type" presses keys, one by one. Lite is last: it stays on, and it would quiet the pages after it. */
const TAPS: [string, string[]][] = [
  ['/silid/magkano-dapat/', ['.receipt input', '.receipt summary']], ['/silid/ikaw-ang-engineer/', ['#sobre .choice']], ['/nasaan-na-sila/', ['.thumb >> nth=4']],
  ['/silid/hindi-naitayo/', ['.wing__pick label >> nth=1']], ['/silid/palusot-bingo/', ['.spot label', '[data-new]']], ['/tanong/', ['[data-ask] >> nth=1', '[data-ask] >> nth=7']],
  ['/bayan/', ['[data-places] input', 'type san']], ['/bayan/cebu/', ['.town-row summary', '.look button', '#look label >> nth=2']],
  ['/panahon/', ['.life__form button']], ['/silid/pork-barrel/', ['details.drawer summary', '#lite']],
];
async function interact(browser: Browser, url: string) {
  const context = await browser.newContext({ ...PHONE, serviceWorkers: 'block' });
  const page = await context.newPage();
  await slow(context, page, NETWORKS[0]!);
  await page.addInitScript(watch);
  let worst = { ms: 0, path: '' };
  for (const [path, taps] of TAPS) {
    await page.goto(url + path, { waitUntil: 'networkidle' });
    if (path === '/panahon/') await page.locator('.years').fill('1998');
    for (const t of taps) { await (t.startsWith('type ') ? page.keyboard.type(t.slice(5), { delay: 250 }) : page.locator(t).first().tap()); await page.waitForTimeout(700); }
    const { inp } = await read(page);
    if (inp > worst.ms) worst = { ms: inp, path };
  }
  await context.close();
  return worst;
}

const browser = await chromium.launch();
const weights = await each(PAGES, async (p) => ({ p, ...(await weigh(browser, p)) }));
const rooms = await each(Object.entries(ROOMS), async ([name, [path, best, touch]]) => ({ name, ...(await weigh(browser, path, true, false, best, touch)) }));
const [visitWithWorker, roomWithWorker] = (await each(['/', '/silid/pork-barrel/'], (p) => weigh(browser, p, false, true))) as [Weight, Weight];
const lobby = weights[0]!;
const room = rooms[0]!;
const roomFirst = weights[1]!;
// A size that is too good to be true means the scale is broken, not that the page is light.
if (rooms.filter((r) => r.room > 20).length !== 3 || lobby.all < 20 || lobby.js < 1 || lobby.fonts < 10 || room.room < 20 || room.shader < 5) throw new Error(`The byte count is not believable: ${JSON.stringify({ lobby, room })}`);
rows.push(
  { what: 'Lobby, whole first load', got: lobby.all, limit: 100, unit: 'KB' },
  { what: 'JavaScript on first load, heaviest page', got: Math.max(...weights.map((w) => w.js)), limit: 35, unit: 'KB' },
  { what: 'Fonts on first load, heaviest page', got: Math.max(...weights.map((w) => w.fonts)), limit: 45, unit: 'KB' },
  ...rooms.map((r): Row => ({ what: `${r.name}, read to the end, every tier`, got: r.all, limit: 350, unit: 'KB' })),
  ...rooms.filter((r) => r.room).map((r): Row => ({ what: `${r.name}, GSAP bundle, loaded after the text`, got: r.room, limit: 60, unit: 'KB' })),
  { what: 'Enhanced tier extra (shader)', got: room.shader, limit: 75, unit: 'KB' },
);
notes.push(`Heaviest page outside the rooms: ${weights.filter((w) => !Object.values(ROOMS).some(([path]) => path === w.p)).sort((a, b) => b.all - a.all).map((w) => `${w.p} ${w.all.toFixed(1)} KB`)[0]}.`);
notes.push(`Pork Barrel Room before any motion code: ${(roomFirst.all - roomFirst.room - roomFirst.shader).toFixed(1)} KB.`);
notes.push(`The offline worker adds its own downloads in the background, after the page has loaded: a first visit to the lobby then totals ${visitWithWorker.all.toFixed(1)} KB, and to the Pork Barrel Room ${roomWithWorker.all.toFixed(1)} KB. Lite Mode and data saving skip it.`);

const site = await serve('dist');
const jobs = NETWORKS.flatMap((n) => PAGES.flatMap((path) => Array.from({ length: RUNS }, () => ({ n, path }))));
const seen = new Map<string, { lcp: number[]; cls: number[] }>();
let worst: { path: string; cls: number; moved: string[] } = { path: '', cls: -1, moved: [] };
await each(jobs, async (j) => {
  const r = await visit(browser, site.url, j.path, j.n);
  const key = `${j.n.name}|${j.path}`;
  const s = seen.get(key) ?? { lcp: [], cls: [] };
  s.lcp.push(r.lcp); s.cls.push(r.cls);
  seen.set(key, s);
  if (r.cls > worst.cls) worst = { path: `${j.path} at ${j.n.name}`, cls: r.cls, moved: r.moved };
});
for (const n of NETWORKS) for (const p of PAGES) rows.push({ what: `LCP ${p} at ${n.name}`, got: median(seen.get(`${n.name}|${p}`)!.lcp), limit: n.lcp, unit: 'ms' });
const shifts = [...seen].map(([key, s]) => ({ page: key.split('|')[1]!, cls: Math.max(...s.cls) })).sort((a, b) => b.cls - a.cls);
rows.push({ what: `CLS, worst page (${shifts[0]!.page}), read to the end`, got: shifts[0]!.cls, limit: 0.05, unit: '' });
const tap = await interact(browser, site.url);
rows.push({ what: `Slowest tap in the lab (${tap.path}), a stand-in for INP`, got: tap.ms, limit: 200, unit: 'ms' });
await site.close();
await browser.close();

const show = (r: Row, n: number) => (r.unit === 'KB' ? `${n.toFixed(1)} KB` : r.unit === 'ms' ? `${Math.round(n)} ms` : n.toFixed(3));
const table = rows.map((r) => `| ${r.what} | ${show(r, r.got)} | ${show(r, r.limit)} | ${r.got <= r.limit ? 'pass' : 'OVER'} |`).join('\n');
const report = `# Measurements

Written by \`npm run budgets\` on ${new Date().toISOString().slice(0, 10)}. Chromium at 360 by 740, 4 times slower processor for all timings, median of ${RUNS} runs. Sizes are gzip and include response headers.

| What | Measured | Budget | Result |
|---|---|---|---|
${table}

${notes.map((n) => `- ${n}`).join('\n')}
- These are lab numbers from a desktop computer slowed down to act like a phone. INP is a field target and has not been measured with real visitors.
`;
if (!process.env['CI']) writeFileSync('docs/measurements.md', report);
console.log(report);
console.log(`Most movement: ${worst.path}, ${worst.cls.toFixed(3)}\n  ${worst.moved.join('\n  ') || 'nothing moved'}\nNext: ${shifts.slice(1, 5).map((s) => `${s.page} ${s.cls.toFixed(3)}`).join(', ')}\n`);
if (rows.some((r) => r.got > r.limit)) { console.error('A budget is broken.'); process.exit(1); }
