/** Erases everything the museum keeps on this device, then checks before saying so. */
for (const box of document.querySelectorAll<HTMLElement>('[data-clear]')) {
  const button = box.querySelector('button')!;
  const status = box.querySelector<HTMLElement>('[role=status]')!;
  box.querySelector<HTMLElement>('[data-clear-fallback]')!.hidden = true;
  button.hidden = false;
  button.addEventListener('click', async () => {
    let clean = true;
    try {
      const mine = () => Object.keys(localStorage).filter((k) => k.startsWith('museo:'));
      for (const k of mine()) localStorage.removeItem(k);
      if ('caches' in window) for (const k of await caches.keys()) if (k.startsWith('museo-')) await caches.delete(k);
      for (const r of (await navigator.serviceWorker?.getRegistrations()) ?? []) await r.unregister();
      clean = mine().length === 0 && (!('caches' in window) || !(await caches.keys()).some((k) => k.startsWith('museo-')));
    } catch {
      clean = false;
    }
    status.textContent = box.dataset[clean ? 'done' : 'failed']!;
    if (clean) document.documentElement.removeAttribute('data-lite');
  });
}
