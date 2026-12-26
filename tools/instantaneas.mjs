// Deja cada página pública ya dibujada dentro de su HTML: se ve antes de que cargue el programa.
// Después de `vite build`:  PUPPETEER_DIR=… node tools/instantaneas.mjs negocios
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const app = process.argv[2] ?? 'negocios';
const dist = path.resolve(import.meta.dirname, '../apps', app, 'dist');
const puppeteer = createRequire(path.join(process.env.PUPPETEER_DIR, 'x.js'))('puppeteer-core');
const TIPO = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.mp4': 'video/mp4',
  '.jpg': 'image/jpeg',
};
const rutas = [
  ...readFileSync(path.join(dist, 'sitemap.xml'), 'utf8').matchAll(
    /<loc>https:\/\/[^/<]+([^<]*)<\/loc>/g,
  ),
]
  .map((m) => m[1] || '/')
  // Las listas del blog cambian de diseño según el ancho: esas se arman en el navegador.
  .filter(
    (r) => r !== '/blog' && !/^\/blog\/(clientes|empresas|repartidores|conductores)$/.test(r),
  );
const archivo = (r) => path.join(dist, r === '/' ? 'index.html' : `${r}.html`);

const servidor = createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  let f = path.join(dist, u);
  if (!existsSync(f) || statSync(f).isDirectory())
    f = existsSync(archivo(u)) ? archivo(u) : path.join(dist, 'index.html');
  r.setHeader('content-type', TIPO[path.extname(f)] ?? 'application/octet-stream');
  createReadStream(f).pipe(r);
}).listen(0);
const base = `http://localhost:${servidor.address().port}`;
const nav = await puppeteer.launch({
  executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
});

const listas = [...rutas];
const tomas = new Map();
await Promise.all(
  [0, 1, 2].map(async () => {
    for (let r; (r = listas.shift());) {
      const p = await nav.newPage();
      await p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true });
      await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await p.setRequestInterception(true);
      p.on('request', (q) =>
        q.url().startsWith(base) || q.url().startsWith('data:') ? q.continue() : q.abort(),
      );
      await p.evaluateOnNewDocument(() => localStorage.setItem('domix_medicion', 'no'));
      await p.goto(base + r, { waitUntil: 'load' });
      await p.waitForSelector('#root [role=main], #root article', { timeout: 15000 });
      await new Promise((z) => setTimeout(z, 900));
      tomas.set(
        r,
        await p.evaluate(() => {
          const c = document.getElementById('root').cloneNode(true);
          for (const v of c.querySelectorAll('video')) {
            const i = document.createElement('img');
            i.src = v.getAttribute('poster') ?? '';
            i.alt = '';
            i.className = v.className;
            i.style.cssText = v.style.cssText;
            if (v.getAttribute('poster')) v.replaceWith(i);
            else v.remove();
          }
          for (const x of c.querySelectorAll('dx-onda,script')) x.remove();
          return {
            html: c.innerHTML,
            css: [...document.styleSheets]
              .map((h) => h.href && new URL(h.href).pathname)
              .filter(Boolean),
            h1: c.querySelector('h1')?.textContent,
          };
        }),
      );
      await p.close();
    }
  }),
);
await nav.close();
servidor.close();

for (const [r, t] of tomas) {
  if (!t.h1 || t.html.length < 2000) throw new Error(`${r}: la página salió incompleta`);
  let d = readFileSync(archivo(r), 'utf8');
  const i = d.indexOf('<div id="root">');
  const j = d.indexOf('</body>', i);
  const arranque = d
    .slice(i, j)
    .match(/^<div id="root">\s*<div class="domix-arranque"[\s\S]*?<\/div>\s*<\/div>/);
  if (!arranque) throw new Error(`${r}: no encontré el arranque`);
  d = d.slice(0, i) + `<div id="root">${t.html}</div>` + d.slice(i + arranque[0].length);
  // El diseño de esta página va adentro: se pinta con el primer envío, sin esperar más archivos.
  let css = '';
  for (const h of new Set(t.css)) {
    d = d.replace(
      new RegExp(`<link rel="(preload" as="style|stylesheet)"[^>]*href="${h}"[^>]*>`, 'g'),
      '',
    );
    css += readFileSync(path.join(dist, h), 'utf8');
  }
  // Solo el alfabeto latino; y la letra de los títulos viaja adentro para que nunca cambie de tamaño.
  css = css.replace(/@font-face\s*\{[^}]*\}/g, (f) =>
    /url\(data:|cyrillic|greek|vietnamese|latin-ext/.test(f)
      ? ''
      : (/manrope-latin-700/.test(f)
          ? f.replace('font-display:swap', 'font-display:block')
          : f
        ).replace(
          /url\((\/assets\/manrope-latin-700-normal[^)]+\.woff2)\)/,
          (_, u) =>
            `url(data:font/woff2;base64,${readFileSync(path.join(dist, u)).toString('base64')})`,
        ),
  );
  // La letra provisional ocupa un poco más que la definitiva: así el cambio no cuenta como contenido nuevo.
  css =
    '@font-face{font-family:DomixProvisional;src:local("Arial"),local("Roboto");size-adjust:108%}' +
    css.replace(/font-family:\s*Manrope\s*,/g, 'font-family:Manrope,DomixProvisional,');
  if (/url\((?!['"]?(\/|data:|#))/.test(css))
    throw new Error(`${r}: hay una dirección relativa en el diseño`);
  d = d.replace('</title>', () => `</title><style>${css}</style>`);
  // Orden de llegada: letra y foto principal primero; el programa, que ya no hace falta para ver, al final.
  d = d.replace(/<link rel="modulepreload"/g, '<link rel="modulepreload" fetchpriority="low"');
  d = d.replace(/<script type="module"/g, '<script type="module" fetchpriority="low"');
  d = d.replace(/<link rel="preload" as="font"[^>]*manrope-latin-700[^>]*>/g, '');
  // La foto principal ya está en la página y el navegador la encuentra solo.
  d = d.replace(/<link rel="preload" as="image"[^>]*>/g, '');
  // El texto para quien no tiene programa ya está en la página.
  d = d.replace(/<noscript><main>[\s\S]*?<\/noscript>/, '');
  writeFileSync(archivo(r), d);
}
console.log(`${tomas.size} páginas ya dibujadas en ${app}`);
