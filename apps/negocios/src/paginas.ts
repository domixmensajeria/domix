import { ARTICULOS, TEMAS, type Tema } from '@domix/core/blog';
import type { PaginaSeo } from '@domix/ui/seo';

export const SITIO = 'https://negocios.domixmensajeria.com';
export const TONO = {
  clientes: 'lima',
  repartidores: 'sol',
  conductores: 'coral',
  empresas: 'crema',
} as const;

const BLOG: Record<
  Tema,
  Pick<PaginaSeo, 'titulo' | 'descripcion'> & { foto: string; frase: string }
> = {
  clientes: {
    titulo: 'Consejos para pedir domicilios y viajar a Cali | Blog Domix',
    descripcion:
      'Qué llevar en tu viaje a Cali, cómo enviar un paquete sin sorpresas y cómo pedir para que llegue más rápido.',
    foto: 'viajeros',
    frase: 'Pide y viaja *sin afanes*',
  },
  empresas: {
    titulo: 'Consejos de empaque, inventario y envíos para negocios | Blog Domix',
    descripcion:
      'Cómo empacar, cuánto inventario tener y cómo unir tu factura electrónica con cada envío.',
    foto: 'tienda',
    frase: 'Vende y envía *mejor*',
  },
  repartidores: {
    titulo: 'Consejos para repartidores en moto | Blog Domix',
    descripcion:
      'Cuida tu moto, encuentra tus mejores horas y logra cinco estrellas en cada entrega.',
    foto: 'domi-moto',
    frase: 'Rinde más *en la moto*',
  },
  conductores: {
    titulo: 'Consejos para conductores de placa blanca | Blog Domix',
    descripcion:
      'Cómo llenar el carro a Cali, qué revisar antes de bajar a la vía y cómo lograr que tus pasajeros vuelvan.',
    foto: 'camioneta-via',
    frase: 'Llena tu carro *a Cali*',
  },
};
/** Resalta el final del título: «Cómo salir a Cali *con el carro lleno*». */
const resaltar = (t: string) => {
  const p = t.split(' ');
  const n = Math.max(1, Math.min(3, Math.round(p.length / 3)));
  return `${p.slice(0, -n).join(' ')} *${p.slice(-n).join(' ')}*`;
};

export const PAGINAS: Record<string, PaginaSeo> = {
  '/': {
    titulo: 'Domix para negocios | Entregas, bodega y envíos a Cali',
    descripcion:
      'Tú vendes, Domix entrega. Domicilios desde $6.000, rutas de hasta 60 entregas desde $4.000, bodega y envíos entre Buenaventura y Cali.',
    portada: { foto: 'equipo', frase: 'Tú vendes. *Domix entrega.*' },
  },
  '/empresas': {
    titulo: 'Bodega y envíos para empresas en Buenaventura y Cali | Domix',
    descripcion:
      'Guardamos, empacamos y entregamos lo que vendes. Inventario al día, etiquetas, API y factura electrónica en cada envío. Sin arriendo ni mínimos.',
    portada: { foto: 'bodega', frase: 'Tu bodega. *Sin arriendo.*', tono: 'crema' },
  },
  '/repartidores': {
    titulo: 'Trabaja con tu moto en Buenaventura | Domix',
    descripcion:
      'Gana el 60% de cada entrega. Te conectas cuando quieras, ves cuánto ganas antes de aceptar y retiras a Nequi, DaviPlata o Bancolombia.',
    portada: {
      foto: 'domi-moto',
      frase: 'Tu moto. *Tus horas.*',
      tono: 'sol',
      sello: 'Ganas el 60%',
    },
  },
  '/conductores': {
    titulo: 'Trabaja con tu placa blanca a Cali | Domix',
    descripcion:
      'Gana el 90% de cada pasajero entre Buenaventura y Cali. Tomas un turno, vendes los puestos y completas con paquetes.',
    portada: {
      foto: 'camioneta-via',
      frase: 'Tu carro. *Lleno a Cali.*',
      tono: 'coral',
      sello: 'Ganas el 90%',
    },
  },
  '/trabaja': {
    titulo: 'Trabaja con tu moto en Buenaventura | Domix',
    descripcion:
      'Gana con tu moto o tu carro de placa blanca en Buenaventura y Cali. Te registras en un minuto.',
    portada: { foto: 'domi-moto', frase: 'Trabaja *con Domix*', tono: 'sol' },
    canonica: '/repartidores',
  },
  '/blog': {
    titulo: 'Blog: envíos, viajes y trabajo en Buenaventura y Cali | Domix',
    descripcion:
      'Ideas prácticas para pedir, viajar a Cali, empacar, manejar inventario y ganar más con tu moto o tu carro.',
    portada: { foto: 'pide-todo', frase: 'Ideas para *moverte mejor*' },
  },
  ...Object.fromEntries(
    (Object.keys(TEMAS) as Tema[]).map((t) => {
      const { foto, frase, ...p } = BLOG[t];
      return [`/blog/${t}`, { ...p, portada: { foto, frase, tono: TONO[t] } }];
    }),
  ),
  ...Object.fromEntries(
    ARTICULOS.map((a) => [
      `/blog/${a.slug}`,
      {
        titulo: `${a.titulo} | Domix`,
        descripcion: `${a.resumen} Consejos de Domix para ${TEMAS[a.tema].nombre.toLowerCase()} en Buenaventura y Cali.`,
        portada: {
          foto: a.foto,
          frase: resaltar(a.titulo),
          tono: TONO[a.tema],
          sello: `${a.minutos} min`,
        },
      },
    ]),
  ),
};
