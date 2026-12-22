/** Renders the three design directions to PNG boards. Design record only; not part of the site build. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { engraving, wedges } from '../src/art/coin.ts';

const b64 = (p: string) => readFileSync(`node_modules/${p}`).toString('base64');
const fonts = `
@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${b64('@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2')});font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${b64('@fontsource-variable/archivo/files/archivo-latin-ext-standard-normal.woff2')});font-weight:100 900;font-stretch:62% 125%;unicode-range:U+20B1}
@font-face{font-family:Courier Prime;src:url(data:font/woff2;base64,${b64('@fontsource/courier-prime/files/courier-prime-latin-400-normal.woff2')})}
@font-face{font-family:Courier Prime;src:url(data:font/woff2;base64,${b64('@fontsource-variable/archivo/files/archivo-latin-ext-standard-normal.woff2')});unicode-range:U+20B1}`;
const base = `${fonts}
*{box-sizing:border-box;margin:0}body{background:#F7F8F5;color:#17203D;font:400 17px/1.5 Archivo;overflow-x:hidden}
.x{font-stretch:62%;font-weight:800;line-height:.92;letter-spacing:-.01em}.m{font-family:Courier Prime;font-size:15px;line-height:1.35}
.w{font-stretch:112%;font-size:13px;font-weight:600}a{color:#2B4BA0}.s{border:2px solid #9E1B1B;color:#9E1B1B;padding:.1em .5em;font-stretch:75%;font-weight:700;display:inline-block}
.sample{background:#17203D;color:#F7F8F5;font-size:13px;font-weight:600;padding:5px 14px}`;
const W = wedges([0.05, 0.19, 0.1, 0.1, 0.45, 0.11], 0.62 , 7);
const coin = (cls: string, fade = '.26') => `<svg class="${cls}" viewBox="-104 -104 208 208"><defs><g id="e">${engraving()}</g><clipPath id="k"><path d="${W[5]!.d}"/></clipPath></defs><use href="#e" opacity="${fade}"/><g clip-path="url(#k)"><use href="#e"/><use href="#e"/></g></svg>`;

const pages: Record<string, string> = {
  // A. Aparador: a filing drawer.
  'a-lobby': `<style>
.f{position:relative;background:#E6C987;border-top:1.5px solid #17203D;margin-top:-1px}
.t{position:absolute;bottom:100%;background:#E6C987;border:1.5px solid #17203D;border-bottom:0;padding:7px 18px;border-radius:7px 7px 0 0;font-weight:600;font-stretch:85%}
.l{background:#F7F8F5;border:1.5px solid #17203D;padding:26px;max-width:760px}
</style><div class="sample">SAMPLE DATA. Kathang-isip ang lahat dito.</div>
<div style="height:64px"></div>
<div class="f" style="height:104px"><span class="t" style="left:56%">Metodo</span></div>
<div class="f" style="height:104px;margin-top:-52px"><span class="t" style="left:38%">Paraan</span></div>
<div class="f" style="height:104px;margin-top:-52px"><span class="t" style="left:21%">Orasan</span></div>
<div class="f" style="padding:clamp(24px,5vw,80px);margin-top:-52px;min-height:680px"><span class="t" style="left:4%">Pork Barrel</span>
<div class="l"><p class="m">Paksa: Binhi para sa Kathambuhay</p><p class="x" style="font-size:clamp(40px,6.6vw,92px);margin:16px 0">Sa bawat piso, 11 sentimo lang ang umabot sa bukid.</p><p class="m">Halimbawang Audit Report, tal. 14</p></div>
<p style="margin-top:26px"><a class="x" style="font-size:30px" href="#">Buksan ang folder</a></p></div>`,
  'a-room': `<style>.g{display:grid;grid-template-columns:minmax(0,1fr);background:#E6C987;min-height:880px;border-top:1.5px solid}
.p{background:#F7F8F5;padding:28px;border:1.5px solid #17203D;margin:22px}@media(min-width:900px){.g{grid-template-columns:32% 1fr}.i{border-right:2px solid #17203D}}</style>
<div class="sample">SAMPLE DATA. Kathang-isip ang lahat dito.</div><div class="g"><div class="i" style="padding:26px"><p class="x" style="font-size:52px">Ang Silid ng Pork Barrel</p><ol style="padding-left:20px;margin-top:20px;line-height:2.1"><li>Ang piso</li><li>Ang ruta</li><li>Ang pirma</li><li>Ang NGO sa papel</li><li>Ang resibo</li><li>Ang bukid</li><li>Ang hukuman</li></ol></div>
<div><div class="p"><p class="w">Eksena 1</p><p class="x" style="font-size:44px;margin:10px 0">Nagsimula ito sa isang buong piso.</p><p style="max-width:58ch">Galing ito sa buwis. Nakalista ito sa badyet para sa binhi ng mga magsasaka ng Kathambuhay.</p></div><div class="p" style="transform:translateX(5%)">${coin('', '.4').replace('<svg', '<svg width="260"')}<p class="m">Badyet: ₱200,000,000</p></div></div></div>`,

  // B. Resibo: one endless thermal receipt.
  'b-lobby': `<style>.r{width:min(100%,430px);background:#fff;margin:0 auto;padding:26px 22px 60px;border-inline:1px solid #17203d33}
.row{display:flex;justify-content:space-between;font-family:Courier Prime;font-size:16px;padding:4px 0}.hr{border-top:2px dashed #17203D;margin:14px 0}
@media(min-width:900px){.r{margin-left:16vw}}</style><div class="sample">SAMPLE DATA. Kathang-isip ang lahat dito.</div>
<div class="r"><p class="x" style="font-size:34px;text-align:center">MUSEO NG LIMOT</p><p class="m" style="text-align:center;margin-top:6px">Opisyal na resibo ng nakalimutan</p><div class="hr"></div>
<div class="row"><b>1 PISO, BINHI</b><b>₱1.00</b></div><div class="row"><span>Ahensiya</span><span>-0.05</span></div><div class="row"><span>NGO</span><span>-0.19</span></div><div class="row"><span>Supplier</span><span>-0.10</span></div><div class="row"><span>Ahente</span><span>-0.10</span></div><div class="row"><span>Mambabatas</span><span>-0.45</span></div><div class="hr"></div>
<div style="display:flex;justify-content:space-between;align-items:end"><span class="x" style="font-size:30px">UMABOT</span><span class="x" style="font-size:104px">₱0.11</span></div><div class="hr"></div><p>Sa bawat piso para sa binhi, 11 sentimo lang ang umabot sa bukid.</p><p style="margin:18px 0"><a href="#"><b>Tingnan ang bawat bawas</b></a></p><div class="hr"></div><div class="row"><a href="#">Taon ng kapanganakan</a><span>____</span></div><div class="row"><a href="#">Paraan</a><span>7</span></div><div class="row"><a href="#">Silid</a><span>2</span></div></div>`,
  'b-room': `<style>.r{width:min(100%,430px);background:#fff;padding:26px 22px;border-inline:1px solid #17203d33}.row{display:flex;justify-content:space-between;font-family:Courier Prime;font-size:16px;padding:4px 0}
.g{display:grid;gap:30px}@media(min-width:900px){.g{grid-template-columns:1fr 430px 1fr}.n{padding-top:200px}}.n{padding-inline:22px}</style><div class="sample">SAMPLE DATA. Kathang-isip ang lahat dito.</div>
<div class="g"><div class="n"><p class="x" style="font-size:54px">Ang Silid ng Pork Barrel</p></div><div class="r"><div class="row"><b>1 PISO, BINHI</b><b>₱1.00</b></div><div style="height:220px"></div><div class="row"><span>AHENSIYA</span><span>-0.05</span></div><div class="row" style="border-top:2px dashed;margin-top:8px"><b>NATITIRA</b><b>₱0.95</b></div><div style="height:220px"></div><div class="row"><span>NGO</span><span>-0.19</span></div><div class="row" style="border-top:2px dashed;margin-top:8px"><b>NATITIRA</b><b>₱0.76</b></div></div>
<div class="n"><p style="max-width:40ch">Kumuha ang ahensiya ng "management fee". Limang sentimo sa bawat piso, bago pa may bumili ng kahit isang butil.</p></div></div>`,

  // C. Punit na piso: the torn coin and the government form.
  'c-lobby': `<style>.h{position:relative;overflow:hidden;min-height:760px}.c{position:absolute;color:#2B4BA0;width:660px;right:-330px;top:-190px}
.k{position:relative;padding:392px 18px 0}.q{font-size:clamp(47px,13.4vw,64px);max-width:9.5em}
.form{border:1.5px solid #17203D;margin:44px 18px;display:grid}.form>div{border-bottom:1.5px solid #17203D;padding:10px 12px 18px}.tab{display:inline-block;background:#E6C987;border:1.5px solid #17203D;border-bottom-width:4px;padding:13px 22px;font-weight:700;color:#17203D;text-decoration:none;margin-top:22px;border-radius:9px 9px 0 0}
.bx span{display:inline-block;width:46px;height:58px;border:1.5px solid #17203D;margin-right:-1.5px}
@media(min-width:900px){.h{min-height:860px}.c{width:1240px;right:-330px;top:-190px}.k{padding:150px 0 0 5.5vw}.q{font-size:clamp(84px,8.1vw,132px);max-width:5.9em}.form{margin:60px 5.5vw;grid-template-columns:5fr 8.5fr 4fr}.form>div{border-bottom:0;border-right:1.5px solid #17203D;min-height:260px}.form>div:last-child{border:0}}</style>
<div class="sample">SAMPLE DATA. Kathang-isip ang lahat dito.</div><div class="h">${coin('c')}<div class="k"><p class="x q">Sa bawat piso, 11 sentimo lang ang umabot sa bukid.</p><p class="m" style="margin-top:18px">Halimbawang Audit Report, talata 14</p><a class="tab" href="#">Sundan ang piso</a></div></div>
<div class="form"><div><p class="w">1. Taon ng kapanganakan</p><p class="bx" style="margin:16px 0"><span></span><span></span><span></span><span></span></p><p>Ano ang nangyari habang buhay ka?</p></div><div><p class="w">2. Paraan</p><p class="x" style="font-size:38px;line-height:1.1;margin-top:12px">Ghost project, pekeng NGO, overpricing, lutong bidding, kickback</p></div><div><p class="w">3. Silid</p><p class="x" style="font-size:38px;margin-top:12px">Pork Barrel<br><br>Orasan</p></div></div>`,
  'c-room': `<style>.st{position:relative;height:150px;border-block:1.5px solid #17203D;background:repeating-linear-gradient(90deg,#17203d2e 0 1px,#0000 1px 10%)}
.st b{position:absolute;inset:0 auto 0 0;background:#E6C987;clip-path:polygon(0 0,99% 0,100% 9%,98.500% 21%,99.700% 34%,98.200% 47%,99.900% 60%,98.700% 74%,99.600% 88%,98.600% 100%,0 100%)}
.st i{position:absolute;font-style:normal;top:22px}.b{padding:34px 18px 60px;display:grid;gap:20px}@media(min-width:900px){.b{grid-template-columns:7fr 4fr;padding:60px 5.5vw}.st{height:190px}}</style>
<div class="sample">SAMPLE DATA. Kathang-isip ang lahat dito.</div>
<div class="st"><b style="width:76%"></b><i class="x" style="left:18px;font-size:96px">₱0.76</i></div><div class="b"><p class="x" style="font-size:clamp(46px,6vw,92px)">May NGO sa papel. Sa address, bakanteng lote.</p><p style="max-width:52ch">Labinsiyam na sentimo ang napunta sa isang foundation na walang opisina, walang tauhan, at walang tinanim.</p></div>
<div class="st"><b style="width:11%"></b><i class="x" style="left:calc(11% + 18px);font-size:96px">₱0.11</i></div><div class="b"><p class="x" style="font-size:clamp(46px,6vw,92px)">Ito ang umabot sa bukid.</p></div>`,
};

mkdirSync('docs/design/directions', { recursive: true });
const browser = await chromium.launch();
const shots: Record<string, Buffer> = {};
await Promise.all(
  Object.entries(pages).flatMap(([name, body]) =>
    [360, 1440].map(async (w) => {
      const page = await browser.newPage({ viewport: { width: w, height: w === 360 ? 1000 : 900 } });
      await page.setContent(`<!doctype html><html lang="fil"><style>${base}</style><body>${body}`);
      await page.evaluate(() => document.fonts.ready);
      shots[`${name}-${w}`] = await page.screenshot();
      await page.close();
    }),
  ),
);
await browser.close();
for (const d of ['a', 'b', 'c']) {
  const wide = (k: string) => sharp(shots[k]!).resize({ width: 1000 }).png().toBuffer();
  const tall = (k: string) => sharp(shots[k]!).resize({ height: 625 }).png().toBuffer();
  const [l, r, lm, rm] = await Promise.all([wide(`${d}-lobby-1440`), wide(`${d}-room-1440`), tall(`${d}-lobby-360`), tall(`${d}-room-360`)]);
  const board = await sharp({ create: { width: 1310, height: 1310, channels: 3, background: '#8b8f9a' } })
    .composite([{ input: l, left: 20, top: 20 }, { input: r, left: 20, top: 665 }, { input: lm, left: 1050, top: 20 }, { input: rm, left: 1050, top: 665 }])
    .png({ palette: true }).toBuffer();
  writeFileSync(`docs/design/directions/${d}.png`, board);
}
