/**
 * Plays each recording from memory. The planned host always sends a whole file, and some phones refuse to play one
 * they cannot ask for in parts, so the page fetches it once the visitor presses the button. A saved room plays from its own copy.
 * Without this script the browser's own player is shown from the start.
 */
const bands = [...document.querySelectorAll<HTMLElement>('.band')].map((band) => ({ band, audio: band.querySelector('audio')!, go: band.querySelector<HTMLButtonElement>('.band__go')!, status: band.querySelector<HTMLElement>('.band__status')!, lines: [...band.querySelectorAll<HTMLElement>('[data-at]')] }));
for (const { band, audio, go, status, lines } of bands) {
  const url = audio.getAttribute('src')!;
  audio.removeAttribute('src');
  audio.hidden = true;
  go.hidden = false;
  go.addEventListener('click', async () => {
    go.disabled = true;
    status.textContent = status.dataset['waitText']!;
    try {
      const kept = 'caches' in window ? await caches.match(url).catch(() => undefined) : undefined;
      const res = kept ?? (await fetch(url));
      if (!res.ok) throw new Error('no sound');
      audio.src = URL.createObjectURL(new Blob([await res.arrayBuffer()], { type: 'audio/mpeg' }));
      audio.hidden = false;
      audio.focus();
      go.hidden = true;
      status.textContent = '';
      // If the phone wants a second press before it makes a sound, the player is ready for one.
      await audio.play().catch(() => undefined);
    } catch {
      go.disabled = false;
      status.textContent = status.dataset['failed']!;
    }
  });
  audio.addEventListener('play', () => { for (const other of bands) if (other.audio !== audio) other.audio.pause(); });
  const show = () => {
    const now = audio.currentTime;
    band.style.setProperty('--at', String(audio.duration ? now / audio.duration : 0));
    const line = now > 0 && !audio.ended ? lines.filter((l) => Number(l.dataset['at']) <= now).at(-1) : undefined;
    for (const l of lines) l.toggleAttribute('data-now', l === line);
  };
  for (const e of ['timeupdate', 'seeked', 'ended']) audio.addEventListener(e, show);
}
export {};
