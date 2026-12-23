/** Runs on every page: dates, appearance, the Lite switch, and offline support. */
import { refreshDates } from './dates.ts';
import { offline } from './offline.ts';
import { appearance } from './theme.ts';

refreshDates();
appearance();
offline();
// Pages dissolve into each other. Firefox 162 ends the half of the page being left early and logs that as an error, and it is not one.
addEventListener('pageswap', (e) => { e.viewTransition?.ready.catch(() => {}); });
const root = document.documentElement;
const lite = document.getElementById('lite') as HTMLButtonElement | null;
if (lite) {
  let refused = false;
  /** The visitor's choice, or else the phone's own data-saving setting. Base.astro follows the same rule before the first paint. */
  const wanted = () => {
    let choice: string | null = null;
    try { choice = localStorage.getItem('museo:lite'); } catch { /* No storage, so no choice is kept. */ }
    const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
    return choice === '1' || (choice === null && (!!connection?.saveData || matchMedia('(prefers-reduced-data: reduce)').matches));
  };
  const show = (on: boolean) => lite.setAttribute('aria-pressed', String(on));
  const apply = (on: boolean) => {
    show(on);
    if (root.hasAttribute('data-lite') === on) return;
    root.toggleAttribute('data-lite', on);
    window.dispatchEvent(new CustomEvent('museo:lite', { detail: on }));
  };
  lite.removeAttribute('data-wait');
  show(root.hasAttribute('data-lite'));
  lite.addEventListener('click', () => {
    const on = lite.getAttribute('aria-pressed') !== 'true';
    show(on);
    try {
      localStorage.setItem('museo:lite', on ? '1' : '0');
    } catch {
      // Private browsing can refuse storage. The switch still works for this page.
      refused = true;
    }
    // The switch answers first. Changing fonts and stopping the scenes is slow on a cheap phone, so it waits one frame.
    requestAnimationFrame(() => setTimeout(() => apply(lite.getAttribute('aria-pressed') === 'true')));
  });
  // The choice can change while this page sits in another tab, in the Back history, or under the "erase everything" button.
  const follow = () => { if (!refused) apply(wanted()); };
  addEventListener('storage', (e) => { if (e.key === 'museo:lite' || e.key === null) follow(); });
  addEventListener('museo:erased', follow);
  addEventListener('pageshow', (e) => { if (e.persisted) { follow(); refreshDates(); } });
}
