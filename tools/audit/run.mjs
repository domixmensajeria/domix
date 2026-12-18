import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { startAllServers } from './serve-all.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

async function loadChromium() {
  const pnpmDir = path.join(ROOT, 'node_modules/.pnpm');
  let pw = null;
  if (fs.existsSync(pnpmDir)) {
    const dir = fs.readdirSync(pnpmDir).find((d) => d.startsWith('playwright-core@'));
    if (dir) {
      pw = await import(
        pathToFileURL(path.join(pnpmDir, dir, 'node_modules/playwright-core/index.mjs')).href
      );
    }
  }
  if (!pw) pw = await import('playwright-core');

  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ].filter(Boolean);

  const executablePath = candidates.find((p) => fs.existsSync(p));
  if (executablePath) {
    return pw.chromium.launch({ executablePath, headless: true });
  }
  return pw.chromium.launch({ channel: 'chrome', headless: true });
}

const DESKTOP_SCREENS = new Set([
  'Landing',
  'WebPedir',
  'WebPago',
  'Masiva',
  'Logistica',
  'PlacaWeb',
  'AdminInicio',
  'AdminPedidos',
  'AdminCali',
  'AdminMasiva',
  'AdminBandeja',
  'AdminSolicitudes',
  'AdminPagos',
  'AdminTarifas',
  'AdminEquipo',
  'AdminAvisos',
]);

const BASE_URLS = {
  panel: 'http://127.0.0.1:3000',
  cliente: 'http://127.0.0.1:3001',
  operadores: 'http://127.0.0.1:3002',
  negocios: 'http://127.0.0.1:3003',
  api: 'http://127.0.0.1:8787',
};

function concretoRoute(route) {
  return route.replace(/:code/g, 'DX-DEMO-01');
}

async function auditApi(failures) {
  const results = {};

  const healthRes = await fetch(`${BASE_URLS.api}/api/health`);
  const health = await healthRes.json();
  if (healthRes.status !== 200 || !health.ok) failures.push('API /api/health failed');
  results.health = { status: healthRes.status, body: health };

  const specRes = await fetch(`${BASE_URLS.api}/api/openapi.json`);
  const spec = await specRes.json();
  if (specRes.status !== 200 || !spec.paths?.['/api/mandado/cotizar']) {
    failures.push('API /api/openapi.json missing /api/mandado/cotizar');
  }
  results.openapiPaths = Object.keys(spec.paths || {}).length;

  const q35Res = await fetch(`${BASE_URLS.api}/api/mandado/cotizar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ distanceKm: 3, waitMinutes: 35 }),
  });
  const q35 = await q35Res.json();
  if (
    q35Res.status !== 200 ||
    q35.total !== 13600 ||
    q35.baseFare !== 5000 ||
    q35.distanceFee !== 3600 ||
    q35.extraWaitMinutes !== 20 ||
    q35.waitFee !== 5000
  ) {
    failures.push(`Mandado 3km+35min unexpected: ${JSON.stringify(q35)}`);
  }
  results.mandado3km35min = q35;

  const q15Res = await fetch(`${BASE_URLS.api}/api/mandado/cotizar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ distanceKm: 3, waitMinutes: 15 }),
  });
  const q15 = await q15Res.json();
  if (q15Res.status !== 200 || q15.total !== 8600 || q15.waitFee !== 0) {
    failures.push(`Mandado 3km+15min unexpected: ${JSON.stringify(q15)}`);
  }
  results.mandado3km15min = q15;

  const statusRes = await fetch(`${BASE_URLS.api}/api/status`);
  const status = await statusRes.json();
  if (
    statusRes.status !== 200 ||
    !status.supabase?.configured ||
    !status.supabase?.reachable ||
    !status.supabase?.mandado_formula_live
  ) {
    failures.push(`Live Supabase /api/status check failed: ${JSON.stringify(status)}`);
  }
  results.status = status;
  return results;
}

async function auditStaticAndSeo(failures) {
  const checked = {};

  for (const app of ['cliente', 'negocios', 'operadores', 'panel']) {
    const base = BASE_URLS[app];
    const indexRes = await fetch(`${base}/`);
    const headers = Object.fromEntries(indexRes.headers.entries());
    const html = await indexRes.text();

    if (indexRes.status !== 200) failures.push(`${app} / returned HTTP ${indexRes.status}`);
    if (headers['x-content-type-options'] !== 'nosniff') {
      failures.push(`${app} missing X-Content-Type-Options: nosniff`);
    }
    if (!headers['referrer-policy']) {
      failures.push(`${app} missing Referrer-Policy`);
    }
    if (app === 'panel' && !String(headers['x-robots-tag'] || '').includes('noindex')) {
      failures.push('panel missing X-Robots-Tag noindex header');
    }

    const robotsRes = await fetch(`${base}/robots.txt`);
    if (robotsRes.status !== 200) failures.push(`${app} /robots.txt HTTP ${robotsRes.status}`);

    if (app === 'cliente' || app === 'negocios') {
      const sitemapRes = await fetch(`${base}/sitemap.xml`);
      const sitemapTxt = await sitemapRes.text();
      if (sitemapRes.status !== 200 || !sitemapTxt.includes('<urlset')) {
        failures.push(`${app} /sitemap.xml invalid`);
      }
    }

    if (app === 'cliente' || app === 'operadores') {
      const manifestRes = await fetch(`${base}/manifest.webmanifest`);
      if (manifestRes.status !== 200) {
        failures.push(`${app} /manifest.webmanifest HTTP ${manifestRes.status}`);
      }
      const swRes = await fetch(`${base}/sw.js`);
      if (swRes.status !== 200) {
        failures.push(`${app} /sw.js HTTP ${swRes.status}`);
      }
    }

    checked[app] = {
      status: indexRes.status,
      hasTitle: /<title>.+<\/title>/i.test(html),
      hasDescription: /name="description"/i.test(html),
      hasJsonLd: /application\/ld\+json/i.test(html),
      xRobotsTag: headers['x-robots-tag'] || null,
    };
  }

  return checked;
}

async function auditScreensAndRbac(config, failures) {
  const browser = await loadChromium();
  const screenResults = [];
  const rbac = {};

  try {
    const queue = [];
    for (const [app, appCfg] of Object.entries(config.apps)) {
      const base = BASE_URLS[app];
      for (const [name, route] of Object.entries(appCfg.screens)) {
        queue.push({ app, base, name, route });
      }
    }

    const workers = Array.from({ length: 4 }, async () => {
      while (queue.length > 0) {
        const item = queue.shift();
        if (!item) break;
        const { app, base, name, route } = item;
        const isDesktop = DESKTOP_SCREENS.has(name);
        const viewport = isDesktop ? { width: 1280, height: 800 } : { width: 390, height: 844 };
        const context = await browser.newContext({ viewport });
        const page = await context.newPage();

        const consoleErrors = [];
        const pageErrors = [];
        page.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push(msg.text());
        });
        page.on('pageerror', (err) => {
          pageErrors.push(err.message);
        });

        const url = `${base}${concretoRoute(route)}`;
        await page.goto(url, { waitUntil: 'load', timeout: 15000 });
        await page
          .waitForFunction(
            () => (document.getElementById('root')?.innerText || '').trim().length > 0,
            { timeout: 8000 },
          )
          .catch(() => {});
        await page.evaluate(async () => {
          const totalH = document.documentElement.scrollHeight;
          for (let frac = 0.25; frac <= 1; frac += 0.25) {
            window.scrollTo(0, Math.round(totalH * frac));
            await new Promise((r) => setTimeout(r, 120));
          }
          await document.fonts.ready;
          for (const img of Array.from(document.querySelectorAll('img'))) {
            if (img.complete && img.naturalWidth > 0) continue;
            img.scrollIntoView({ block: 'center' });
            await new Promise((resolve) => {
              if (img.complete && img.naturalWidth > 0) {
                resolve();
                return;
              }
              img.addEventListener('load', resolve, { once: true });
              img.addEventListener('error', resolve, { once: true });
              setTimeout(resolve, 4000);
            });
          }
          window.scrollTo(0, 0);
        });

        const metrics = await page.evaluate(() => {
          const imgs = Array.from(document.querySelectorAll('img'));
          const brokenImgs = imgs
            .filter((img) => !img.complete || img.naturalWidth === 0)
            .map((img) => img.getAttribute('src') || 'img');
          const title = document.title;
          const desc =
            document.querySelector('meta[name="description"]')?.getAttribute('content') || '';
          const canonical =
            document.querySelector('link[rel="canonical"]')?.getAttribute('href') || '';
          const robotsMeta =
            document.querySelector('meta[name="robots"]')?.getAttribute('content') || '';
          const jsonLd = Array.from(
            document.querySelectorAll('script[type="application/ld+json"]'),
          ).map((el) => el.textContent || '');
          return {
            title,
            desc,
            canonical,
            robotsMeta,
            jsonLdCount: jsonLd.length,
            rootTextLen: (document.getElementById('root')?.innerText || '').trim().length,
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
            imgCount: imgs.length,
            brokenImgs,
          };
        });

        if (consoleErrors.length)
          failures.push(`${app}/${name} console errors: ${consoleErrors.join('; ')}`);
        if (pageErrors.length)
          failures.push(`${app}/${name} page errors: ${pageErrors.join('; ')}`);
        if (metrics.brokenImgs.length)
          failures.push(`${app}/${name} broken imgs: ${metrics.brokenImgs.join(', ')}`);
        if (metrics.rootTextLen === 0) failures.push(`${app}/${name} rendered empty #root`);
        if (metrics.scrollWidth > metrics.clientWidth + 2) {
          failures.push(
            `${app}/${name} horizontal overflow: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`,
          );
        }
        if (!metrics.title || !metrics.desc) {
          failures.push(`${app}/${name} missing SEO title/description`);
        }
        if (app === 'panel' && !metrics.robotsMeta.includes('noindex')) {
          failures.push(`${app}/${name} missing noindex meta`);
        }

        screenResults.push({
          app,
          screen: name,
          route: concretoRoute(route),
          viewport: `${viewport.width}x${viewport.height}`,
          consoleErrors: consoleErrors.length,
          pageErrors: pageErrors.length,
          imgCount: metrics.imgCount,
          overflowPx: Math.max(0, metrics.scrollWidth - metrics.clientWidth),
        });

        await context.close();
      }
    });
    await Promise.all(workers);

    // RBAC Check 1: panel coordinador hitting /pagos gets blocked cleanly
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.addInitScript(() => {
        window.localStorage.setItem(
          'domix_sesion',
          JSON.stringify({ token: 'audit-coord-token', role: 'coordinador', firstName: 'Coord' }),
        );
      });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URLS.panel}/pagos`, { waitUntil: 'load', timeout: 15000 });
      await page
        .waitForFunction(
          () => (document.getElementById('root')?.innerText || '').trim().length > 0,
          {
            timeout: 8000,
          },
        )
        .catch(() => {});
      const text = await page.evaluate(() => document.body.innerText);
      const blocked = /restringido|solo administrador|coordinador/i.test(text);
      if (!blocked) failures.push('Panel RBAC: coordinador was NOT blocked from /pagos');
      rbac.panelCoordinadorBlockedPagos = blocked;
      await ctx.close();
    }

    // RBAC Check 2: operadores authenticated placa_blanca hitting /home redirects to /cali
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await ctx.addInitScript(() => {
        window.localStorage.setItem(
          'domix_sesion',
          JSON.stringify({ token: 'audit-pb-token', role: 'courier', profileId: 'pb-1' }),
        );
      });
      await ctx.route('**/rest/v1/**', async (route) => {
        const req = route.request();
        const corsHeaders = {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        };
        if (req.method() === 'OPTIONS') {
          await route.fulfill({ status: 204, headers: corsHeaders, body: '' });
          return;
        }
        const url = req.url();
        if (url.includes('/rpc/validar_sesion')) {
          await route.fulfill({
            status: 200,
            headers: corsHeaders,
            contentType: 'application/json',
            body: JSON.stringify([
              { ok: true, profile_id: 'pb-1', nombre: 'Placa', rol: 'courier' },
            ]),
          });
          return;
        }
        if (url.includes('/vehicles')) {
          await route.fulfill({
            status: 200,
            headers: corsHeaders,
            contentType: 'application/json',
            body: JSON.stringify({ vehicle_type: 'placa_blanca' }),
          });
          return;
        }
        await route.fulfill({
          status: 200,
          headers: corsHeaders,
          contentType: 'application/json',
          body: JSON.stringify([]),
        });
      });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URLS.operadores}/home`, { waitUntil: 'load', timeout: 15000 });
      await page
        .waitForFunction(() => window.location.pathname === '/cali', { timeout: 6000 })
        .catch(() => {});
      const finalPath = new URL(page.url()).pathname;
      const redirected = finalPath === '/cali';
      if (!redirected) {
        failures.push(`Operadores PlacaBlancaGate: expected redirect to /cali, got ${finalPath}`);
      }
      rbac.operadoresPlacaBlancaRedirectCali = redirected;
      await ctx.close();
    }

    // Responsive check on negocios mobile (390x844)
    {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URLS.negocios}/`, { waitUntil: 'load', timeout: 15000 });
      await page
        .waitForFunction(
          () => (document.getElementById('root')?.innerText || '').trim().length > 0,
          {
            timeout: 8000,
          },
        )
        .catch(() => {});
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      if (scrollWidth > clientWidth + 2) {
        failures.push(`negocios mobile overflow: ${scrollWidth} > ${clientWidth}`);
      }
      rbac.negociosMobileResponsive = scrollWidth <= clientWidth + 2;
      await ctx.close();
    }
  } finally {
    await browser.close();
  }

  return { screenResults, rbac };
}

const config = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'tools/transpile/screens.config.json'), 'utf8'),
);

const shouldSpawn = process.argv.includes('--spawn');
let cluster = null;
if (shouldSpawn) {
  cluster = await startAllServers();
}

const failures = [];
try {
  const api = await auditApi(failures);
  const seoAndStatic = await auditStaticAndSeo(failures);
  const { screenResults, rbac } = await auditScreensAndRbac(config, failures);

  const report = {
    ok: failures.length === 0,
    totalScreensAudited: screenResults.length,
    failures,
    api,
    seoAndStatic,
    rbac,
  };
  console.log(JSON.stringify(report, null, 2));
  if (failures.length > 0) process.exitCode = 1;
} finally {
  if (cluster) await cluster.close();
}
