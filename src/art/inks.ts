/**
 * Drawings take their colours from the page, so one drawing works in light and dark.
 * A share card has no stylesheet, so it swaps these for fixed colours before drawing.
 */
export const BOX_PAPER = 'var(--raised)';
export const BOX_INK = 'var(--link)';
export const withInks = (art: string, paper: string, ink: string): string => art.replaceAll(BOX_PAPER, paper).replaceAll(BOX_INK, ink);
