import type { APIRoute } from 'astro';
export const GET: APIRoute = () => new Response(JSON.stringify({
  name: 'Museo ng Limot', short_name: 'Museo', lang: 'fil', start_url: '/', scope: '/', display: 'browser',
  description: 'Museo ng dokumentadong korapsyon sa Pilipinas.', background_color: '#f7f8f5', theme_color: '#f7f8f5',
  icons: [{ src: '/icon.svg', type: 'image/svg+xml', sizes: 'any' }, ...[192, 512].map((s) => ({ src: `/icon-${s}.png`, type: 'image/png', sizes: `${s}x${s}`, purpose: 'any maskable' }))],
}));
