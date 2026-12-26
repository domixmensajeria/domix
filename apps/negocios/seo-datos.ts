import { ARTICULOS, deTema, TEMAS, type Tema } from '../../packages/core/src/blog';
import { esc, NEGOCIO, preguntas, servicio, type ExtraSeo } from '../../tools/seo-paginas';
import { PREGUNTAS, PREGUNTAS_CARRO, PREGUNTAS_EMPRESA, PREGUNTAS_MOTO } from './src/preguntas';

const SITIO = 'https://negocios.domixmensajeria.com';
const faq = (l: ReadonlyArray<readonly [string, string]>) =>
  `<section><h2>Preguntas frecuentes</h2>${l.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('')}</section>`;
const notas = (l: readonly (typeof ARTICULOS)[number][]) =>
  `<ul>${l.map((a) => `<li><a href="/blog/${a.slug}">${esc(a.titulo)}</a>. ${esc(a.resumen)}</li>`).join('')}</ul>`;

export const EXTRAS: Record<string, ExtraSeo> = {
  '/': { miga: 'Domix para negocios', datos: [preguntas(PREGUNTAS)], contenido: faq(PREGUNTAS) },
  '/empresas': {
    miga: 'Empresas',
    datos: [
      servicio('Bodega, empaque y envíos para empresas', 'Logística para comercio', 1000),
      preguntas(PREGUNTAS_EMPRESA),
    ],
    contenido: faq(PREGUNTAS_EMPRESA),
  },
  '/repartidores': {
    miga: 'Repartidores',
    datos: [preguntas(PREGUNTAS_MOTO)],
    contenido: faq(PREGUNTAS_MOTO),
  },
  '/conductores': {
    miga: 'Conductores',
    datos: [preguntas(PREGUNTAS_CARRO)],
    contenido: faq(PREGUNTAS_CARRO),
  },
  '/blog': { miga: 'Blog', contenido: notas(ARTICULOS) },
  ...Object.fromEntries(
    (Object.keys(TEMAS) as Tema[]).map((t) => [
      `/blog/${t}`,
      { miga: TEMAS[t].nombre, contenido: notas(deTema(t)) },
    ]),
  ),
  ...Object.fromEntries(
    ARTICULOS.map((a) => [
      `/blog/${a.slug}`,
      {
        miga: a.titulo,
        datos: [
          {
            '@type': 'BlogPosting',
            headline: a.titulo,
            description: a.resumen,
            image: [`${SITIO}/og/blog-${a.slug}.jpg`, `${SITIO}/fotos/hd/${a.foto}.webp`],
            datePublished: '2026-12-26',
            dateModified: '2026-12-26',
            articleSection: TEMAS[a.tema].nombre,
            inLanguage: 'es-CO',
            mainEntityOfPage: `${SITIO}/blog/${a.slug}`,
            author: { '@type': 'Organization', name: 'Domix', url: 'https://domixmensajeria.com/' },
            publisher: {
              '@type': 'Organization',
              name: 'Domix Mensajería y Logística',
              logo: { '@type': 'ImageObject', url: NEGOCIO.logo },
            },
          },
        ],
        contenido: a.bloques
          .map(
            (b) =>
              `<section><h2>${esc(b.h)}</h2>${(b.p ?? []).map((x) => `<p>${esc(x)}</p>`).join('')}${b.li ? `<ul>${b.li.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</section>`,
          )
          .join(''),
      },
    ]),
  ),
};
