/** Runs on every page: dates, the Lite switch, and offline support. */
import { refreshDates } from './dates.ts';
import { offline } from './offline.ts';

refreshDates();
offline();
const root = document.documentElement;
const lite = document.getElementById('lite') as HTMLButtonElement | null;
if (lite) {
  const show = () => lite.setAttribute('aria-pressed', String(root.hasAttribute('data-lite')));
  lite.hidden = false;
  show();
  lite.addEventListener('click', () => {
    const on = !root.hasAttribute('data-lite');
    root.toggleAttribute('data-lite', on);
    try {
      localStorage.setItem('museo:lite', on ? '1' : '0');
    } catch {
      // Private browsing can refuse storage. The switch still works for this page.
    }
    show();
    window.dispatchEvent(new CustomEvent('museo:lite', { detail: on }));
  });
}
