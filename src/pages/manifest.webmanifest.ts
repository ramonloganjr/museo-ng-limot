import type { APIRoute } from 'astro';
import { token } from '../styles/palette.ts';
export const GET: APIRoute = () => new Response(JSON.stringify({
  name: 'Museo ng Limot', short_name: 'Museo', lang: 'fil', start_url: '/', scope: '/', display: 'browser',
  description: 'Museo ng dokumentadong korapsyon sa Pilipinas.', background_color: token('canvas'), theme_color: token('canvas'),
  icons: [{ src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' }, ...[192, 512].map((s) => ({ src: `/icon-${s}.png`, type: 'image/png', sizes: `${s}x${s}` })), { src: '/icon-maskable-512.png', type: 'image/png', sizes: '512x512', purpose: 'maskable' }],
}));
