import type { PaginaSeo } from '@domix/ui/seo';

export const SITIO = 'https://domixmensajeria.com';

/** Páginas que deben aparecer en Google, cada una con su propio título y descripción. */
export const PAGINAS: Record<string, PaginaSeo> = {
  '/': {
    titulo: 'Domicilios y mensajería en Buenaventura y Cali | Domix',
    descripcion:
      'Pide domicilios desde $6.000, mandados desde $5.000, viajes y encomiendas Buenaventura ⇄ Cali. Sigue tu pedido en el mapa y paga en línea o en efectivo.',
  },
  '/servicios': {
    titulo: 'Servicios y precios: domicilios, mandados y viajes | Domix',
    descripcion:
      'Mira todos los servicios de Domix en Buenaventura y Cali con su precio: domicilios, mandados, viajes en placa blanca, encomiendas y bodega.',
  },
  '/pedir': {
    titulo: 'Pedir domicilio en Buenaventura desde $6.000 | Domix',
    descripcion:
      'Escribe dónde recogemos y dónde entregamos, mira el precio antes de pedir y sigue la moto en el mapa hasta tu puerta.',
  },
  '/cali': {
    titulo: 'Viajes Buenaventura a Cali desde $60.000 | Domix',
    descripcion:
      'Reserva tu puesto en carro de placa blanca entre Buenaventura y Cali. Elige la silla, abona el 30% en línea y paga el resto al conductor.',
  },
  '/cali/encomienda': {
    titulo: 'Encomiendas Buenaventura a Cali desde $26.000 | Domix',
    descripcion:
      'Envía cajas y paquetes entre Buenaventura y Cali. Pon las medidas, mira el precio al instante y entrega con código de seguridad.',
  },
  '/masiva': {
    titulo: 'Distribución masiva para tiendas desde $4.000 | Domix',
    descripcion:
      'Agenda la recogida de tus pedidos y los repartimos el mismo día en Buenaventura. El precio por envío baja según la cantidad.',
  },
  '/logistica': {
    titulo: 'Bodega y logística en Buenaventura para negocios | Domix',
    descripcion:
      'Guarda tu inventario desde $1.000 por unidad al mes y despacha a tus clientes en Buenaventura y Cali sin tener bodega propia.',
  },
  '/legal': {
    titulo: 'Legal, privacidad y devoluciones | Domix',
    descripcion:
      'Términos, tratamiento de datos, devoluciones, cookies y cómo eliminar tus datos en Domix, explicado en palabras sencillas.',
  },
  '/terminos': {
    titulo: 'Términos y condiciones | Domix',
    descripcion: 'Condiciones de los servicios de domicilios, viajes y encomiendas de Domix.',
  },
  '/privacidad': {
    titulo: 'Política de privacidad | Domix',
    descripcion: 'Cómo Domix cuida y usa tus datos personales, según la Ley 1581 de 2012.',
  },
};
