import { gsap } from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { remember, restored, type InkJob } from './ink.ts';
import { EASE, TIME, VIEWS } from './tokens.ts';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MotionPathPlugin);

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
  }
}

/**
 * The one scene that holds still while the page moves. It uses CSS sticky, so native scrolling
 * is untouched, and it lasts less than three screen heights.
 */
function journey(wide: boolean) {
  const box = document.querySelector<HTMLElement>('[data-journey]');
  if (!box || !isAhead(box)) return;
  const svg = box.querySelector<SVGSVGElement>('svg')!;
  const route = box.querySelector<SVGPathElement>('.journey__route')!;
  const left = box.querySelector<HTMLElement>('[data-left]')!;
  const pieces = [...box.querySelectorAll<SVGGElement>('[data-piece]')];
  const turns = [...box.querySelectorAll<SVGGElement>('[data-turn]')];
  const at = box.dataset['at']!.split(' ').map(Number);
  const balance = box.dataset['balance']!.split(' ');
  const still = [...pieces, ...turns].map((el) => [el, el.getAttribute('transform')!] as const);
  const stillLeft = left.textContent;

  box.classList.add('is-live');
  const first = route.getPointAtLength(0);
  gsap.set(pieces, { x: first.x, y: first.y });
  gsap.set(turns, { rotation: 0, svgOrigin: '0 0' });
  gsap.set(route, { drawSVG: '0%' });

  let shown = -1;
  const say = (stop: number) => {
    if (stop === shown) return;
    shown = stop;
    left.textContent = balance[stop]!;
  };
  const steps = box.querySelector('.journey__steps')!;
  const LEG = 1;
  const HOLD = 0.7;
  // Counts a piece as gone once it has begun to turn away from the coin.
  const count = (time: number) => say(Math.min(at.length - 1, Math.floor((time + HOLD * 0.8) / (LEG + HOLD))));
  const tl: gsap.core.Timeline = gsap.timeline({
    defaults: { ease: EASE.read },
    scrollTrigger: { trigger: steps, start: wide ? 'top 75%' : 'top 90%', end: wide ? 'bottom 100%' : 'bottom 104%', scrub: TIME.follow, invalidateOnRefresh: true,
      // After a resize or a rotation GSAP moves the map in silence, with no update event. The sum must follow it,
      // or the page would say a whole peso is left beside a finished map.
      onRefresh: (self) => { if (self.animation) count(self.progress * self.animation.duration()); } },
    onUpdate: () => count(tl.time()),
  });
  for (let i = 1; i < at.length; i++) {
    const t = (i - 1) * (LEG + HOLD);
    tl.to(pieces.slice(i - 1), { motionPath: { path: route, start: at[i - 1]!, end: at[i]! }, duration: LEG, ease: 'power1.inOut' }, t);
    tl.to(route, { drawSVG: `0% ${at[i]! * 100}%`, duration: LEG, ease: 'power1.inOut' }, t);
    tl.to(turns[i - 1]!, { rotation: Number(turns[i - 1]!.dataset['turn']), svgOrigin: '0 0', duration: HOLD * 0.7, ease: EASE.paper }, t + LEG);
  }
  // The map is taller than the window it is seen through, so it slides up with the coin.
  const spare = () => Math.min(0, svg.parentElement!.clientHeight - svg.clientHeight - 24);
  tl.to(svg, { y: spare, duration: tl.duration() * 0.72 }, tl.duration() * 0.14);
  count(0);
  return () => {
    box.classList.remove('is-live');
    left.textContent = stillLeft;
    // GSAP clears SVG transforms when it reverts. Put the still map back exactly as it was printed.
    queueMicrotask(() => { for (const [el, transform] of still) el.setAttribute('transform', transform); });
  };
}

/**
 * The one line in the room that lands word by word. It is split only as it lands and put back whole right after,
 * so the text people copy or hear is the text that was printed. SplitText did this too, for 5 KB more.
 */
function land(line: HTMLElement): () => void {
  const whole = [...line.childNodes].map((n) => n.cloneNode(true));
  const words: HTMLElement[] = [];
  const walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walk.nextNode()) texts.push(walk.currentNode as Text);
  for (const text of texts) {
    text.replaceWith(...text.data.split(/(\s+)/).filter(Boolean).map((part) => {
      if (!part.trim()) return part;
      const word = document.createElement('span');
      word.className = 'word';
      word.textContent = part;
      words.push(word);
      return word;
    }));
  }
  const mend = () => line.replaceChildren(...whole);
  const tween = gsap.from(words, { scale: 1.08, duration: TIME.press, ease: EASE.press, stagger: 0.12, immediateRender: false, onComplete: mend });
  return () => { tween.kill(); mend(); };
}

function papers() {
  const sign = document.querySelector('[data-sign]');
  if (sign && isAhead(sign)) gsap.from(sign, { drawSVG: '0%', duration: 1.1, ease: 'power1.inOut', scrollTrigger: { trigger: sign, start: 'top 78%', once: true } });

  const ticks = all('[data-tick]');
  if (ticks[0] && isAhead(ticks[0])) gsap.from(ticks, { drawSVG: '0%', duration: 0.22, ease: EASE.paper, stagger: 0.28, scrollTrigger: { trigger: ticks[0], start: 'top 75%', once: true } });

  const receipt = document.querySelector('[data-receipt]');
  if (receipt && isAhead(receipt)) gsap.from(receipt, { yPercent: -62, ease: EASE.read, scrollTrigger: { trigger: receipt.parentElement, start: 'top 88%', end: 'top 30%', scrub: TIME.follow } });

  // The piece turns from blue to black where it was torn off.
  for (const piece of all('[data-slide]')) if (isAhead(piece)) gsap.from(piece, { scaleX: 0, transformOrigin: '100% 50%', ease: EASE.paper, duration: TIME.slide, scrollTrigger: { trigger: piece, start: 'top 80%', once: true } });

  // Words and stamps are pressed into place, never hidden first. On a slow phone a late frame must not
  // leave a blank where an acquittal belongs, so nothing here touches opacity and nothing is set early.
  const line = document.querySelector<HTMLElement>('[data-words]');
  let settle = () => {};
  if (line && isAhead(line)) ScrollTrigger.create({ trigger: line, start: 'top 72%', once: true, onEnter: () => { settle = land(line); } });

  for (const stamp of all('[data-docket] .stamp')) if (isAhead(stamp)) gsap.from(stamp, { immediateRender: false, scale: 1.08, duration: TIME.press, ease: EASE.press, clearProps: 'transform', scrollTrigger: { trigger: stamp, start: 'top 92%', once: true } });
  return () => settle();
}

export function start() {
  const root = document.documentElement;
  const jobs: InkJob[] = [];
  let shader: { stop: () => void } | null = null;
  const mm = gsap.matchMedia();
  let gone = false;
  let settle = 0;
  let later = 0;
  // Everything is in place. Only now does the room say so, and only now may the heavier ink follow.
  const ready = () => {
    if (root.dataset['tier']) return;
    root.dataset['tier'] = 'full';
    // Pictures and fonts can still move the page a little after load.
    settle = window.setTimeout(() => ScrollTrigger.refresh(), 800);
    if ('requestIdleCallback' in window) later = requestIdleCallback(() => void enhance(), { timeout: 6000 });
  };
  mm.add({ narrow: VIEWS.narrow, wide: VIEWS.wide }, (context) => {
    jobs.length = 0;
    // The journey changes the page height, so it goes first and the other scenes measure after it.
    const undo = [journey(context.conditions?.['wide'] === true)];
    // One scene at a time. On a slow phone all of them at once would hold up a touch for a fifth of a second.
    const rest = [() => void undo.push(papers()), () => inkReturns(jobs), () => ScrollTrigger.sort()];
    let turn = 0;
    const next = () => {
      const scene = rest.shift();
      if (!scene) return ready();
      context.add(scene);
      turn = window.setTimeout(next);
    };
    turn = window.setTimeout(next);
    return () => {
      clearTimeout(turn);
      for (const j of jobs) { j.onDone?.(); j.figure.querySelector('.ink__full')?.removeAttribute('mask'); }
      for (const u of undo) u?.();
    };
  });

  const enhance = async () => {
    try {
      const { shaderFor, capable } = await import('./ink-shader.ts');
      if (gone || !capable()) return;
      shader = shaderFor(jobs, () => { root.dataset['tier'] = 'enhanced'; });
    } catch {
      // The Full tier stays exactly as it is.
    }
  };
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
