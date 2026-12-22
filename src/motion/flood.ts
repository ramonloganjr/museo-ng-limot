/**
 * Ikaw ang Engineer: the river moves from the page just left to the page just opened, so the water always
 * carries the last choice into this one. The finished picture is already printed, and this only plays the way there.
 */
import { gsap } from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import { cracked, fallen, level, steel, wall, water, type Scene } from '../art/flood.ts';
import type { Motion } from './boot.ts';
import { EASE } from './tokens.ts';

gsap.registerPlugin(MorphSVGPlugin);

const read = (svg: SVGSVGElement): Scene => ({
  wall: Number(svg.dataset['wall']), river: Number(svg.dataset['river']), village: Number(svg.dataset['village']),
  steel: svg.dataset['steel'] as Scene['steel'], broken: svg.hasAttribute('data-broken'),
});
const openPage = () => document.querySelector<HTMLElement>('.leaf:target') ?? document.querySelector<HTMLElement>('.leaf')!;

function play(svg: SVGSVGElement, from: Scene): () => void {
  const to = read(svg);
  const water_ = svg.querySelector<SVGPathElement>('[data-water]')!;
  const wall_ = svg.querySelector<SVGPathElement>('[data-wall-shape]')!;
  const steel_ = svg.querySelector<SVGPathElement>('[data-steel-shape]')!;
  const printed = [water_, wall_, steel_].map((e) => e.getAttribute('d')!);
  const now = { wall: Math.min(from.wall, to.wall), river: level(from.river), village: 0 };
  let gone = false;
  const draw = () => {
    water_.setAttribute('d', water(now.river, now.village, now.wall, gone));
    if (!gone) { wall_.setAttribute('d', wall(now.wall)); steel_.setAttribute('d', steel(now.wall, to.steel)); }
  };
  const finish = () => [water_, wall_, steel_].forEach((e, i) => e.setAttribute('d', printed[i]!));
  draw();
  const line = gsap.timeline({ onUpdate: draw, onComplete: finish, defaults: { ease: EASE.paper } });
  if (to.wall > now.wall) line.to(now, { wall: to.wall, duration: 0.9 });
  if (to.river > 0) {
    // Water rises at a steady rate. Only the wall ever moves suddenly.
    line.to(now, { river: to.river, duration: 2, ease: EASE.read });
    if (to.broken) {
      line.call(() => { gone = true; steel_.setAttribute('d', ''); wall_.setAttribute('d', cracked(to.wall)); }, undefined, '-=.45');
      line.to(wall_, { morphSVG: { shape: fallen(to.wall), shapeIndex: [0, 0] }, duration: 0.5, ease: EASE.press });
      line.to(now, { village: to.village, duration: 1.3 }, '<.2');
    } else if (to.village > 0) line.to(now, { village: to.village, duration: 1.4, ease: EASE.read }, '-=.3');
  }
  return () => { line.kill(); finish(); };
}

export function start(): Motion {
  document.documentElement.dataset['tier'] = 'full';
  const sceneOf = (page: HTMLElement) => page.querySelector<SVGSVGElement>('.flood')!;
  let last = read(sceneOf(openPage()));
  let settle = () => {};
  const turn = () => {
    settle();
    const svg = sceneOf(openPage());
    // Starting again resets the river without a show. The flood is not run backwards.
    const back = read(svg).wall < last.wall;
    settle = back ? () => {} : play(svg, last);
    last = read(svg);
  };
  addEventListener('hashchange', turn);
  return { stop: () => { removeEventListener('hashchange', turn); settle(); delete document.documentElement.dataset['tier']; } };
}
