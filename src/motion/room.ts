import { gsap } from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { remember, restored, type InkJob } from './ink.ts';
import { EASE, TIME, VIEWS } from './tokens.ts';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin);

/** A late script never touches what the visitor can already see. */
export const isAhead = (el: Element) => el.getBoundingClientRect().top >= innerHeight;

const all = <T extends Element>(selector: string) => [...document.querySelectorAll<T>(selector)];

function inkReturns(jobs: InkJob[]) {
  const known = restored();
  for (const figure of all<HTMLElement>('[data-ink]')) {
    const id = figure.dataset['ink']!;
    if (known.has(id) || !isAhead(figure)) continue;
    const full = figure.querySelector<SVGGElement>('.ink__full')!;
    const rub = gsap.fromTo(figure.querySelector('.ink__rub'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 1, ease: EASE.read, paused: true });
    const byMask = (amount: number) => void rub.progress(amount);
    const job: InkJob = {
      id, figure, amount: 0, done: false, onDone: null,
      paint: byMask,
      useMask: () => { job.paint = byMask; full.setAttribute('mask', `url(#rub-${id})`); byMask(job.amount); },
    };
    job.useMask();
    const finish = () => {
      if (job.done) return;
      job.done = true;
      trigger.kill();
      full.removeAttribute('mask');
      job.onDone?.();
      remember(id);
    };
    const trigger = ScrollTrigger.create({
      trigger: figure,
      start: 'top 82%',
      end: () => `top ${figure.offsetHeight > innerHeight * 0.7 ? '-10%' : '18%'}`,
      onUpdate: (self) => gsap.to(job, { amount: self.progress, duration: TIME.follow, ease: EASE.paper, overwrite: true, onUpdate: () => job.paint(job.amount), onComplete: () => { if (job.amount > 0.995) finish(); } }),
    });
    jobs.push(job);
    // matchMedia calls this when the layout changes or motion is switched off.
    gsap.context(() => () => { full.removeAttribute('mask'); job.onDone?.(); });
  }
}

export function start() {
  const root = document.documentElement;
  const jobs: InkJob[] = [];
  let shader: { stop: () => void } | null = null;
  const mm = gsap.matchMedia();
  mm.add({ narrow: VIEWS.narrow, wide: VIEWS.wide }, () => {
    jobs.length = 0;
    inkReturns(jobs);
    return () => { for (const j of jobs) j.onDone?.(); };
  });
  root.dataset['tier'] = 'full';

  // Pictures and fonts can still move the page a little after load.
  const refresh = () => ScrollTrigger.refresh();
  const settle = setTimeout(refresh, 800);

  let gone = false;
  const enhance = async () => {
    try {
      const { shaderFor, capable } = await import('./ink-shader.ts');
      if (gone || !capable()) return;
      shader = shaderFor(jobs);
      if (shader) root.dataset['tier'] = 'enhanced';
    } catch {
      // The Full tier stays exactly as it is.
    }
  };
  const later = 'requestIdleCallback' in window ? requestIdleCallback(() => void enhance(), { timeout: 6000 }) : 0;

  return {
    stop() {
      gone = true;
      clearTimeout(settle);
      if (later) cancelIdleCallback(later);
      shader?.stop();
      mm.revert();
      delete root.dataset['tier'];
    },
  };
}
