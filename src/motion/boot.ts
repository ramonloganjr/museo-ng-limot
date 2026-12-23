/**
 * Decides the experience tier. The page is already complete when this runs.
 * core: nothing more loads. full: GSAP scenes. enhanced: GSAP plus one ink shader.
 * Each room passes its own scenes, so no room downloads another room's plugins.
 */
export type Motion = { stop: () => void };
export function boot(load: () => Promise<{ start: () => Motion }>): void {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const wantsCore = () => still.matches || root.hasAttribute('data-lite');
  let motion: Motion | null = null;
  let loading = false;

  const idle = (run: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(run, { timeout: 2500 }) : setTimeout(run, 300));

  async function start() {
    if (motion || loading || wantsCore()) return;
    loading = true;
    try {
      const scenes = await load();
      if (!wantsCore()) motion = scenes.start();
    } catch {
      // The script did not arrive. The still version is already on screen and complete.
    }
    loading = false;
  }
  function stop() {
    motion?.stop();
    motion = null;
  }
  const choose = () => (wantsCore() ? stop() : void start());

  const begin = () => void document.fonts.ready.then(() => idle(() => void start()));
  if (document.readyState === 'complete') begin();
  else addEventListener('load', begin, { once: true });
  addEventListener('museo:lite', choose);
  still.addEventListener('change', choose);
  // Paper gets the still version. A map caught halfway would print a sum that is not true yet.
  addEventListener('beforeprint', stop);
  addEventListener('afterprint', choose);
}
