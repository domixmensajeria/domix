import { useEffect } from 'react';

export interface PaginaSeo {
  titulo: string;
  descripcion: string;
  /** Imagen al compartir: la dibuja `tools/portadas-og.mjs`. `*así*` va resaltado. */
  portada: {
    foto: string;
    frase: string;
    tono?: 'lima' | 'sol' | 'coral' | 'crema';
    sello?: string;
  };
  /** Pantalla de una persona o del equipo: tiene título e imagen, pero no sale en Google. */
  privada?: boolean;
  /** Otra dirección que es la oficial de este mismo contenido. */
  canonica?: string;
}

/** `/cali/encomienda` → `cali-encomienda`. */
export const nombreOg = (ruta: string) =>
  ruta === '/' ? 'inicio' : ruta.slice(1).replace(/\//g, '-');

/** La ficha de una dirección: exacta, o la de su sección (`/seguimiento/abc` → `/seguimiento`). */
export function fichaDe(paginas: Record<string, PaginaSeo>, ruta: string) {
  let r = ruta.replace(/\/+$/, '') || '/';
  while (r) {
    const p = paginas[r];
    // La portada del sitio solo describe la portada.
    if (p && (r !== '/' || ruta === '/')) return { ruta: r, p };
    r = r.slice(0, r.lastIndexOf('/'));
  }
  return null;
}

/** Al navegar dentro de la app, la pestaña, el enlace oficial y la imagen siguen a la página. */
export function useSeo(sitio: string, paginas: Record<string, PaginaSeo>, ruta: string) {
  useEffect(() => {
    const f = fichaDe(paginas, ruta) ?? (paginas['/'] ? { ruta: '/', p: paginas['/'] } : null);
    if (!f) return;
    const { p } = f;
    const url = sitio + (p.canonica ?? f.ruta);
    const poner = (q: string, a: string, v: string) =>
      document.querySelector(q)?.setAttribute(a, v);
    document.title = p.titulo;
    poner('meta[name="description"]', 'content', p.descripcion);
    poner(
      'meta[name="robots"]',
      'content',
      p.privada ? 'noindex, nofollow' : 'index, follow, max-image-preview:large',
    );
    poner('link[rel="canonical"]', 'href', url);
    poner('meta[property="og:url"]', 'content', url);
    poner('meta[property="og:title"]', 'content', p.titulo);
    poner('meta[property="og:description"]', 'content', p.descripcion);
    poner('meta[property="og:image"]', 'content', `${sitio}/og/${nombreOg(f.ruta)}.jpg`);
  }, [sitio, paginas, ruta]);
}
