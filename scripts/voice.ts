/**
 * npm run voice -- <id>
 * Measures content/voices/<id>.mp3 and writes its length, hash, and loudness into content/voices/<id>.json.
 * Decoding is done by the test browser that is already installed, so an editor needs no audio software.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { sha256 } from '../src/data/hash.ts';

const ids = process.argv.slice(2);
if (!ids.length) throw new Error('Say which recording: npm run voice -- <id>');
const browser = await chromium.launch();
const page = await browser.newPage();
for (const id of ids) {
  const [mp3, json] = [join('content/voices', `${id}.mp3`), join('content/voices', `${id}.json`)];
  if (!existsSync(mp3) || !existsSync(json)) throw new Error(`Both ${mp3} and ${json} must exist first`);
  const bytes = readFileSync(mp3);
  const measured = await page.evaluate(async (base64) => {
    const data = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const sound = await new OfflineAudioContext(1, 1, 44_100).decodeAudioData(data.buffer);
    const wave = sound.getChannelData(0);
    const step = wave.length / 160;
    const loud = Array.from({ length: 160 }, (_, i) => {
      let sum = 0;
      const [from, to] = [Math.floor(i * step), Math.floor((i + 1) * step)];
      for (let j = from; j < to; j++) sum += wave[j]! ** 2;
      return Math.sqrt(sum / Math.max(1, to - from));
    });
    return { seconds: sound.duration, loud };
  }, bytes.toString('base64'));
  const most = Math.max(...measured.loud);
  if (!(most > 0)) throw new Error(`${mp3} is silent`);
  const record = JSON.parse(readFileSync(json, 'utf8')) as Record<string, unknown>;
  // A square root brings quiet speech up to where the eye can see it.
  Object.assign(record, { seconds: Math.round(measured.seconds * 10) / 10, sha256: sha256(bytes), levels: measured.loud.map((l) => Math.round(Math.sqrt(l / most) * 100)) });
  writeFileSync(json, `${JSON.stringify(record, null, 2).replace(/"levels": \[[\s\d,]+\]/, (m) => m.replace(/\s+/g, ' ').replace('[ ', '[').replace(' ]', ']'))}\n`);
  console.log(`${id}: ${record['seconds']} seconds, ${(bytes.length / 1024).toFixed(0)} KB. Its approvals must be given again.`);
}
await browser.close();
