#!/usr/bin/env node
/** One-shot scaffolder for the four Vite apps + shared ui/assets packages. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const w = (rel, content) => {
  const p = path.join(repo, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
};
const config = JSON.parse(
  fs.readFileSync(path.join(repo, 'tools/transpile/screens.config.json'), 'utf8'),
);

// ── packages/assets ──
w(
  'packages/assets/package.json',
  JSON.stringify(
    {
      name: '@domix/assets',
      version: '0.1.0',
      private: true,
      type: 'module',
      exports: { '.': './src/index.ts' },
    },
    null,
    2,
  ) + '\n',
);
w(
  'packages/assets/tsconfig.json',
  JSON.stringify({ extends: '../../tsconfig.base.json', include: ['src'] }, null, 2) + '\n',
);

// ── packages/ui ──
const design = fs.readFileSync(path.join(repo, 'design/Main.dc.html'), 'utf8');
const css = /<style>([\s\S]*?)<\/style>/.exec(design)[1];
const END = 'input[type=range]{accent-color:#6E8F52}';
const boiler = css
  .slice(0, css.indexOf(END) + END.length)
  .replace(/\}(@|body|a\{|button|input)/g, '}\n$1')
  .replace(
    'input[type=range]{accent-color:#6E8F52}',
    ':where(input[type=range]){accent-color:#6E8F52}',
  );
w(
  'packages/ui/src/global.css',
  `@import '@fontsource/manrope/400.css';
@import '@fontsource/manrope/500.css';
@import '@fontsource/manrope/600.css';
@import '@fontsource/manrope/700.css';

/* Base lifted verbatim from the design export (keyframes, focus ring, reduced motion). */
${boiler}

html,
body,
#root {
  min-height: 100%;
}
body {
  background: #fff;
  -webkit-text-size-adjust: 100%;
  -webkit-tap-highlight-color: transparent;
}
`,
);
w(
  'packages/ui/src/PhoneViewport.module.css',
  `.viewport {
  min-height: 100dvh;
  display: flex;
  justify-content: center;
  background: #e9e5dd;
}
.frame {
  position: relative;
  width: 100%;
  max-width: 430px;
  height: 100dvh;
  overflow: hidden;
  background: #fff;
}
`,
);
w(
  'packages/ui/src/PhoneViewport.tsx',
  `import type { ReactNode } from 'react';
import styles from './PhoneViewport.module.css';

/** Contenedor de pantallas móviles: ocupa 100dvh en celular y se centra (sin carcasa) en pantallas grandes. */
export function PhoneViewport({ children }: { children: ReactNode }) {
  return (
    <div className={styles.viewport}>
      <div className={styles.frame}>{children}</div>
    </div>
  );
}
`,
);
w('packages/ui/src/index.ts', `export { PhoneViewport } from './PhoneViewport';\n`);
w(
  'packages/ui/package.json',
  JSON.stringify(
    {
      name: '@domix/ui',
      version: '0.1.0',
      private: true,
      type: 'module',
      exports: { '.': './src/index.ts', './global.css': './src/global.css' },
      scripts: { typecheck: 'tsc -p tsconfig.json' },
    },
    null,
    2,
  ) + '\n',
);
w(
  'packages/ui/tsconfig.json',
  JSON.stringify({ extends: '../../tsconfig.base.json', include: ['src'] }, null, 2) + '\n',
);

// ── apps ──
const pwa = new Set(['cliente', 'operadores']);
const titles = {
  cliente: 'Domix · Mensajería y logística',
  negocios: 'Domix para negocios',
  operadores: 'Domix · App de conductores',
  panel: 'Domix · Panel de operaciones',
};
const theme = { cliente: '#F7F5F1', negocios: '#FFFFFF', operadores: '#0F1B2A', panel: '#FFFFFF' };

for (const [app, def] of Object.entries(config.apps)) {
  const base = `apps/${app}`;
  w(
    `${base}/package.json`,
    JSON.stringify(
      {
        name: `@domix/${app}`,
        version: '0.1.0',
        private: true,
        type: 'module',
        scripts: {
          dev: 'vite',
          build: 'tsc -p tsconfig.json && vite build',
          preview: 'vite preview',
          typecheck: 'tsc -p tsconfig.json',
          deploy: 'pnpm build && wrangler deploy',
        },
      },
      null,
      2,
    ) + '\n',
  );
  w(
    `${base}/tsconfig.json`,
    JSON.stringify(
      {
        extends: '../../tsconfig.base.json',
        compilerOptions: { types: ['vite/client'] },
        include: ['src', 'vite.config.ts'],
      },
      null,
      2,
    ) + '\n',
  );
  w(
    `${base}/index.html`,
    `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="${theme[app]}" />
    <meta name="description" content="${titles[app]}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <title>${titles[app]}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
  );
  w(
    `${base}/public/favicon.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0E2238"/><path d="M18 18h14a14 14 0 0 1 0 28H18z" fill="#F7F5F1"/><circle cx="46" cy="46" r="5" fill="#6E8F52"/></svg>\n`,
  );
  w(
    `${base}/wrangler.jsonc`,
    `{
  // Workers Static Assets (SPA). Deploy: \`pnpm --filter @domix/${app} deploy\`
  "$schema": "../../node_modules/wrangler/config-schema.json",
  "name": "domix-${app}",
  "compatibility_date": "2026-12-17",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "single-page-application"
  },
  "routes": [{ "pattern": "${def.host}", "custom_domain": true }],
  "observability": { "enabled": true, "traces": { "enabled": true } }
}
`,
  );
  const plugins = pwa.has(app) ? `import { VitePWA } from 'vite-plugin-pwa';\n` : '';
  w(
    `${base}/vite.config.ts`,
    `import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
${plugins}
export default defineConfig({
  plugins: [react()],
  server: { port: ${{ cliente: 3001, operadores: 3002, panel: 3000, negocios: 3003 }[app]} },
  build: { target: 'es2022', sourcemap: true },
});
`,
  );
  w(
    `${base}/src/main.tsx`,
    `import '@domix/ui/global.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const root = document.getElementById('root');
if (!root) throw new Error('#root no encontrado');
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`,
  );
  w(
    `${base}/src/App.tsx`,
    `import { PhoneViewport } from '@domix/ui';
import { Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { screenRoutes } from './screen-routes';

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          {screenRoutes.map(({ path, Component, layout }) => (
            <Route
              key={path}
              path={path}
              element={
                layout === 'phone' ? (
                  <PhoneViewport>
                    <Component />
                  </PhoneViewport>
                ) : (
                  <Component />
                )
              }
            />
          ))}
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
`,
  );
}
console.log('scaffolded');
