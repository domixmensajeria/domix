import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function parseHeadersFile(filePath) {
  const rules = [];
  if (!fs.existsSync(filePath)) return rules;
  let current = null;
  for (const raw of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      current = { pattern: line.trim(), headers: [] };
      rules.push(current);
    } else if (current) {
      const colon = line.indexOf(':');
      if (colon > 0) {
        current.headers.push([line.slice(0, colon).trim(), line.slice(colon + 1).trim()]);
      }
    }
  }
  return rules;
}

function matchHeaders(rules, urlPath) {
  const out = {};
  for (const rule of rules) {
    const regexStr =
      '^' +
      rule.pattern
        .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*') +
      '$';
    if (new RegExp(regexStr).test(urlPath)) {
      for (const [k, v] of rule.headers) out[k] = v;
    }
  }
  return out;
}

function parseEnvFile(filePath) {
  const map = {};
  if (!fs.existsSync(filePath)) return map;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq < 1) continue;
    const k = trimmed.slice(0, eq).trim();
    let v = trimmed.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    map[k] = v;
  }
  return map;
}

function parseJsonc(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const stripped = raw
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/,\s*([\]}])/g, '$1');
  return JSON.parse(stripped);
}

async function loadEsbuild() {
  const pnpmDir = path.join(ROOT, 'node_modules/.pnpm');
  if (fs.existsSync(pnpmDir)) {
    const dirs = fs.readdirSync(pnpmDir).filter((d) => d.startsWith('esbuild@'));
    for (const d of dirs) {
      const candidate = path.join(pnpmDir, d, 'node_modules/esbuild/lib/main.js');
      if (fs.existsSync(candidate)) {
        return import(pathToFileURL(candidate).href);
      }
    }
  }
  return import('esbuild');
}

function createStaticServer(distDir, port, name) {
  if (!fs.existsSync(distDir)) {
    throw new Error(`No existe dist para ${name}: ${distDir}. Ejecuta pnpm build primero.`);
  }
  const headerRules = parseHeadersFile(path.join(distDir, '_headers'));
  const resolvedDist = path.resolve(distDir);

  const server = http.createServer((req, res) => {
    const urlObj = new URL(req.url || '/', `http://127.0.0.1:${port}`);
    let urlPath = decodeURIComponent(urlObj.pathname);
    if (urlPath === '/') urlPath = '/index.html';

    let filePath = path.resolve(resolvedDist, `.${urlPath}`);
    if (!filePath.startsWith(resolvedDist)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }

    if (!fs.existsSync(filePath)) {
      if (path.extname(urlPath)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not found');
        return;
      }
      filePath = path.join(resolvedDist, 'index.html');
      urlPath = '/index.html';
    }

    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const headers = {
      ...matchHeaders(headerRules, urlPath),
      'Content-Type': mime,
    };
    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      resolve({ name, port, url: `http://127.0.0.1:${port}`, server });
    });
  });
}

async function createApiServer(port) {
  const esbuild = await loadEsbuild();
  const entry = path.join(ROOT, 'workers/api/src/index.ts');
  const outFile = path.join(os.tmpdir(), `domix-api-worker-${process.pid}.mjs`);

  await esbuild.build({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'esm',
    outfile: outFile,
    conditions: ['worker', 'node', 'module', 'import', 'default'],
  });

  const workerMod = await import(`${pathToFileURL(outFile).href}?t=${Date.now()}`);
  const worker = workerMod.default;
  const wranglerCfg = parseJsonc(path.join(ROOT, 'workers/api/wrangler.jsonc'));
  const devVars = parseEnvFile(path.join(ROOT, 'workers/api/.dev.vars'));
  const env = { ...(wranglerCfg.vars || {}), ...devVars };

  const server = http.createServer(async (req, res) => {
    try {
      const url = `http://127.0.0.1:${port}${req.url || '/'}`;
      const method = req.method || 'GET';
      const chunks = [];
      if (method !== 'GET' && method !== 'HEAD') {
        for await (const chunk of req) chunks.push(chunk);
      }
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (Array.isArray(v)) {
          for (const item of v) headers.append(k, item);
        } else if (v !== undefined) {
          headers.set(k, v);
        }
      }
      const webReq = new Request(url, { method, headers, body });
      const ctx = {
        waitUntil(p) {
          Promise.resolve(p).catch(() => {});
        },
        passThroughOnException() {},
      };
      const webRes = await worker.fetch(webReq, env, ctx);
      const resHeaders = {};
      webRes.headers.forEach((v, k) => {
        resHeaders[k] = v;
      });
      res.writeHead(webRes.status, resHeaders);
      const buf = Buffer.from(await webRes.arrayBuffer());
      res.end(buf);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : 'server_error' }));
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => {
      resolve({
        name: 'api',
        port,
        url: `http://127.0.0.1:${port}`,
        server,
        cleanup: () => {
          try {
            fs.unlinkSync(outFile);
          } catch {
            // ignore
          }
        },
      });
    });
  });
}

export async function startAllServers() {
  const handles = await Promise.all([
    createStaticServer(path.join(ROOT, 'apps/panel/dist'), 3000, 'panel'),
    createStaticServer(path.join(ROOT, 'apps/cliente/dist'), 3001, 'cliente'),
    createStaticServer(path.join(ROOT, 'apps/operadores/dist'), 3002, 'operadores'),
    createStaticServer(path.join(ROOT, 'apps/negocios/dist'), 3003, 'negocios'),
    createApiServer(8787),
  ]);

  return {
    handles,
    async close() {
      await Promise.all(
        handles.map(
          (h) =>
            new Promise((resolve) => {
              h.server.close(() => {
                h.cleanup?.();
                resolve();
              });
            }),
        ),
      );
    },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cluster = await startAllServers();
  const summary = cluster.handles.map((h) => ({ name: h.name, port: h.port, url: h.url }));
  console.log(`DOMIX_SERVERS_READY ${JSON.stringify(summary)}`);
  const shutdown = async () => {
    await cluster.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
