import { describe, expect, it } from 'vitest';
import { token } from '../../src/styles/palette.ts';

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [dark, bright] = [light(a), light(b)].sort((x, y) => x - y);
  return (bright! + 0.05) / (dark! + 0.05);
};
const themes = { light: ':root {', dark: '(prefers-color-scheme: dark)', 'deep blue': '.on-deep {' };
const grounds = ['canvas', 'fill', 'fill-2', 'tint'];

describe('the palette', () => {
  for (const [name, rule] of Object.entries(themes)) {
    it(`keeps text and links readable on every ground in the ${name} theme`, () => {
      for (const ink of ['ink', 'ink-2', 'link']) for (const ground of grounds) expect(contrast(token(ink, rule), token(ground, rule)), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5);
    });
    it(`draws outlines that can be seen in the ${name} theme`, () => {
      for (const ground of ['canvas', 'fill', 'fill-2']) expect(contrast(token('edge', rule), token(ground, rule)), `edge on ${ground}`).toBeGreaterThanOrEqual(3);
    });
  }
  it('keeps white readable on buttons and on water', () => {
    for (const rule of [themes.light, themes.dark]) for (const ground of ['accent', 'accent-2']) expect(contrast('#ffffff', token(ground, rule)), ground).toBeGreaterThanOrEqual(4.5);
    for (const depth of [1, 2, 3, 4, 5]) expect(contrast('#ffffff', token(`water-${depth}`)), `water ${depth}`).toBeGreaterThanOrEqual(4.5);
  });
  it('keeps the sample label and form errors readable', () => {
    for (const rule of [themes.light, themes.dark]) {
      expect(contrast(token('caution', rule), token('caution-tint', rule))).toBeGreaterThanOrEqual(4.5);
      for (const ground of ['canvas', 'fill']) expect(contrast(token('alert', rule), token(ground, rule)), `alert on ${ground}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
