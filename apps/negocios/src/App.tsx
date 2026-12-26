import { ScreenRouter } from '@domix/ui';
import { useSeo, type PaginaSeo } from '@domix/ui/seo';
import { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router';
import { ARTICULOS } from '@domix/core/blog';
import { screenRoutes } from './screen-routes';

const SITIO = 'https://negocios.domixmensajeria.com';
const PAGINAS: Record<string, PaginaSeo> = {
  '/': {
    titulo: 'Domix para negocios | Entregas, bodega y envíos a Cali',
    descripcion:
      'Tú vendes, Domix entrega. Domicilios desde $6.000, rutas de hasta 60 entregas desde $4.000, bodega y envíos entre Buenaventura y Cali.',
  },
  '/empresas': {
    titulo: 'Bodega y envíos para empresas en Buenaventura y Cali | Domix',
    descripcion:
      'Guardamos, empacamos y entregamos lo que vendes. Inventario al día, etiquetas, API y factura electrónica en cada envío. Sin arriendo ni mínimos.',
  },
  '/repartidores': {
    titulo: 'Trabaja con tu moto en Buenaventura | Domix',
    descripcion:
      'Gana el 60% de cada entrega. Te conectas cuando quieras, ves cuánto ganas antes de aceptar y retiras a Nequi, DaviPlata o Bancolombia.',
  },
  '/conductores': {
    titulo: 'Trabaja con tu placa blanca a Cali | Domix',
    descripcion:
      'Gana el 90% de cada pasajero entre Buenaventura y Cali. Tomas un turno, vendes los puestos y completas con paquetes.',
  },
  '/blog': {
    titulo: 'Blog para empresas, repartidores y conductores | Domix',
    descripcion:
      'Consejos prácticos para empacar, manejar inventario, repartir en moto y viajar entre Buenaventura y Cali.',
  },
  ...Object.fromEntries(
    ARTICULOS.map((a) => [
      `/blog/${a.slug}`,
      { titulo: `${a.titulo} | Domix`, descripcion: a.resumen },
    ]),
  ),
};

/** Título de cada página, y arriba de todo al pasar de una a otra. */
function Pagina() {
  const { pathname, hash } = useLocation();
  useSeo(SITIO, PAGINAS, pathname);
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <Pagina />
      <ScreenRouter routes={screenRoutes} fallbackPath="/" />
    </BrowserRouter>
  );
}
