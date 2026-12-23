/** Appearance: the device's own setting, or the visitor's choice of light or dark. Base.astro applies a kept choice before the first paint. */
const KEY = 'museo:theme';
type Theme = 'light' | 'dark' | null;

export function appearance(): void {
  const root = document.documentElement;
  const box = document.querySelector<HTMLElement>('.look');
  if (!box) return;
  const button = box.querySelector('button')!;
  const sheet = box.querySelector('fieldset')!;
  const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
  let refused = false;

  const kept = (): Theme => {
    try {
      const v = localStorage.getItem(KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch {
      return null;
    }
  };
  const now = () => (root.dataset['theme'] ?? null) as Theme;
  const mark = () => { sheet.querySelector<HTMLInputElement>(`[value="${now() ?? 'auto'}"]`)!.checked = true; };
  /** Drawings that hold a colour of their own, outside the stylesheet, listen for this. */
  const tell = () => window.dispatchEvent(new Event('museo:theme'));
  const paint = (theme: Theme) => {
    root.toggleAttribute('data-switching', true);
    if (theme) root.dataset['theme'] = theme;
    else delete root.dataset['theme'];
    for (const [i, name] of (['light', 'dark'] as const).entries()) if (metas[i]) metas[i].media = theme ? (theme === name ? 'all' : 'not all') : `(prefers-color-scheme: ${name})`;
    document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')!.content = theme ?? 'light dark';
    mark();
    tell();
    requestAnimationFrame(() => requestAnimationFrame(() => root.removeAttribute('data-switching')));
  };
  /** The two schemes dissolve into each other. Without motion, or in a browser that cannot, the page simply changes. */
  const apply = (theme: Theme) => {
    if (theme === now()) return mark();
    const still = root.hasAttribute('data-lite') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || document.hidden || !('startViewTransition' in document)) paint(theme);
    // A second choice cuts the first change short. The browser reports that as an error, and it is not one.
    else document.startViewTransition(() => paint(theme)).ready.catch(() => {});
  };

  const open = (on: boolean) => {
    sheet.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
    // The logo made for the other scheme is fetched now, so it is there when the scheme changes.
    if (on) for (const x of document.querySelectorAll<HTMLImageElement>('.logo')) x.loading = 'eager';
  };
  button.addEventListener('click', () => open(!!sheet.hidden));
  sheet.addEventListener('change', (e) => {
    const { value } = e.target as HTMLInputElement;
    const theme = value === 'light' || value === 'dark' ? value : null;
    try {
      if (theme) localStorage.setItem(KEY, theme);
      else localStorage.removeItem(KEY);
    } catch {
      // Private browsing can refuse storage. The choice still works on this page.
      refused = true;
    }
    apply(theme);
  });
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || sheet.hidden) return;
    open(false);
    button.focus();
  });
  box.addEventListener('focusout', (e) => { if (e.relatedTarget && !box.contains(e.relatedTarget as Node)) open(false); });
  document.addEventListener('pointerdown', (e) => { if (!sheet.hidden && !box.contains(e.target as Node)) open(false); });

  // The choice can change while this page sits in another tab, in the Back history, or under the "erase everything" button.
  const follow = () => { if (!refused) apply(kept()); };
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) follow(); });
  addEventListener('museo:erased', follow);
  addEventListener('pageshow', (e) => { if (e.persisted) follow(); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (!now()) tell(); });
  mark();
  button.removeAttribute('data-wait');
}
