/** Plays a diagram again. The button appears only when there is motion to replay, so it never does nothing. */
const button = document.getElementById('ulit') as HTMLButtonElement | null;
const diagram = document.querySelector('.diagram');
const parts = () => diagram?.getAnimations({ subtree: true }) ?? [];
const offer = () => {
  if (!button) return;
  // Animations that have ended but hold their last frame still count, so this is true for the whole visit.
  if (parts().length) button.removeAttribute('data-wait');
  else button.setAttribute('data-wait', '');
};
button?.addEventListener('click', () => { for (const a of parts()) { a.cancel(); a.play(); } });
addEventListener('museo:lite', () => requestAnimationFrame(offer));
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => requestAnimationFrame(offer));
offer();
export {};
