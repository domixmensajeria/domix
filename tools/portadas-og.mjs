// Dibuja la imagen al compartir (1200×630) de cada página en apps/<app>/public/og.
// Uso: node tools/portadas-og.mjs [app] [ruta] · PUPPETEER_DIR y ORIGINALES como en portadas.mjs.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const puppeteer = createRequire(resolve(process.env.PUPPETEER_DIR ?? '.', 'x.js'))(
  'puppeteer-core',
);
const datos = (f) =>
  `data:image/${f.endsWith('svg') ? 'svg+xml' : 'webp'};base64,${readFileSync(f).toString('base64')}`;
const PUB = resolve('apps/cliente/public/intro');
const foto = (f) =>
  datos(
    [`${PUB}/hd/${f}.webp`, `${process.env.ORIGINALES ?? ''}/${f}.webp`, `${PUB}/${f}.webp`].find(
      existsSync,
    ),
  );
// Dónde está lo importante de cada foto (0 arriba, 100 abajo).
const FOCO = {
  bodega: 12,
  'camioneta-via': 58,
  carretera: 40,
  'domi-moto': 27,
  empaque: 11,
  'en-casa': 19,
  encomienda: 17,
  'entrega-puerta': 20,
  'entrega-sol': 23,
  equipaje: 17,
  equipo: 41,
  farmacia: 21,
  'mercado-casa': 14,
  mercado: 14,
  'paga-facil': 82,
  pasajera: 23,
  'pide-todo': 34,
  puerto: 38,
  reparto: 25,
  tienda: 14,
  van: 44,
  viajeros: 21,
  medir: 10,
  'negocio-abierto': 80,
};
const TONO = {
  lima: ['#b9ee5c', '#16240a'],
  sol: ['#ffd23f', '#241a00'],
  coral: ['#ff9a5a', '#2a1003'],
  crema: ['#f3e3c3', '#1c1508'],
};
const LOGO = datos(resolve('packages/assets/src/domix-logo-blanco.webp'));
const F = createRequire(resolve('packages/ui/package.json'))
  .resolve('@fontsource/manrope/package.json')
  .replace(/package\.json$/, 'files/');
const letra = (n) =>
  `@font-face{font-family:M;font-weight:${n};src:url(data:font/woff2;base64,${readFileSync(`${F}manrope-latin-${n}-normal.woff2`).toString('base64')})}`;
const LETRAS = letra(700) + letra(800);

const html = ({ foto: f, frase, tono = 'lima', sello }, sitio) => {
  const [vivo, sobre] = TONO[tono];
  return `<style>${LETRAS}*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;position:relative;overflow:hidden;background:#0b0b0c;color:#fff;font-family:M}
.f{position:absolute;right:0;top:0;width:560px;height:630px;background:url(${foto(f)}) 50% ${FOCO[f] ?? 20}%/cover;border-radius:96px 0 0 220px}
.g{position:absolute;inset:0;background:radial-gradient(60% 80% at 0 100%,${vivo}26,transparent 70%)}
.l{position:absolute;left:64px;top:52px;height:92px}
h1{position:absolute;left:64px;bottom:112px;width:556px;font-size:100px;line-height:1.08;font-weight:800;letter-spacing:-.055em;text-wrap:balance}
em{font-style:normal;display:inline-block;white-space:nowrap;margin-top:.1em;background:${vivo};color:${sobre};border-radius:.2em;padding:0 .2em .06em;margin-left:-.06em}
p{position:absolute;left:66px;bottom:52px;font-size:28px;font-weight:700;letter-spacing:-.02em;color:#c4c4c9}
b{position:absolute;right:40px;top:40px;padding:15px 26px 17px;border-radius:24px;background:${vivo};color:${sobre};font-size:32px;font-weight:800;letter-spacing:-.04em;box-shadow:0 14px 30px -10px rgba(0,0,0,.6)}
</style><div class="g"></div><div class="f"></div><img class="l" src="${LOGO}"><h1>${frase.replace(/\*([^*]+)\*/g, '<em>$1</em>')}</h1><p>${sitio}</p>${sello ? `<b>${sello}</b>` : ''}`;
};

const { build } = createRequire(resolve('workers/api/package.json'))(
  process.env.ESBUILD ?? 'esbuild',
);
const b = await puppeteer.launch({
  executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});
const p = await b.newPage();
await p.setViewport({ width: 1200, height: 630 });
for (const app of process.argv[2]
  ? [process.argv[2]]
  : ['cliente', 'negocios', 'operadores', 'panel']) {
  const r = await build({
    entryPoints: [`apps/${app}/src/paginas.ts`],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
  });
  const { PAGINAS, SITIO } = await import(
    `data:text/javascript;base64,${Buffer.from(r.outputFiles[0].text).toString('base64')}`
  );
  mkdirSync(`apps/${app}/public/og`, { recursive: true });
  for (const [ruta, x] of Object.entries(PAGINAS)) {
    if (process.argv[3] && process.argv[3] !== ruta) continue;
    await p.setContent(html(x.portada, SITIO.replace('https://', '')), { waitUntil: 'load' });
    await p.evaluate(async () => {
      await document.fonts.ready;
      // La letra baja hasta que la frase cabe entera sin tocar la foto.
      const h = document.querySelector('h1');
      for (let t = 100; t > 40 && (h.scrollWidth > 556 || h.offsetHeight > 340); t -= 2)
        h.style.fontSize = `${t}px`;
    });
    await p.screenshot({
      path: `apps/${app}/public/og/${ruta === '/' ? 'inicio' : ruta.slice(1).replace(/\//g, '-')}.jpg`,
      type: 'jpeg',
      quality: 80,
    });
  }
  console.log(app, Object.keys(PAGINAS).length);
}
await b.close();
