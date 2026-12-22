/** Paper, ink, and rubber stamps: dry, weighted, a little imperfect. No bounce, no elastic. */
export const EASE = {
  /** Paper sliding on a desk: starts at once, drags to a stop. */
  paper: 'power3.out',
  /** A stamp coming down: slow lift, hard landing. */
  press: 'power4.in',
  /** Tied to reading, so the hand on the screen is the ease. */
  read: 'none',
} as const;
export const TIME = { press: 0.16, tear: 0.35, slide: 0.5, follow: 0.35 } as const;
/** The two layouts that need different motion. Reduced motion gets none at all. */
export const VIEWS = { narrow: '(max-width: 59.99rem) and (prefers-reduced-motion: no-preference)', wide: '(min-width: 60rem) and (prefers-reduced-motion: no-preference)' } as const;
