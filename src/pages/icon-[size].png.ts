import type { APIRoute } from 'astro';
import { Resvg } from '@resvg/resvg-js';
import { iconSvg } from '../art/icon.ts';
export const getStaticPaths = () => ['180', '192', '512'].map((size) => ({ params: { size } }));
/** Phones crop these to a circle, so the coin sits inside the safe zone. 180 is for the iPhone home screen, which does not read an SVG icon. */
export const GET: APIRoute = ({ params }) => new Response(new Uint8Array(new Resvg(iconSvg(Number(params['size']), true)).render().asPng()));
