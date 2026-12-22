/** Draws one share card per message, off the main thread. */
import { renameSync, writeFileSync } from 'node:fs';
import { parentPort } from 'node:worker_threads';
import { Resvg } from '@resvg/resvg-js';
parentPort.on('message', ({ svg, file, options }) => {
  // Written beside its final name first, so a build running at the same time never reads half a picture.
  writeFileSync(`${file}.${process.pid}`, new Resvg(svg, options).render().asPng());
  renameSync(`${file}.${process.pid}`, file);
  parentPort.postMessage(file);
});
