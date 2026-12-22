/**
 * Enhanced tier. The same ink return, painted as ink soaking into paper grain.
 * One small canvas exists at a time, it draws only when something changed, and it gives up
 * for good when the phone cannot hold 45 frames a second.
 */
import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';
import type { InkJob } from './ink.ts';

const vertex = `attribute vec2 position;attribute vec2 uv;varying vec2 v;void main(){v=uv;gl_Position=vec4(position,0.,1.);}`;
const fragment = `precision mediump float;varying vec2 v;uniform sampler2D art;uniform float ink;uniform vec3 color;uniform vec2 size;
float h(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.5);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=v*size;
  float fibre=n(p*vec2(.05,.5))*.45+n(p*.35)*.35+n(p*.02)*.2;
  float front=(1.-v.y)*.62+v.x*.18+fibre*.42;
  float edge=ink*1.32-front;
  float soaked=smoothstep(-.05,.07,edge);
  float wet=smoothstep(.16,.0,abs(edge-.03))*step(.001,ink)*step(ink,.995);
  float line=texture2D(art,v).a;
  float a=line*mix(.24,1.,soaked)*mix(1.,.82+.36*fibre,soaked);
  a=clamp(a+line*wet*.25,0.,1.);
  gl_FragColor=vec4(color*a,a);
}`;

export function capable(): boolean {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (n.connection?.saveData || (n.deviceMemory !== undefined && n.deviceMemory < 4) || n.hardwareConcurrency < 4) return false;
  const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: !document.documentElement.hasAttribute('data-force-shader') });
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return gl !== null;
}

const SLOWEST = 1000 / 45;

export function shaderFor(jobs: InkJob[]): { stop: () => void } | null {
  let live: { job: InkJob; end: () => void } | null = null;
  let givenUp = false;

  async function take(job: InkJob) {
    const svg = job.figure.querySelector('svg')!;
    const box = svg.viewBox.baseVal;
    const ratio = Math.min(devicePixelRatio, 1.75);
    const w = svg.clientWidth;
    const height = svg.clientHeight;
    const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" width="${Math.round(w * ratio)}" height="${Math.round(height * ratio)}" color="#000">${svg.querySelector(`#art-${job.id}`)!.innerHTML}</svg>`;
    const image = new Image();
    image.src = `data:image/svg+xml,${encodeURIComponent(source)}`;
    await image.decode();
    if (givenUp || job.done || live) return;

    const renderer = new Renderer({ width: w, height, dpr: ratio, alpha: true, premultipliedAlpha: true, depth: false });
    const { gl } = renderer;
    const rgb = getComputedStyle(svg).color.match(/[\d.]+/g)!.map((n) => Number(n) / 255);
    const program = new Program(gl, {
      vertex, fragment, transparent: true, depthTest: false,
      uniforms: { art: { value: new Texture(gl, { image, generateMipmaps: false, premultiplyAlpha: true }) }, ink: { value: job.amount }, color: { value: rgb.slice(0, 3) }, size: { value: [w, height] } },
    });
    const scene = new Mesh(gl, { geometry: new Triangle(gl), program });
    const canvas = gl.canvas as HTMLCanvasElement;
    canvas.className = 'ink__canvas';
    canvas.setAttribute('aria-hidden', 'true');

    let queued = 0;
    let last = 0;
    let slow = 0;
    const draw = (now: number) => {
      queued = 0;
      // Only back-to-back frames say anything about speed. A pause in reading does not.
      const gap = now - last;
      last = now;
      if (gap < 250) slow = gap > SLOWEST ? slow + 1 : Math.max(0, slow - 1);
      renderer.render({ scene });
      if (slow > 24) { givenUp = true; end(); }
    };
    const end = () => {
      if (live?.job !== job) return;
      cancelAnimationFrame(queued);
      live = null;
      job.figure.classList.remove('is-shaded');
      canvas.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      if (!job.done) job.useMask();
      job.onDone = null;
    };
    live = { job, end };
    job.onDone = end;
    job.paint = (amount) => {
      program.uniforms['ink']!.value = amount;
      if (!queued && !document.hidden) queued = requestAnimationFrame(draw);
    };
    // A drawing can be wider than its frame and centred in it, so the canvas follows the drawing.
    const at = svg.getBoundingClientRect();
    const frame = job.figure.getBoundingClientRect();
    canvas.style.left = `${at.left - frame.left}px`;
    canvas.style.top = `${at.top - frame.top}px`;
    svg.after(canvas);
    job.figure.classList.add('is-shaded');
    renderer.render({ scene });
  }

  const near = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const job = jobs.find((j) => j.figure === e.target);
      if (!job || job.done || givenUp) continue;
      if (e.isIntersecting && !live) take(job).catch(() => { givenUp = true; });
      else if (!e.isIntersecting && live?.job === job) live.end();
    }
  }, { rootMargin: '40% 0px' });
  const waiting = jobs.filter((j) => !j.done && j.amount === 0);
  if (waiting.length === 0) return null;
  for (const j of waiting) near.observe(j.figure);
  return { stop() { givenUp = true; near.disconnect(); live?.end(); } };
}
