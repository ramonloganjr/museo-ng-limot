/** A page can be read long after it was built, from a cache or offline. Its dates are counted again here, in Manila time. */
import { daysBetween, isStale, manilaToday } from '../data/legal.ts';

export function refreshDates(now = manilaToday()): void {
  for (const el of document.querySelectorAll<HTMLElement>('[data-days-from]')) el.textContent = daysBetween(el.dataset['daysFrom']!, now).toLocaleString('en-PH');
  for (const el of document.querySelectorAll<HTMLElement>('[data-verified]')) {
    const mark = el.querySelector<HTMLElement>('[data-stale]');
    if (mark) mark.hidden = !isStale(el.dataset['verified']!, now);
  }
}
