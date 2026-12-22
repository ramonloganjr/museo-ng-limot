/**
 * Magkano Dapat: the receipt unrolls, and each bar runs from the visitor's guess to the real price,
 * so the distance between the two is something they watch and not only read.
 */
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import type { Motion } from './boot.ts';
import { EASE, TIME } from './tokens.ts';

gsap.registerPlugin(Flip);

export function start(): Motion {
  document.documentElement.dataset['tier'] = 'full';
  const off = new AbortController();
  const context = gsap.context(() => {});
  for (const receipt of document.querySelectorAll<HTMLElement>('.receipt')) {
    const details = receipt.querySelector('details')!;
    const slider = receipt.querySelector('input')!;
    details.querySelector('summary')!.addEventListener('click', (e) => {
      if (details.open) return; // Closing is instant. Nobody waits for paper to roll up.
      e.preventDefault();
      context.add(() => {
        const folded = Flip.getState(receipt);
        details.open = true;
        receipt.classList.add('is-unrolling');
        Flip.from(folded, { duration: TIME.slide, ease: EASE.paper, onComplete: () => receipt.classList.remove('is-unrolling'), onInterrupt: () => receipt.classList.remove('is-unrolling') });
        const guess = (Number(slider.value) / Number(slider.max)) * 1000;
        gsap.from(details.querySelectorAll('[data-bar]'), { attr: { width: guess }, duration: 0.9, delay: 0.2, ease: EASE.paper, stagger: 0.25 });
      });
    }, { signal: off.signal });
  }
  return {
    stop: () => {
      off.abort();
      context.revert();
      for (const r of document.querySelectorAll('.is-unrolling')) r.classList.remove('is-unrolling');
      delete document.documentElement.dataset['tier'];
    },
  };
}
