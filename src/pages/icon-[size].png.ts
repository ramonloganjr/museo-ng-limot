import type { APIRoute } from 'astro';
import { Resvg } from '@resvg/resvg-js';
import { official, tileIcon } from '../art/logo.ts';
/** 180 is for the iPhone home screen, which does not read an SVG icon and paints clear areas black. `maskable` is for Android, which cuts icons to a circle. */
const ICON: Record<string, { svg: string; size: number }> = {
  180: { svg: tileIcon(180, 0.72), size: 180 },
  192: { svg: official('icon'), size: 192 },
  512: { svg: official('icon'), size: 512 },
  'maskable-512': { svg: tileIcon(512, 0.56), size: 512 },
};
export const getStaticPaths = () => Object.keys(ICON).map((size) => ({ params: { size } }));
export const GET: APIRoute = ({ params }) => {
  const { svg, size } = ICON[params['size']!]!;
  return new Response(new Uint8Array(new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()));
};
