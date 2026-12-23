/**
 * Enhanced tier. The same ink return, painted as ink soaking into paper grain.
 * All graphics work happens in a worker, so the page never waits for it. One small canvas exists
 * at a time, it draws only when something changed, and it gives up for good when the phone
 * cannot hold 45 frames a second. Until it is ready, the ordinary ink is on screen.
 */
import type { InkJob } from './ink.ts';
import type { FromWorker, ToWorker } from './ink-worker.ts';

export function capable(): boolean {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (n.connection?.saveData || (n.deviceMemory !== undefined && n.deviceMemory < 4) || n.hardwareConcurrency < 4) return false;
  return 'Worker' in window && 'createImageBitmap' in window && 'transferControlToOffscreen' in HTMLCanvasElement.prototype;
}

const SLOWEST = 1000 / 45;
type Live = { job: InkJob; ready: () => void; drawn: () => void; end: () => void };

export function shaderFor(jobs: InkJob[], awake: () => void): { stop: () => void } | null {
  const waiting = jobs.filter((j) => !j.done && j.amount === 0);
  if (waiting.length === 0) return null;
  let live: Live | null = null;
  let givenUp = false;
  const worker = new Worker(new URL('./ink-worker.ts', import.meta.url), { type: 'module' });
  const send = (m: ToWorker, move: Transferable[] = []) => worker.postMessage(m, move);

  async function take(job: InkJob) {
    const svg = job.figure.querySelector('svg')!;
    const box = svg.viewBox.baseVal;
    const ratio = Math.min(devicePixelRatio, 1.75);
    const width = svg.clientWidth;
    const height = svg.clientHeight;
    const canvas = document.createElement('canvas');
    let queued = 0;
    let last = 0;
    let slow = 0;
    let want = 0;
    let sent = 0;
    let missed = false;
    const post = () => { sent = performance.now(); missed = false; send({ type: 'ink', id: job.id, amount: want }); };
    const frame = (now: number) => {
      queued = 0;
      // Only back-to-back frames say anything about speed. A pause in reading does not.
      const gap = now - last;
      last = now;
      const late = sent > 0 && performance.now() - sent > SLOWEST;
      if (gap < 250) slow = gap > SLOWEST || late ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 24) return giveUp();
      // One picture at a time. If the last one is still being painted, only the newest amount is kept.
      if (sent > 0) missed = true;
      else post();
    };
    const me: Live = {
      job,
      ready() {
        // A drawing the reader can already see inking is left as it is.
        if (job.done || job.amount > 0) return me.end();
        // A drawing can be wider than its frame and centred in it, so the canvas follows the drawing.
        const at = svg.getBoundingClientRect();
        const around = job.figure.getBoundingClientRect();
        canvas.className = 'ink__canvas';
        canvas.setAttribute('aria-hidden', 'true');
        Object.assign(canvas.style, { width: `${width}px`, height: `${height}px`, left: `${at.left - around.left}px`, top: `${at.top - around.top}px` });
        svg.after(canvas);
        job.figure.classList.add('is-shaded');
        job.paint = (amount) => {
          want = amount;
          if (!queued && !document.hidden) queued = requestAnimationFrame(frame);
        };
      },
      drawn() {
        sent = 0;
        if (missed) post();
      },
      end() {
        if (live !== me) return;
        live = null;
        cancelAnimationFrame(queued);
        job.figure.classList.remove('is-shaded');
        canvas.remove();
        job.onDone = null;
        send({ type: 'end', id: job.id });
        if (!job.done) job.useMask();
      },
    };
    live = me;
    job.onDone = me.end;

    const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.x} ${box.y} ${box.width} ${box.height}" width="${Math.round(width * ratio)}" height="${Math.round(height * ratio)}" color="#000">${svg.querySelector(`#art-${job.id}`)!.innerHTML}</svg>`;
    const picture = new Image();
    picture.src = `data:image/svg+xml,${encodeURIComponent(source)}`;
    await picture.decode();
    const image = await createImageBitmap(picture);
    if (live !== me) return image.close();
    const color = getComputedStyle(svg).color.match(/[\d.]+/g)!.slice(0, 3).map((n) => Number(n) / 255);
    const screen = canvas.transferControlToOffscreen();
    send({ type: 'begin', id: job.id, canvas: screen, image, width, height, ratio, color }, [screen, image]);
  }

  const near = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const job = jobs.find((j) => j.figure === e.target);
      if (!job || job.done || givenUp) continue;
      if (e.isIntersecting && !live) take(job).catch(giveUp);
      else if (!e.isIntersecting && live?.job === job) live.end();
    }
  }, { rootMargin: '40% 0px' });
  function giveUp() {
    if (givenUp) return;
    givenUp = true;
    near.disconnect();
    live?.end();
    worker.terminate();
  }
  worker.onerror = giveUp;
  worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
    if (givenUp) return;
    if (data.type === 'awake') {
      if (!data.ok) return giveUp();
      awake();
      for (const j of waiting) near.observe(j.figure);
    } else if (live?.job.id === data.id) live[data.type]();
  };
  // The worker was given its ink in the old colour. The mask takes over, because it always has the colour of the page.
  addEventListener('museo:theme', () => live?.end());
  send({ type: 'wake', force: document.documentElement.hasAttribute('data-force-shader') });
  return { stop: giveUp };
}
