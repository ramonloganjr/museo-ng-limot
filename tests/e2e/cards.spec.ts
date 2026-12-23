import sharp from 'sharp';
import { token } from '../../src/styles/palette.ts';
import { expect, PAGES, test } from './helpers.ts';

test('every page has a 1200 by 630 card, labelled when its records are samples', async ({ request }) => {
  const cards = new Map<string, { path: string; alt: string }>();
  for (const path of PAGES) {
    const html = await (await request.get(path)).text();
    const get = (p: string) => new RegExp(`property="${p}" content="([^"]*)"`).exec(html)?.[1];
    const image = get('og:image')!;
    expect(image, path).toMatch(/^https:\/\//);
    expect(get('og:title'), path).toBeTruthy();
    cards.set(new URL(image).pathname, { path, alt: get('og:image:alt')! });
  }
  for (const [card, { path, alt }] of cards) {
    const res = await request.get(card);
    expect(res.headers()['content-type'], card).toBe('image/png');
    const img = sharp(await res.body());
    const { width, height } = await img.metadata();
    expect([width, height], card).toEqual([1200, 630]);
    const corner = await img.extract({ left: 6, top: 6, width: 1, height: 1 }).removeAlpha().raw().toBuffer();
    const band = `#${corner.toString('hex')}` === token('warn');
    // Memos and general excuses hold no records, and the audits are real ones.
    const plain = /\/(metodo|palusot-bingo|bayan)\.png$/.test(card);
    expect(band, `${card} sample band`).toBe(!plain);
    if (!plain) expect(alt, path).toContain('SAMPLE DATA');
    if (/\/bayan\.png$/.test(card)) expect(alt, path).not.toContain('SAMPLE DATA');
  }
});
