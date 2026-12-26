// Vista previa de cada ciudad con el estilo real, sin letras: sale con la primera pintura.
// PUPPETEER_DIR=carpeta con puppeteer-core  BASE=http://localhost:3001  node tools/previas-mapa.mjs
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = path.resolve(import.meta.dirname, '..');
const pnpm = path.join(raiz, 'node_modules/.pnpm');
const de = (n) =>
  path.join(
    pnpm,
    readdirSync(pnpm)
      .filter((x) => x.startsWith(`${n}@`))
      .at(-1),
    'node_modules',
    n,
  );
const { build } = await import(pathToFileURL(path.join(de('esbuild'), 'lib/main.js')).href).then(
  (m) => m.default ?? m,
);
const puppeteer = createRequire(path.join(process.env.PUPPETEER_DIR, 'x.js'))('puppeteer-core');
const BASE = process.env.BASE ?? 'http://localhost:3001';

const { outputFiles } = await build({
  stdin: {
    contents: `import { Map } from 'maplibre-gl'; import { estilo, DIA, NOCHE } from './mapaVector'; import { MAPA, PREVIAS } from './mapaFuente';
      window.MAPA = MAPA; window.PREVIAS = PREVIAS;
      window.pintar = (p, negro) => new Promise((ok) => {
        const [[s, o], [n, e]] = p.caja; const y = (l) => Math.log(Math.tan(Math.PI / 4 + (l * Math.PI) / 360));
        const w = 900, h = Math.round((w * (y(n) - y(s))) / (((e - o) * Math.PI) / 180));
        document.body.innerHTML = '<div id="m" style="width:' + w + 'px;height:' + h + 'px"></div>';
        const st = estilo(negro ? NOCHE : DIA); st.layers = st.layers.filter((l) => l.type !== 'symbol');
        const m = new Map({ container: 'm', style: st, bounds: [[o, s], [e, n]], fitBoundsOptions: { padding: 0 }, attributionControl: false, fadeDuration: 0, canvasContextAttributes: { preserveDrawingBuffer: true } });
        m.once('idle', () => ok({ h, b: m.getBounds().toArray() }));
      });`,
    resolveDir: path.join(raiz, 'packages/ui/src'),
    loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'iife',
  outdir: 'x',
  logLevel: 'error',
  plugins: [
    {
      name: 'url',
      setup(b) {
        b.onResolve({ filter: /\?url$/ }, (a) => ({ path: a.path, namespace: 'u' }));
        b.onLoad({ filter: /.*/, namespace: 'u' }, () => ({
          contents: `export default '${BASE}/__obrero.mjs'`,
        }));
      },
    },
  ],
  loader: { '.css': 'empty' },
});
const nav = await puppeteer.launch({
  executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
const p = await nav.newPage();
p.on('pageerror', (e) => console.log('JS', e.message));
await p.setViewport({ width: 900, height: 1400 });
await p.setRequestInterception(true);
const { readFileSync } = await import('node:fs');
p.on('request', (r) => {
  if (r.url().endsWith('/__obrero.mjs'))
    return r.respond({
      contentType: 'text/javascript',
      body: readFileSync(
        path.join(raiz, 'packages/ui/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs'),
      ),
    });
  if (r.url() === `${BASE}/__previa`)
    return r.respond({ contentType: 'text/html', body: '<body style="margin:0"></body>' });
  return r.continue();
});
await p.goto(`${BASE}/__previa`);
await p.evaluate(outputFiles.find((f) => f.path.endsWith('.js')).text);
const carpeta = path.join(raiz, 'workers/mapa/dist', await p.evaluate(() => MAPA), 'previa');
mkdirSync(carpeta, { recursive: true });
for (const i of [0, 1])
  for (const negro of [true, false]) {
    const r = await p.evaluate((i, negro) => pintar(PREVIAS[i], negro), i, negro);
    const id = await p.evaluate((i) => PREVIAS[i].id, i);
    await p.screenshot({
      path: `${carpeta}/${id}-${negro ? 'negro' : 'claro'}.webp`,
      type: 'webp',
      quality: 58,
      clip: { x: 0, y: 0, width: 900, height: r.h },
    });
    console.log(id, negro ? 'negro' : 'claro', r.h, JSON.stringify(r.b));
  }
await nav.close();
