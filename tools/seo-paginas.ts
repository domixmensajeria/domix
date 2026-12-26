import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { nombreOg, type PaginaSeo } from '../packages/ui/src/seo';
import { etiquetasPantalla, type Paquete } from './fuentes';

/** Lo que solo necesitan los buscadores: no viaja en la app. */
export interface ExtraSeo {
  /** Bloques de datos de schema.org propios de la página. */
  datos?: object[];
  /** Texto completo en HTML para quien lee sin JavaScript. */
  contenido?: string;
  /** Nombre corto en la ruta de navegación. */
  miga?: string;
}
export interface OpcionesSeo {
  pantallas?: Record<string, [string, (string | RegExp)?]>;
  extras?: Record<string, ExtraSeo>;
  /** Fecha de publicación para el mapa del sitio. */
  fecha?: string;
}

export const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const NEGOCIO = {
  '@type': ['CourierService', 'LocalBusiness'],
  '@id': 'https://domixmensajeria.com/#domix',
  name: 'Domix Mensajería y Logística',
  legalName: 'Domix Mensajería & Logística S.A.S.',
  url: 'https://domixmensajeria.com/',
  logo: 'https://domixmensajeria.com/icon-512.png',
  image: 'https://domixmensajeria.com/og/inicio.jpg',
  telephone: '+573157924906',
  email: 'domixmensajeriasas@gmail.com',
  priceRange: '$',
  currenciesAccepted: 'COP',
  founder: { '@type': 'Person', name: 'Manuelle Angulo' },
  areaServed: [
    { '@type': 'City', name: 'Buenaventura' },
    { '@type': 'City', name: 'Cali' },
  ],
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Buenaventura',
    addressRegion: 'Valle del Cauca',
    addressCountry: 'CO',
  },
  sameAs: ['https://www.instagram.com/domixmensajeria', 'https://www.facebook.com/domixmensajeria'],
};
export const servicio = (nombre: string, tipo: string, desde?: number) => ({
  '@type': 'Service',
  name: nombre,
  serviceType: tipo,
  provider: { '@id': NEGOCIO['@id'] },
  areaServed: NEGOCIO.areaServed,
  ...(desde
    ? {
        offers: {
          '@type': 'Offer',
          priceCurrency: 'COP',
          price: desde,
          priceSpecification: {
            '@type': 'PriceSpecification',
            minPrice: desde,
            priceCurrency: 'COP',
          },
        },
      }
    : {}),
});
export const preguntas = (lista: ReadonlyArray<readonly [string, string]>) => ({
  '@type': 'FAQPage',
  mainEntity: lista.map(([q, a]) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
});

/**
 * Publica un HTML propio por página: título, descripción, dirección oficial, imagen al compartir,
 * datos para buscadores y texto sin JavaScript. También arma el mapa del sitio con sus imágenes.
 */
export function seoPaginas(sitio: string, paginas: Record<string, PaginaSeo>, o: OpcionesSeo = {}) {
  const { pantallas = {}, extras = {} } = o;
  let salida = 'dist';
  const publicas = Object.entries(paginas).filter(([, p]) => !p.privada && !p.canonica);

  const miga = (ruta: string) => {
    const partes = ruta.split('/').filter(Boolean);
    const lista: Array<readonly [string, string]> = [['/', extras['/']?.miga ?? 'Domix']];
    partes.forEach((_, i) => {
      const r = `/${partes.slice(0, i + 1).join('/')}`;
      const p = paginas[r];
      if (p) lista.push([r, extras[r]?.miga ?? p.titulo.split(' | ')[0]!] as const);
    });
    return {
      '@type': 'BreadcrumbList',
      itemListElement: lista.map(([r, n], i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: n,
        item: sitio + r,
      })),
    };
  };

  return {
    name: 'domix-seo-paginas',
    apply: 'build' as const,
    configResolved: (c: { root: string; build: { outDir: string } }) => {
      salida = join(c.root, c.build.outDir);
    },
    writeBundle(_opciones: unknown, paquete: Paquete) {
      const base = readFileSync(join(salida, 'index.html'), 'utf8');
      const enlaces = publicas
        .map(([r, p]) => `<li><a href="${r}">${esc(p.titulo.split(' | ')[0]!)}</a></li>`)
        .join('');
      const poner = (html: string, re: RegExp, valor: string) => {
        if (!re.test(html)) throw new Error(`SEO: falta ${re} en index.html`);
        return html.replace(re, (_, a: string, b: string) => `${a}${esc(valor)}${b}`);
      };
      const meta = (html: string, k: 'name' | 'property', n: string, v: string) =>
        poner(html, new RegExp(`(<meta\\s+${k}="${n}"\\s+content=")[^"]*(")`), v);
      for (const [ruta, p] of Object.entries(paginas)) {
        const x = extras[ruta] ?? {};
        const url = sitio + (p.canonica ?? ruta);
        const foto = `/og/${nombreOg(ruta)}.jpg`;
        if (!existsSync(join(salida, foto)))
          throw new Error(`SEO: falta la imagen ${foto}. Corre tools/portadas-og.mjs`);
        const alt = p.portada.frase.replace(/\*/g, '');
        let h = poner(base, /(<title>)[^<]*(<\/title>)/, p.titulo);
        h = meta(h, 'name', 'description', p.descripcion);
        h = meta(
          h,
          'name',
          'robots',
          p.privada ? 'noindex, nofollow' : 'index, follow, max-image-preview:large',
        );
        h = poner(h, /(<link rel="canonical" href=")[^"]*(")/, url);
        h = meta(h, 'property', 'og:url', url);
        h = meta(h, 'property', 'og:title', p.titulo);
        h = meta(h, 'property', 'og:description', p.descripcion);
        h = meta(h, 'property', 'og:image', sitio + foto);
        h = meta(h, 'property', 'og:image:secure_url', sitio + foto);
        h = meta(h, 'property', 'og:image:alt', alt);
        h = meta(h, 'name', 'twitter:title', p.titulo);
        h = meta(h, 'name', 'twitter:description', p.descripcion);
        h = meta(h, 'name', 'twitter:image', sitio + foto);
        if (ruta.startsWith('/blog/')) h = meta(h, 'property', 'og:type', 'article');
        if (!p.privada) {
          const grafo = [
            ...(ruta === '/' ? [NEGOCIO] : [miga(ruta)]),
            {
              '@type': 'WebPage',
              '@id': url,
              url,
              name: p.titulo,
              description: p.descripcion,
              inLanguage: 'es-CO',
              primaryImageOfPage: {
                '@type': 'ImageObject',
                url: sitio + foto,
                width: 1200,
                height: 630,
              },
            },
            ...(x.datos ?? []),
          ];
          const ld = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': grafo }).replace(/</g, '\\u003c')}</script>`;
          h = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '');
          h = h.replace('</head>', () => `${ld}</head>`);
          const texto = `<noscript><main><h1>${esc(p.titulo.split(' | ')[0]!)}</h1><p>${esc(p.descripcion)}</p>${x.contenido ?? ''}</main><nav><ul>${enlaces}</ul></nav></noscript>`;
          h = h.replace(/(<div id="root">[\s\S]*?<\/div>\s*<\/div>)/, (t: string) => t + texto);
          if (!h.includes(texto)) throw new Error('SEO: no entró el texto sin JavaScript');
        }
        const pantalla = pantallas[ruta];
        if (pantalla) {
          const antes = h;
          h = h.replace('</title>', `</title>${etiquetasPantalla(paquete, ...pantalla).join('')}`);
          if (h === antes) throw new Error(`Precarga: no aparece ${pantalla[0]}`);
        }
        const archivo = join(salida, ruta === '/' ? 'index.html' : `${ruta.slice(1)}.html`);
        mkdirSync(dirname(archivo), { recursive: true });
        writeFileSync(archivo, h);
      }
      if (!publicas.length) return;
      writeFileSync(
        join(salida, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${publicas
          .map(
            ([r]) =>
              `  <url><loc>${sitio}${r}</loc>${o.fecha ? `<lastmod>${o.fecha}</lastmod>` : ''}<image:image><image:loc>${sitio}/og/${nombreOg(r)}.jpg</image:loc></image:image></url>`,
          )
          .join('\n')}\n</urlset>\n`,
      );
    },
  };
}
