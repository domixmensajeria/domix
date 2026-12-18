#!/usr/bin/env node
/**
 * Visual regression: renders every design artboard (design/*.dc.html) and the matching React
 * route, then pixel-diffs them. Usage:
 *   node tools/visual/run.mjs [--only=Pedir,Main] [--threshold=0.002]
 * Requires: design server (started here) + the app dev servers (pnpm dev:cliente, …) running.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pixelmatch from 'pixelmatch';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../..');
const designDir = path.join(repo, 'design');
const outDir = path.join(here, '__screens__');
const config = JSON.parse(
  fs.readFileSync(path.join(repo, 'tools/transpile/screens.config.json'), 'utf8'),
);
const canvas = JSON.parse(fs.readFileSync(path.join(designDir, 'canvas.json'), 'utf8'));
const boards = Object.fromEntries(canvas.artboards.map((a) => [a.file, a]));

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d;
const serveDist = process.argv.includes('--serve');
const only = arg('only', '')?.split(',').filter(Boolean);
const threshold = Number(arg('threshold', '0.002'));
const PORTS = { cliente: 3001, operadores: 3002, panel: 3000, negocios: 3003 };
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json',
  '.css': 'text/css; charset=utf-8',
};

const servers = [];
servers.push(
  http
    .createServer((req, res) => {
      const p = path.join(designDir, decodeURIComponent(req.url.split('?')[0]));
      if (!p.startsWith(designDir) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
        res.writeHead(404);
        return res.end();
      }
      res.writeHead(200, { 'content-type': MIME[path.extname(p)] ?? 'application/octet-stream' });
      fs.createReadStream(p).pipe(res);
    })
    .listen(4100),
);

if (serveDist) {
  for (const [app, port] of Object.entries(PORTS)) {
    const distDir = path.join(repo, 'apps', app, 'dist');
    servers.push(
      http
        .createServer((req, res) => {
          const clean = decodeURIComponent(req.url.split('?')[0]);
          let target = path.join(distDir, clean === '/' ? 'index.html' : clean);
          if (
            !target.startsWith(distDir) ||
            !fs.existsSync(target) ||
            fs.statSync(target).isDirectory()
          ) {
            target = path.join(distDir, 'index.html');
          }
          res.writeHead(200, {
            'content-type': MIME[path.extname(target)] ?? 'application/octet-stream',
          });
          fs.createReadStream(target).pipe(res);
        })
        .listen(port),
    );
  }
}

const chromePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].find((p) => p && fs.existsSync(p));
const browser = await chromium.launch({
  ...(chromePath ? { executablePath: chromePath } : {}),
  headless: true,
});
fs.mkdirSync(outDir, { recursive: true });

const settle = async (page) => {
  await page.waitForLoadState('networkidle');
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      Array.from(document.images).map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise((r) => {
              img.onload = r;
              img.onerror = r;
            }),
      ),
    );
  });
  await page.waitForTimeout(400);
};

const tasks = [];
for (const [app, def] of Object.entries(config.apps)) {
  for (const [screen, route] of Object.entries(def.screens)) {
    if (!only.length || only.includes(screen)) tasks.push({ app, screen, route });
  }
}

const results = [];
let cursor = 0;
const workers = Array.from({ length: Math.min(4, Math.max(1, tasks.length)) }, async () => {
  while (cursor < tasks.length) {
    const { app, screen, route } = tasks[cursor++];
    const file = `${screen}.dc.html`;
    const board = boards[file];
    const viewport = { width: board.w, height: board.h };
    const ctx = await browser.newContext({
      viewport,
      reducedMotion: 'reduce',
      deviceScaleFactor: 1,
    });
    const shot = async (url, name) => {
      const page = await ctx.newPage();
      await page.goto(url);
      await settle(page);
      const phone = board.w === 390;
      const buf = await page.screenshot({ fullPage: !phone, animations: 'disabled' });
      fs.writeFileSync(path.join(outDir, name), buf);
      await page.close();
      return PNG.sync.read(buf);
    };
    try {
      const a = await shot(`http://localhost:4100/${file}`, `${screen}.design.png`);
      const b = await shot(
        `http://localhost:${PORTS[app]}${route.replace(':code', 'DX-TEST').replace(':codigo', 'TEST')}`,
        `${screen}.react.png`,
      );
      const w = Math.max(a.width, b.width);
      const h = Math.max(a.height, b.height);
      const pad = (img) => {
        const o = new PNG({ width: w, height: h, colorType: 6 });
        o.data.fill(255);
        PNG.bitblt(img, o, 0, 0, img.width, img.height, 0, 0);
        return o;
      };
      const A = pad(a);
      const B = pad(b);
      const diff = new PNG({ width: w, height: h });
      const bad = pixelmatch(A.data, B.data, diff.data, w, h, { threshold: 0.1 });
      fs.writeFileSync(path.join(outDir, `${screen}.diff.png`), PNG.sync.write(diff));
      const ratio = bad / (w * h);
      results.push({
        screen,
        ratio,
        size: `${a.width}x${a.height} vs ${b.width}x${b.height}`,
        ok: ratio <= threshold && a.width === b.width && a.height === b.height,
      });
    } catch (e) {
      results.push({
        screen,
        ratio: 1,
        size: 'ERR',
        ok: false,
        err: String(e.message).split('\n')[0],
      });
    }
    await ctx.close();
  }
});
await Promise.all(workers);
await browser.close();
for (const s of servers) s.close();

results.sort((x, y) => y.ratio - x.ratio);
for (const r of results)
  console.log(
    `${r.ok ? 'PASS' : 'FAIL'}  ${(r.ratio * 100).toFixed(3).padStart(7)}%  ${r.screen.padEnd(18)} ${r.size} ${r.err ?? ''}`,
  );
const failed = results.filter((r) => !r.ok).length;
console.log(
  `\n${results.length - failed}/${results.length} within ${(threshold * 100).toFixed(2)}%`,
);
process.exit(failed ? 1 : 0);
