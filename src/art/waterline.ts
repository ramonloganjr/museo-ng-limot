/** The top edge of the water, drawn from how loud each part of the recording is. Louder is higher. */
export const LINE = [1600, 200] as const;
export function waterline(levels: readonly number[], closed = true): string {
  const [w, h] = LINE;
  const step = w / (levels.length - 1);
  const y = (l: number) => Math.round((h - 14 - (l / 100) * (h - 34)) * 10) / 10;
  let d = `M0 ${y(levels[0]!)}`;
  // Each point is passed at its middle, so the line stays smooth without rising above the loudest part.
  for (let i = 1; i < levels.length; i++) {
    const [x0, x1] = [(i - 1) * step, i * step];
    const mid = Math.round(((x0 + x1) / 2) * 10) / 10;
    d += `C${mid} ${y(levels[i - 1]!)} ${mid} ${y(levels[i]!)} ${Math.round(x1 * 10) / 10} ${y(levels[i]!)}`;
  }
  return closed ? `${d}V${h}H0Z` : d;
}
