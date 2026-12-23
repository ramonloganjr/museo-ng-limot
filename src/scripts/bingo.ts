/** Deals another card, and says a finished line out loud. The marks are never stored or sent. */
const form = document.querySelector<HTMLFormElement>('.bingo__card');
if (form) {
  const list = [...document.querySelectorAll<HTMLElement>('[data-item]')];
  const spots = [...form.querySelectorAll<HTMLElement>('.spot')];
  const asks = [...document.querySelectorAll<HTMLElement>('[data-q]')];
  const status = form.querySelector<HTMLElement>('[role=status]')!;
  const line = form.querySelector<HTMLElement>('.bingo__line')!;
  const say = () => { status.textContent = getComputedStyle(line).display === 'none' ? '' : status.dataset['line']!; };
  form.addEventListener('change', say);
  form.addEventListener('reset', () => setTimeout(say));
  form.querySelector('[data-new]')!.addEventListener('click', () => {
    form.reset();
    const deck = [...list];
    for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j]!, deck[i]!]; }
    const copy = (from: Element) => [...from.childNodes].map((n) => n.cloneNode(true));
    spots.forEach((s, i) => {
      const [says, ask] = [deck[i]!.querySelector('dt')!, deck[i]!.querySelector('dd')!];
      asks[i]!.querySelector('.asks__says')!.replaceChildren(...copy(says));
      asks[i]!.querySelector('strong')!.replaceChildren(...copy(ask));
      const spot = s.querySelector('.spot__says')!;
      spot.replaceChildren(...copy(says));
      // The list prints quotation marks. The card does not.
      for (const end of [spot.firstChild!, spot.lastChild!]) end.textContent = end.textContent!.replace('"', '');
      spot.normalize();
    });
    setTimeout(() => { status.textContent = status.dataset['fresh']!; });
  });
  form.querySelector<HTMLElement>('.bingo__tools')!.hidden = false;
}
export {};
