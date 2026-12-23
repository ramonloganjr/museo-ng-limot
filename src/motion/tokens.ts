/** Quick to answer, slow to settle. No bounce, no elastic. The CSS half of this is --ease, --fast, and --calm in tokens.css. */
export const EASE = {
  /** Anything that arrives: starts at once, glides to a stop. */
  paper: 'power3.out',
  /** A status or a word settling into its place. */
  press: 'power2.out',
  /** A wall giving way: slow, then all at once. */
  fall: 'power3.in',
  /** Tied to reading, so the hand on the screen is the ease. */
  read: 'none',
} as const;
export const TIME = { press: 0.28, slide: 0.6, follow: 0.35 } as const;
/** The two layouts that need different motion. Reduced motion gets none at all. */
export const VIEWS = { narrow: '(max-width: 59.99rem) and (prefers-reduced-motion: no-preference)', wide: '(min-width: 60rem) and (prefers-reduced-motion: no-preference)' } as const;
