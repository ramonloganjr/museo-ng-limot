/** Registers the worker and shows its three messages: offline, updated, or nothing at all. */
export function offline(): void {
  const notice = document.getElementById('notice');
  if (!notice || !import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const say = (text: string | null, reload = false) => {
    notice.replaceChildren();
    notice.hidden = text === null;
    if (text === null) return;
    const p = document.createElement('p');
    p.textContent = text;
    notice.append(p);
    if (!reload) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = notice.dataset['reload']!;
    b.addEventListener('click', () => location.reload());
    notice.append(b);
  };
  let updated = false;
  const lost = () => { if (!updated) say(notice.dataset['offline']!); };
  navigator.serviceWorker.addEventListener('message', (e: MessageEvent<{ type: string; path?: string }>) => {
    if (e.data.type === 'offline') lost();
    if (e.data.type === 'online' && !updated) say(null);
    if (e.data.type === 'updated' && e.data.path === location.pathname) {
      updated = true;
      say(notice.dataset['updated']!, true);
    }
  });
  const check = async () => (await navigator.serviceWorker.ready).active?.postMessage({ type: 'check' });
  const begin = async () => {
    try {
      await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' });
      const { active } = await navigator.serviceWorker.ready;
      const assets = performance.getEntriesByType('resource').map((r) => new URL(r.name)).filter((u) => u.origin === location.origin).map((u) => u.pathname);
      active?.postMessage({ type: 'keep', path: location.pathname, assets });
      await check();
    } catch {
      // Some browsers block workers in private windows. The site works the same without one.
    }
  };
  if (document.readyState === 'complete') void begin();
  else addEventListener('load', () => void begin(), { once: true });
  addEventListener('online', () => void check());
  addEventListener('offline', lost);
}
