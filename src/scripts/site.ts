/** Runs on every page: dates, the Lite switch, and offline support. */
import { refreshDates } from './dates.ts';
import { offline } from './offline.ts';

refreshDates();
offline();
const root = document.documentElement;
const lite = document.getElementById('lite') as HTMLButtonElement | null;
if (lite) {
  const show = () => lite.setAttribute('aria-pressed', String(root.hasAttribute('data-lite')));
  lite.removeAttribute('data-wait');
  show();
  lite.addEventListener('click', () => {
    const on = lite.getAttribute('aria-pressed') !== 'true';
    lite.setAttribute('aria-pressed', String(on));
    try {
      localStorage.setItem('museo:lite', on ? '1' : '0');
    } catch {
      // Private browsing can refuse storage. The switch still works for this page.
    }
    // The switch answers first. Changing fonts and stopping the scenes is slow on a cheap phone, so it waits one frame.
    requestAnimationFrame(() => setTimeout(() => {
      root.toggleAttribute('data-lite', on);
      window.dispatchEvent(new CustomEvent('museo:lite', { detail: on }));
    }));
  });
}
