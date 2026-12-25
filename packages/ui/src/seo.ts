import { useEffect } from 'react';

export interface PaginaSeo {
  titulo: string;
  descripcion: string;
}

/** Al navegar dentro de la app, la pestaña y el enlace canónico siguen a la página. */
export function useSeo(sitio: string, paginas: Record<string, PaginaSeo>, ruta: string) {
  useEffect(() => {
    const p = paginas[ruta];
    const base = paginas['/'];
    if (!base) return;
    document.title = (p ?? base).titulo;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', (p ?? base).descripcion);
    document
      .querySelector('link[rel="canonical"]')
      ?.setAttribute('href', `${sitio}${p ? ruta : '/'}`);
  }, [sitio, paginas, ruta]);
}
