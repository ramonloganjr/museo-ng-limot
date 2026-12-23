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
const themes = ['light', 'dark', 'deep'] as const;
const grounds = ['canvas', 'fill', 'fill-2', 'raised', 'tint'];

describe('the palette', () => {
  for (const theme of themes) {
    it(`keeps text and links readable on every ground in the ${theme} theme`, () => {
      for (const ink of ['ink', 'ink-2', 'link']) for (const ground of grounds) expect(contrast(token(ink, theme), token(ground, theme)), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5);
    });
    it(`draws outlines that can be seen in the ${theme} theme`, () => {
      for (const ground of ['canvas', 'fill', 'fill-2', 'raised']) expect(contrast(token('edge', theme), token(ground, theme)), `edge on ${ground}`).toBeGreaterThanOrEqual(3);
    });
  }
  it('keeps white readable on buttons and on water', () => {
    for (const theme of ['light', 'dark'] as const) for (const ground of ['accent', 'accent-2']) expect(contrast('#ffffff', token(ground, theme)), `${ground}, ${theme}`).toBeGreaterThanOrEqual(4.5);
    for (const depth of [1, 2, 3, 4, 5]) expect(contrast('#ffffff', token(`water-${depth}`)), `water ${depth}`).toBeGreaterThanOrEqual(4.5);
  });
  it('makes a button stand out from what it lies on', () => {
    for (const theme of ['light', 'dark'] as const) for (const ground of ['canvas', 'fill', 'raised']) expect(contrast(token('accent', theme), token(ground, theme)), `accent on ${ground}, ${theme}`).toBeGreaterThanOrEqual(3);
  });
  it('prints the sample warning in white on a red that nobody can miss', () => {
    expect(contrast('#ffffff', token('warn'))).toBeGreaterThanOrEqual(5.5);
    // One red for both schemes. It has to stand out from the page behind it in each of them.
    for (const theme of ['light', 'dark'] as const) {
      expect(token('warn', theme)).toBe(token('warn'));
      expect(contrast(token('warn'), token('canvas', theme)), theme).toBeGreaterThanOrEqual(3);
    }
  });
  it('keeps the note about old dates and form errors readable', () => {
    for (const theme of ['light', 'dark'] as const) {
      for (const ground of ['caution-tint', 'canvas', 'fill']) expect(contrast(token('caution', theme), token(ground, theme)), `caution on ${ground}, ${theme}`).toBeGreaterThanOrEqual(4.5);
      for (const ground of ['canvas', 'fill', 'fill-2', 'raised']) expect(contrast(token('alert', theme), token(ground, theme)), `alert on ${ground}, ${theme}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
