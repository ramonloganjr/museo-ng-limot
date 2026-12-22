/**
 * Offline support. Pages come from the network first, so a corrected fact always wins.
 * A cached page is used only when the network fails or takes longer than SLOW.
 * __VERSION__, __SHELL__ are filled in by src/integrations/finalize.ts.
 */
const VERSION = '__VERSION__';
const SHELL = `museo-shell-${VERSION}`;
const PAGES = 'museo-pages';
const SAVED = 'museo-saved';
const ASSETS = 'museo-assets';
const META = 'museo-meta';
const SLOW = 5000;
/** A shared year link is never kept, because its address says which year was opened. */
const PRIVATE = /\/panahon\/\d{4}\//;
const isAsset = (path) => path.startsWith('/_astro/');
/** Everything a saved room holds besides its page. The page's own script reads a saved recording straight from here. */
const isFile = (path) => isAsset(path) || path.startsWith('/boses/');

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(__SHELL__)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('museo-shell-') && k !== SHELL) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (isAsset(url.pathname)) e.respondWith(asset(e.request));
  else if (e.request.mode === 'navigate') e.respondWith(page(e, url.pathname));
});
self.addEventListener('message', (e) => {
  if (e.data?.type === 'check') e.waitUntil(check(e.source));
  if (e.data?.type === 'keep') e.waitUntil(keep(e.data.path, e.data.assets));
});

const tell = async (data) => { for (const c of await self.clients.matchAll()) c.postMessage(data); };
const find = async (path) => (await (await caches.open(PAGES)).match(path)) ?? (await (await caches.open(SAVED)).match(path));
const gone = (res) => res.status === 404 || res.status === 410;

async function asset(request) {
  const hit = await caches.match(request.url, { ignoreVary: true });
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) await (await caches.open(ASSETS)).put(request.url, res.clone());
  return res;
}

/** Replaces every kept copy of a page. Returns true when the words changed. */
async function store(path, res) {
  const saved = await caches.open(SAVED);
  const pages = await caches.open(PAGES);
  if (gone(res)) {
    await Promise.all([saved.delete(path), pages.delete(path)]);
    return true;
  }
  if (!res.ok || PRIVATE.test(path)) return false;
  const old = await find(path);
  const changed = !!old && (await old.text()) !== (await res.clone().text());
  if (await saved.match(path)) await saved.put(path, res.clone());
  await pages.put(path, res);
  return changed;
}

async function page(event, path) {
  const cached = await find(path);
  const net = fetch(event.request).then((res) => {
    const copy = res.clone();
    const stored = store(path, copy);
    event.waitUntil(stored);
    return { res, stored };
  });
  try {
    if (!cached) return (await net).res;
    const first = await Promise.race([net, new Promise((ok) => setTimeout(ok, SLOW, null))]);
    if (first) return first.res.status >= 500 ? cached : first.res;
    event.waitUntil(net.then(async ({ stored }) => { if (await stored) await tell({ type: 'updated', path }); }).catch(() => {}));
    return cached;
  } catch {
    return cached ?? (await caches.match(path.startsWith('/en/') ? '/en/offline/' : '/offline/')) ?? Response.error();
  }
}

/** The first page is read before this worker exists, so the page asks for it to be kept. */
async function keep(path, assets) {
  if (PRIVATE.test(path)) return;
  if (!(await find(path))) await fetch(path).then((res) => store(path, res)).catch(() => {});
  const cache = await caches.open(ASSETS);
  for (const a of assets) if (isAsset(a) && !(await caches.match(a))) await cache.add(a).catch(() => {});
}

/** On every visit and every reconnection: has anything been corrected since these copies were made? */
async function check(client) {
  let latest;
  try {
    const res = await fetch('/version.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('no version');
    latest = await res.json();
  } catch {
    client?.postMessage({ type: 'offline' });
    return;
  }
  client?.postMessage({ type: 'online' });
  const meta = await caches.open(META);
  const known = (await (await meta.match('/version.json'))?.json())?.version ?? VERSION;
  if (known !== latest.version) {
    const saved = await caches.open(SAVED);
    const paths = new Set();
    for (const name of [PAGES, SAVED]) for (const r of await (await caches.open(name)).keys()) { const p = new URL(r.url).pathname; if (!isFile(p)) paths.add(p); }
    try {
      for (const path of paths) if (await store(path, await fetch(path, { cache: 'reload' }))) await tell({ type: 'updated', path });
      const wanted = new Set();
      for (const [path, urls] of Object.entries(latest.rooms)) if (await saved.match(path)) for (const u of urls) { wanted.add(u); if (isFile(u) && !(await saved.match(u))) await saved.add(u); }
      for (const r of await saved.keys()) { const p = new URL(r.url).pathname; if (isFile(p) && !wanted.has(p)) await saved.delete(r); }
      const current = new Set(latest.assets);
      const assets = await caches.open(ASSETS);
      for (const r of await assets.keys()) if (!current.has(new URL(r.url).pathname)) await assets.delete(r);
    } catch {
      // The signal dropped part way. The old version number stays, so the next visit tries again.
      return;
    }
  }
  await meta.put('/version.json', new Response(JSON.stringify({ version: latest.version }), { headers: { 'content-type': 'application/json' } }));
}
