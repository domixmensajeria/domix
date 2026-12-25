import type { PaginaSeo } from '@domix/ui/seo';

export const SITIO = 'https://app.domixmensajeria.com';

export const PAGINAS: Record<string, PaginaSeo> = {
  '/': {
    titulo: 'Domix Conductores: entra a tu cuenta de repartidor',
    descripcion:
      'Entra a tu cuenta de repartidor en moto o conductor de placa blanca y recibe servicios en Buenaventura y Cali.',
  },
  '/registro': {
    titulo: 'Trabaja como repartidor o conductor en Buenaventura | Domix',
    descripcion:
      'Regístrate con tu moto y gana el 60% de cada servicio, o con tu placa blanca y gana el 90% de cada viaje Buenaventura ⇄ Cali.',
  },
};
