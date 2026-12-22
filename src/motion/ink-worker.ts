/**
 * Paints the ink, away from the page. Waking the graphics chip and compiling the shader can take
 * a third of a second even on a fast laptop, and the page must never wait for that.
 */
import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';

export type ToWorker =
  | { type: 'wake'; force: boolean }
  | { type: 'begin'; id: string; canvas: OffscreenCanvas; image: ImageBitmap; width: number; height: number; ratio: number; color: number[] }
  | { type: 'ink'; id: string; amount: number }
  | { type: 'end'; id: string };
export type FromWorker = { type: 'awake'; ok: boolean } | { type: 'ready' | 'drawn'; id: string };

const vertex = `attribute vec2 position;attribute vec2 uv;varying vec2 v;void main(){v=uv;gl_Position=vec4(position,0.,1.);}`;
// The drawing arrives with its first row at the top, so it is read upside down (1.-v.y).
const fragment = `precision mediump float;varying vec2 v;uniform sampler2D art;uniform float ink;uniform vec3 color;uniform vec2 size;
float h(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.5);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=v*size;
  float fibre=n(p*vec2(.05,.5))*.45+n(p*.35)*.35+n(p*.02)*.2;
  float front=(1.-v.y)*.62+v.x*.18+fibre*.42;
  float edge=ink*1.32-front;
  float soaked=smoothstep(-.05,.07,edge);
  float wet=smoothstep(.16,.0,abs(edge-.03))*step(.001,ink)*step(ink,.995);
  float line=texture2D(art,vec2(v.x,1.-v.y)).a;
  float a=line*mix(.24,1.,soaked)*mix(1.,.82+.36*fibre,soaked);
  a=clamp(a+line*wet*.25,0.,1.);
  gl_FragColor=vec4(color*a,a);
}`;

const scope = self as unknown as { postMessage: (m: FromWorker) => void; onmessage: ((e: MessageEvent<ToWorker>) => void) | null };
const live = new Map<string, { draw: (amount: number) => void; end: () => void }>();

function wake(force: boolean): boolean {
  const gl = new OffscreenCanvas(1, 1).getContext('webgl', { failIfMajorPerformanceCaveat: !force });
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return gl !== null;
}

function begin(m: Extract<ToWorker, { type: 'begin' }>) {
  const renderer = new Renderer({ canvas: m.canvas as unknown as HTMLCanvasElement, width: m.width, height: m.height, dpr: m.ratio, alpha: true, premultipliedAlpha: true, depth: false });
  const { gl } = renderer;
  const art = new Texture(gl, { image: m.image as unknown as HTMLImageElement, generateMipmaps: false, flipY: false });
  const program = new Program(gl, {
    vertex, fragment, transparent: true, depthTest: false,
    uniforms: { art: { value: art }, ink: { value: 0 }, color: { value: m.color }, size: { value: [m.width, m.height] } },
  });
  const scene = new Mesh(gl, { geometry: new Triangle(gl), program });
  const draw = (amount: number) => {
    program.uniforms['ink']!.value = amount;
    renderer.render({ scene });
  };
  draw(0);
  live.set(m.id, { draw, end: () => { gl.getExtension('WEBGL_lose_context')?.loseContext(); m.image.close(); } });
}

scope.onmessage = ({ data }) => {
  if (data.type === 'wake') scope.postMessage({ type: 'awake', ok: wake(data.force) });
  else if (data.type === 'begin') { begin(data); scope.postMessage({ type: 'ready', id: data.id }); }
  else if (data.type === 'ink') { live.get(data.id)?.draw(data.amount); scope.postMessage({ type: 'drawn', id: data.id }); }
  else { live.get(data.id)?.end(); live.delete(data.id); }
};
