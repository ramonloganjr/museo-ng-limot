/** Draws one share card per message, off the main thread. */
import { writeFileSync } from 'node:fs';
import { parentPort } from 'node:worker_threads';
import { Resvg } from '@resvg/resvg-js';
parentPort.on('message', ({ svg, file, options }) => {
  writeFileSync(file, new Resvg(svg, options).render().asPng());
  parentPort.postMessage(file);
});
