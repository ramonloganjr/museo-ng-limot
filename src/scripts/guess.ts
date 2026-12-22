/** Says the guess in pesos and compares it in words. Nothing is stored, sent, or scored. */
const list = document.querySelector<HTMLElement>('.receipts');
const peso = (n: number) => `₱${n.toLocaleString('en-PH')}`;
if (list) for (const receipt of list.querySelectorAll<HTMLElement>('.receipt')) {
  const slider = receipt.querySelector('input')!;
  const shown = receipt.querySelector('output')!;
  const details = receipt.querySelector('details')!;
  const said = receipt.querySelector('.receipt__said')!;
  const fair = Number(receipt.dataset['fair']);
  const say = () => {
    const guess = Number(slider.value);
    shown.textContent = peso(guess);
    slider.setAttribute('aria-valuetext', peso(guess));
    const text = guess === fair ? list.dataset['same']! : guess < fair ? list.dataset['less']! : list.dataset['more']!;
    said.textContent = details.open ? text.replace('%g', peso(guess)).replace('%d', peso(Math.abs(guess - fair))) : '';
  };
  slider.addEventListener('input', say);
  details.addEventListener('toggle', say);
  say();
}
export {};
