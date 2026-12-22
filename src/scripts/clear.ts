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
      // From here on this page asks the worker for nothing, and drops back to the phone's own Lite setting.
      window.dispatchEvent(new Event('museo:erased'));
      const kept = async () => ('caches' in window ? (await caches.keys()).filter((k) => k.startsWith('museo-')) : []);
      // The shell goes first. The worker stays alive until this page closes, and without its shell it writes nothing more.
      for (const k of (await kept()).sort((a, b) => Number(b.startsWith('museo-shell-')) - Number(a.startsWith('museo-shell-')))) await caches.delete(k);
      for (const r of (await navigator.serviceWorker?.getRegistrations()) ?? []) await r.unregister();
      clean = mine().length === 0 && (await kept()).length === 0;
    } catch {
      clean = false;
    }
    status.textContent = box.dataset[clean ? 'done' : 'failed']!;
  });
}
