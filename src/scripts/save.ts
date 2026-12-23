/** "Save this room". It says saved only after every file is on the phone. */
const SAVED = 'museo-saved';
/** The worker that opens saved pages. Some browsers refuse it without a word, so nobody is left waiting for good. */
const worker = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, refuse) => setTimeout(refuse, 30_000))]);
for (const box of document.querySelectorAll<HTMLElement>('[data-save]')) {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || !('caches' in window)) continue;
  const path = box.dataset['save']!;
  const urls = box.dataset['urls']!.split(' ');
  const button = box.querySelector('button')!;
  const label = button.querySelector('span')!;
  const status = box.querySelector<HTMLElement>('[role=status]')!;
  let saved = false;
  const show = () => { label.textContent = box.dataset[saved ? 'remove' : 'keep']!; };
  void (async () => {
    saved = !!(await caches.match(path, { cacheName: SAVED }));
    if (saved) status.textContent = box.dataset['saved']!;
    show();
    delete box.dataset['wait'];
  })().catch(() => undefined);
  button.addEventListener('click', async () => {
    button.disabled = true;
    const cache = await caches.open(SAVED);
    try {
      if (saved) {
        await cache.delete(path);
        // A recording belongs to one room, in two languages.
        const other = path.startsWith('/en/') ? path.slice(3) : `/en${path}`;
        if (!(await cache.match(other))) for (const u of urls) if (u.startsWith('/boses/')) await cache.delete(u);
        // Styles and fonts are shared between rooms, so they go only when no room is left.
        const left = (await cache.keys()).some((r) => !/^\/(_astro|boses)\//.test(new URL(r.url).pathname));
        if (!left) await caches.delete(SAVED);
        saved = false;
        status.textContent = box.dataset['removed']!;
      } else {
        status.textContent = box.dataset['saving']!;
        await worker();
        await cache.addAll(urls);
        saved = true;
        status.textContent = box.dataset['saved']!;
      }
    } catch {
      if (!saved) await cache.delete(path);
      status.textContent = box.dataset['failed']!;
    }
    show();
    button.disabled = false;
  });
}
