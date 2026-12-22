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

const SHELL_FILES = __SHELL__;
const fill = async () => (await caches.open(SHELL)).addAll(SHELL_FILES);
self.addEventListener('install', (e) => {
  e.waitUntil(fill().then(() => self.skipWaiting()));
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
  if (isAsset(url.pathname)) e.respondWith(asset(e));
  else if (e.request.mode === 'navigate') e.respondWith(page(e, url.pathname));
});
self.addEventListener('message', (e) => {
  if (e.data?.type === 'check') e.waitUntil(check(e.source));
  if (e.data?.type === 'keep') e.waitUntil(keep(e.data.path, e.data.assets));
});

const tell = async (data) => { for (const c of await self.clients.matchAll()) c.postMessage(data); };
const gone = (res) => res.status === 404 || res.status === 410;
const isPage = (res) => /^text\/html\b/i.test(res.headers.get('content-type') ?? '');

/*
 * Storage can be full, broken, or switched off. That may cost the visitor a kept copy, but never the page itself.
 * So reading answers "nothing kept", and writing answers false. Neither one throws.
 */
/** Looks without creating an empty cache, which `caches.open` would do. */
const held = (path, cacheName) => caches.match(path, { ignoreVary: true, ...(cacheName && { cacheName }) }).catch(() => undefined);
const find = async (path) => (await held(path, PAGES)) ?? (await held(path, SAVED));
/** The shell is made when a worker is installed, and only "erase everything" removes it. Without it, nothing more is written. */
const may = () => caches.keys().then((all) => all.some((k) => k.startsWith('museo-shell-')), () => false);
async function put(name, path, res) {
  try {
    if (!(await may())) return false;
    await (await caches.open(name)).put(path, res);
    // Erased while this was being written.
    if (!(await may())) await caches.delete(name);
    return true;
  } catch {
    return false;
  }
}
/** An outdated copy is worse than none. If the new words do not fit, the old ones go, and that may make the room they need. */
async function replace(name, path, res, changed) {
  if ((await put(name, path, res.clone())) || !changed || !(await held(path, name))) return;
  await (await caches.open(name)).delete(path);
  await put(name, path, res);
}

async function asset(event) {
  const { url } = event.request;
  const hit = await held(url);
  if (hit) return hit;
  const res = await fetch(event.request);
  if (res.ok) event.waitUntil(put(ASSETS, url, res.clone()));
  return res;
}

/** Replaces every kept copy of a page. Returns true when the words changed. */
async function store(path, res) {
  if (gone(res)) {
    for (const name of [SAVED, PAGES]) if (await held(path, name)) await (await caches.open(name)).delete(path);
    return true;
  }
  // A picture or a text file opened in its own tab is not a page of the museum.
  if (!res.ok || !isPage(res) || PRIVATE.test(path)) return false;
  // Read to the end first. If the signal drops part way this throws, and the copy we have stays whole.
  const words = await res.clone().text();
  const old = await find(path);
  const changed = !!old && (await old.text()) !== words;
  if (await held(path, SAVED)) await replace(SAVED, path, res.clone(), changed);
  await replace(PAGES, path, res, changed);
  return changed;
}

async function page(event, path) {
  const cached = await find(path);
  const net = fetch(event.request).then((res) => {
    const stored = store(path, res.clone()).catch(() => false);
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
    return cached ?? (await held(path.startsWith('/en/') ? '/en/offline/' : '/offline/')) ?? Response.error();
  }
}

/** The first page is read before this worker exists, so the page asks for it to be kept. */
async function keep(path, assets) {
  if (PRIVATE.test(path)) return;
  // A page opened after "erase everything" starts afresh, even if the browser revived the old worker for it.
  if (!(await may())) await fill().catch(() => {});
  if (!(await find(path))) await fetch(path).then((res) => store(path, res)).catch(() => {});
  for (const a of assets) if (isAsset(a) && !(await held(a))) await fetch(a).then((res) => res.ok && put(ASSETS, a, res)).catch(() => {});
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
  if (!(await may())) return;
  const known = (await (await held('/version.json', META))?.json())?.version ?? VERSION;
  if (known !== latest.version) {
    try {
      await refresh(latest);
    } catch {
      // The signal dropped, or the server was busy, part way. The old version number stays, so the next visit tries again.
      return;
    }
  }
  await put(META, '/version.json', new Response(JSON.stringify({ version: latest.version }), { headers: { 'content-type': 'application/json' } }));
}

/** Brings every kept page and saved room up to date, then drops the files nothing uses any more. */
async function refresh(latest) {
  const saved = await caches.open(SAVED);
  const paths = new Set();
  for (const cache of [await caches.open(PAGES), saved]) for (const r of await cache.keys()) { const p = new URL(r.url).pathname; if (!isFile(p)) paths.add(p); }
  for (const path of paths) {
    const res = await fetch(path, { cache: 'reload' });
    // A busy server is not an answer. Moving on would leave this page outdated until the next release.
    if (!res.ok && !gone(res)) throw new Error('busy');
    if (await store(path, res)) await tell({ type: 'updated', path });
  }
  const wanted = new Set();
  for (const [path, urls] of Object.entries(latest.rooms)) {
    if (!(await saved.match(path))) continue;
    let whole = true;
    for (const u of urls.filter(isFile)) {
      if (await saved.match(u)) continue;
      const res = await fetch(u);
      if (!res.ok) throw new Error('not there yet');
      whole = whole && (await put(SAVED, u, res));
    }
    // No space for all of it. A room missing its files would open broken, so it is no longer called saved.
    if (whole) for (const u of urls) wanted.add(u);
    else await saved.delete(path);
  }
  for (const r of await saved.keys()) { const p = new URL(r.url).pathname; if (isFile(p) && !wanted.has(p)) await saved.delete(r); }
  const current = new Set(latest.assets);
  const assets = await caches.open(ASSETS);
  for (const r of await assets.keys()) if (!current.has(new URL(r.url).pathname)) await assets.delete(r);
}
