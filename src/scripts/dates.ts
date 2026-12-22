/**
 * A page can be read long after it was built, from a cache or offline. Its dates are counted again here, in Manila time.
 * Time only moves forward from what was printed. A phone whose clock is set to the past must not show fewer days than have really gone by.
 */
import { daysBetween, isStale, manilaToday } from '../data/legal.ts';

export function refreshDates(now = manilaToday()): void {
  for (const el of document.querySelectorAll<HTMLElement>('[data-days-from]')) {
    const printed = Number(el.textContent.replace(/\D/g, ''));
    const days = daysBetween(el.dataset['daysFrom']!, now);
    if (days > printed) el.textContent = days.toLocaleString('en-PH');
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-verified]')) {
    const mark = el.querySelector<HTMLElement>('[data-stale]');
    if (mark && isStale(el.dataset['verified']!, now)) mark.hidden = false;
  }
}
