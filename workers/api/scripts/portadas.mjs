// Dibuja las portadas de los correos (1200×1350) y las fotos pequeñas en apps/cliente/public/correo.
// Uso: node --experimental-strip-types workers/api/scripts/portadas.mjs [rol] · necesita puppeteer-core en PUPPETEER_DIR.
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const puppeteer = createRequire(resolve(process.env.PUPPETEER_DIR ?? '.', 'x.js'))(
  'puppeteer-core',
);
const { SECUENCIAS, nombrePortada } = await import(process.env.CONTENIDO);
const PUB = resolve('apps/cliente/public');
const SAL = `${PUB}/correo`;
mkdirSync(`${SAL}/f`, { recursive: true });
const datos = (f) =>
  `data:image/${f.endsWith('svg') ? 'svg+xml' : 'webp'};base64,${readFileSync(f).toString('base64')}`;
const ruta = (f) =>
  [
    `${PUB}/intro/hd/${f}.webp`,
    `${process.env.ORIGINALES ?? ''}/${f}.webp`,
    `${PUB}/intro/${f}.webp`,
  ].find(existsSync);
const foto = (f) => datos(ruta(f));
// Altura de la cara o del motivo principal en cada foto (0 arriba, 100 abajo).
const FOCO = {
  bodega: 8,
  'camioneta-via': 62,
  carretera: 40,
  'domi-moto': 22,
  empaque: 6,
  'en-casa': 14,
  encomienda: 10,
  'entrega-puerta': 14,
  'entrega-sol': 16,
  equipaje: 12,
  equipo: 36,
  farmacia: 14,
  'mercado-casa': 8,
  mercado: 8,
  'paga-facil': 72,
  pasajera: 16,
  'pide-todo': 26,
  puerto: 40,
  reparto: 18,
  tienda: 8,
  van: 42,
  viajeros: 16,
  medir: 6,
  'negocio-abierto': 78,
};
const LOGO = datos(resolve('packages/assets/src/domix-logo-blanco.webp'));
const PALETA = {
  cliente: ['#b9ee5c', '#16240a', '#dff0c6'],
  repartidor: ['#ffd23f', '#241a00', '#ffe89a'],
  placa_blanca: ['#ff9a5a', '#2a1003', '#ffd9bf'],
  empresa: ['#f3e3c3', '#1c1508', '#f6ecdd'],
};
const FUENTES = createRequire(resolve('packages/ui/package.json'))
  .resolve('@fontsource/manrope/package.json')
  .replace(/package\.json$/, 'files/');
const letra = (n) =>
  `@font-face{font-family:M;font-weight:${n};src:url(data:font/woff2;base64,${readFileSync(`${FUENTES}manrope-latin-${n}-normal.woff2`).toString('base64')})}`;

function html(rol, { estilo, fotos, frase, sello, nota }) {
  const [vivo, sobre, claro] = PALETA[rol];
  const t = frase.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const im = (f, extra = '') =>
    `<i style="background-image:url(${foto(f)});background-position:50% ${FOCO[f] ?? 20}%;${extra}"></i>`;
  const sel = sello ? `<b class="sello">${sello}</b>` : '';
  const pie = `<div class="pie">${nota ? `<span>${nota}</span>` : ''}<img src="${LOGO}"></div>`;
  const cuerpo = {
    foto: `${im(fotos[0], 'inset:0')}<div class="velo"></div>${sel}<h1 class="abajo">${t}</h1>`,
    tarjeta: `${im(fotos[0], `left:0;right:0;top:${frase.length > 21 ? 300 : 330}px;bottom:0`)}<div class="velo2"></div><div class="ficha"><h1>${t}</h1></div>${sel}`,
    tiras: `<div class="papel"></div>${fotos.map((f, k) => im(f, `left:${60 + k * 370}px;width:340px;top:${[150, 60, 150][k]}px;height:${[700, 880, 700][k]}px;border-radius:170px`)).join('')}<h1 class="abajo oscuro">${t}</h1>${sel}`,
    duo: `<div class="papel color"></div>${fotos.map((f, k) => im(f, `left:${k ? 610 : 60}px;width:530px;top:${k ? 480 : 400}px;height:810px;border-radius:56px;${k ? '' : ''}`)).join('')}<h1 class="arriba oscuro">${t}</h1>${sel}`,
  }[estilo];
  return `<style>${letra(700)}${letra(800)}*{box-sizing:border-box;margin:0}body{width:1200px;height:1350px;position:relative;overflow:hidden;background:#0b0b0c;font-family:M;letter-spacing:-.055em}
i{position:absolute;background-size:cover;display:block}
.velo{position:absolute;inset:0;background:linear-gradient(180deg,rgba(11,11,12,.42) 0,rgba(11,11,12,0) 22%,rgba(11,11,12,0) 44%,rgba(11,11,12,.82) 74%,#0b0b0c 100%)}
.velo2{position:absolute;left:0;right:0;top:330px;bottom:0;background:linear-gradient(180deg,rgba(11,11,12,.25),rgba(11,11,12,0) 45%,rgba(11,11,12,.55))}
.papel{position:absolute;inset:0;background:${claro}}.papel.color{background:radial-gradient(90% 70% at 85% 0,${claro},transparent),${vivo}}
h1{font-weight:800;font-size:158px;line-height:.98;color:#fff;text-wrap:balance}
em{font-style:normal;white-space:nowrap;display:inline-block;background:${vivo};color:${sobre};border-radius:34px;padding:2px 34px 18px;margin:8px 0 0 -10px}
.oscuro{color:#111112}.papel.color~h1 em,.papel~h1 em{background:#111112;color:${vivo}}
.abajo{position:absolute;left:64px;right:64px;bottom:${nota ? 176 : 96}px}.papel~.abajo{bottom:86px;font-size:138px;text-align:center}.papel~.abajo em{margin-left:0}
.arriba{position:absolute;left:64px;right:64px;top:64px;font-size:148px}
.ficha{position:absolute;left:44px;right:44px;top:44px;padding:52px 56px 60px;border-radius:64px;background:radial-gradient(80% 120% at 100% 0,${claro},transparent 70%),${vivo};box-shadow:0 40px 80px -30px rgba(0,0,0,.6)}
.ficha h1{color:${sobre};font-size:146px}.ficha em{background:#111112;color:${vivo}}
.sello{position:absolute;right:64px;top:64px;display:grid;place-items:center;width:250px;height:250px;border-radius:50%;background:${vivo};color:${sobre};font-size:58px;line-height:1;text-align:center;padding:26px;transform:rotate(9deg);box-shadow:0 0 0 10px #0b0b0c,0 0 0 15px ${vivo}}
.pie{position:absolute;left:64px;right:64px;bottom:58px;display:flex;align-items:center;justify-content:space-between;font-size:38px;font-weight:700;letter-spacing:-.03em;color:#fff}.pie img{height:0}.pie span{padding:14px 30px;border:3px dashed rgba(255,255,255,.55);border-radius:26px}
h1{zoom:${frase.length > 21 ? 0.8 : 1}}
</style>${cuerpo}${estilo === 'foto' && nota ? pie : ''}`;
}

const b = await puppeteer.launch({
  executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const p = await b.newPage();
const pintar = async (w, h, contenido, salida, q) => {
  await p.setViewport({ width: w, height: h });
  await p.setContent(contenido, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: salida, type: 'jpeg', quality: q });
};
const roles =
  process.argv[2] === 'fotos' ? [] : process.argv[2] ? [process.argv[2]] : Object.keys(SECUENCIAS);
for (const rol of roles)
  for (const [paso, x] of Object.entries(SECUENCIAS[rol]))
    await pintar(1200, 1350, html(rol, x.portada), `${SAL}/${nombrePortada(rol, paso)}.jpg`, 74);
if (!process.argv[2] || process.argv[2] === 'fotos')
  for (const f of Object.keys(FOCO))
    await pintar(
      560,
      440,
      `<body style="margin:0;height:440px;background:url(${foto(f)}) 50% ${FOCO[f]}%/cover">`,
      `${SAL}/f/${f}.jpg`,
      76,
    );
if (!process.argv[2] || process.argv[2] === 'fotos') {
  mkdirSync(`${SAL}/a`, { recursive: true });
  for (const [f, y] of [
    ['entrega-sol', 17],
    ['camioneta-via', 63],
    ['domi-moto', 24],
    ['paga-facil', 78],
    ['bodega', 7],
  ])
    await pintar(
      1144,
      640,
      `<body style="margin:0;height:640px;background:url(${foto(f)}) 50% ${y}%/cover">`,
      `${SAL}/a/${f}.jpg`,
      76,
    );
  await p.setViewport({ width: 328, height: 74 });
  await p.setContent(
    `<body style="margin:0"><img src="${datos(resolve('packages/assets/src/d1b9d809a9ca6ab1ed6dfc8c3068bb76.svg'))}" width="328">`,
  );
  await p.screenshot({ path: `${SAL}/logo-negro.png`, omitBackground: true });
  await p.addStyleTag({ content: 'img{filter:brightness(0) invert(1)}' });
  await p.screenshot({ path: `${SAL}/logo-claro.png`, omitBackground: true });
}
await b.close();
console.log('listo', roles.join(', '), pathToFileURL(SAL).href);
