import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { etiquetasPantalla, type Paquete } from './fuentes';

interface Pagina {
  titulo: string;
  descripcion: string;
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Publica un HTML propio por página (título, descripción, canónico y texto sin JavaScript) y el
 * sitemap. Así Google indexa cada servicio y WhatsApp muestra la vista previa correcta.
 */
export function seoPaginas(
  sitio: string,
  paginas: Record<string, Pagina>,
  pantallas: Record<string, [string, (string | RegExp)?]> = {},
) {
  let salida = 'dist';
  return {
    name: 'domix-seo-paginas',
    apply: 'build' as const,
    configResolved: (c: { root: string; build: { outDir: string } }) => {
      salida = join(c.root, c.build.outDir);
    },
    writeBundle(_opciones: unknown, paquete: Paquete) {
      const base = readFileSync(join(salida, 'index.html'), 'utf8');
      const enlaces = Object.entries(paginas)
        .map(([r, p]) => `<li><a href="${r}">${esc(p.titulo)}</a></li>`)
        .join('');
      const poner = (html: string, re: RegExp, valor: string) => {
        if (!re.test(html)) throw new Error(`SEO: falta ${re} en index.html`);
        return html.replace(re, (_, a: string, b: string) => `${a}${esc(valor)}${b}`);
      };
      for (const [ruta, p] of Object.entries(paginas)) {
        let h = poner(base, /(<title>)[^<]*(<\/title>)/, p.titulo);
        h = poner(h, /(<meta\s+name="description"\s+content=")[^"]*(")/, p.descripcion);
        h = poner(h, /(<link rel="canonical" href=")[^"]*(")/, sitio + ruta);
        h = poner(h, /(<meta property="og:url" content=")[^"]*(")/, sitio + ruta);
        h = poner(h, /(<meta\s+property="og:title"\s+content=")[^"]*(")/, p.titulo);
        h = poner(h, /(<meta\s+property="og:description"\s+content=")[^"]*(")/, p.descripcion);
        h = h.replace(
          /(<div id="root">[\s\S]*?<\/div>\s*<\/div>)/,
          `$1<noscript><h1>${esc(p.titulo)}</h1><p>${esc(p.descripcion)}</p><ul>${enlaces}</ul></noscript>`,
        );
        const antes = h;
        const pantalla = pantallas[ruta];
        if (pantalla)
          h = h.replace('</title>', `</title>${etiquetasPantalla(paquete, ...pantalla).join('')}`);
        if (pantalla && h === antes) throw new Error(`Precarga: no aparece ${pantalla[0]}`);
        const archivo = join(salida, ruta === '/' ? 'index.html' : `${ruta.slice(1)}.html`);
        mkdirSync(dirname(archivo), { recursive: true });
        writeFileSync(archivo, h);
      }
      writeFileSync(
        join(salida, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(
          paginas,
        )
          .map((r) => `  <url><loc>${sitio}${r}</loc></url>`)
          .join('\n')}\n</urlset>\n`,
      );
    },
  };
}
