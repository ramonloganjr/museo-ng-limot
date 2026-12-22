/** One building per 20 by 20 square. Dashed, because none of them exists. Placeholder drawings: see docs/art-briefs.md */
const DASH = 'stroke-dasharray="1.7 1.3"';
export const BUILDING: Record<string, string> = {
  'silid-aralan': `<path d="M2.500 17.500V8.500L10 4l7.500 4.500v9z" ${DASH}/><path d="M8.300 17.500v-5h3.400v5M4.800 10.800h2M13.200 10.800h2"/>`,
  'health-center': `<path d="M2.500 17.500v-11h15v11z" ${DASH}/><path d="M10 9v6M7 12h6"/>`,
  poso: `<path d="M4 17.500h12M8 17.500V6h3v11.500" ${DASH}/><path d="M11 7l5.500-2.500M8 9.500H4.500V12"/>`,
};
export const SQUARE = 20;
export const ACROSS = 16;

/** Full rows as one rectangle of the pattern, then the part row. Two shapes draw any number of buildings. */
export function block(count: number): { box: string; full: number; part: number; rows: number } {
  const full = Math.floor(count / ACROSS);
  const part = count % ACROSS;
  const rows = full + (part ? 1 : 0);
  return { box: `0 0 ${ACROSS * SQUARE} ${Math.max(1, rows) * SQUARE}`, full: full * SQUARE, part: part * SQUARE, rows };
}
