import { DOCUMENTOS } from './src/legal/documentos';
import { esc, servicio, type ExtraSeo } from '../../tools/seo-paginas';

const lista = (x: string[]) => `<ul>${x.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`;
const legal = (id: string) => {
  const d = DOCUMENTOS.find((x) => x.id === id)!;
  return d.secciones
    .map(
      (s) =>
        `<section><h2>${esc(s.t)}</h2>${s.c.map((b) => (Array.isArray(b) ? lista(b) : `<p>${esc(b)}</p>`)).join('')}</section>`,
    )
    .join('');
};
const PAGOS = 'Pagas con tarjeta, Nequi, PSE, Bancolombia, DaviPlata, Saldo Domix o efectivo.';

/** Datos y textos que solo leen los buscadores; los precios son los mismos de la app. */
export const EXTRAS: Record<string, ExtraSeo> = {
  '/': {
    datos: [
      {
        '@type': 'WebSite',
        name: 'Domix',
        url: 'https://domixmensajeria.com/',
        inLanguage: 'es-CO',
      },
    ],
    contenido: lista([
      'Domicilios en Buenaventura y Cali desde $6.000.',
      'Mandados desde $5.000: mercado, farmacia, filas y pagos.',
      'Viajes entre Buenaventura y Cali desde $60.000 por puesto, con salidas cada 35 minutos.',
      'Encomiendas a Cali desde $26.000.',
      'Entregas masivas desde $4.000 y bodega para negocios.',
      PAGOS,
    ]),
  },
  '/servicios': { miga: 'Servicios' },
  '/pedir': {
    miga: 'Domicilios',
    datos: [servicio('Domicilios en Buenaventura', 'Domicilio', 6000)],
    contenido: lista([
      'Escribe dónde recogemos y dónde entregamos.',
      'Mira el precio total antes de confirmar.',
      'Sigue la moto en el mapa y recibe con tu PIN.',
      PAGOS,
    ]),
  },
  '/mandados': {
    miga: 'Mandados',
    datos: [servicio('Mandados en Buenaventura', 'Mandados y diligencias', 5000)],
    contenido: lista([
      'Compras de mercado y farmacia, filas, pagos y trámites.',
      'La tarifa base incluye 15 minutos de espera.',
      'Puedes adjuntar la foto de la lista o la fórmula.',
      PAGOS,
    ]),
  },
  '/mensajeria': {
    miga: 'Mensajería',
    datos: [servicio('Mensajería de documentos', 'Mensajería', 6000)],
  },
  '/cali': {
    miga: 'Viajes a Cali',
    datos: [servicio('Viajes entre Buenaventura y Cali', 'Transporte de pasajeros', 60000)],
    contenido: lista([
      'Salidas cada 35 minutos, para hoy y mañana.',
      'En Buenaventura salimos desde El Retén y en Cali desde la Terminal de Transportes.',
      'Escoges tu puesto, abonas el 30% en línea y pagas el 70% al subir.',
      'Subes con tu código QR.',
    ]),
  },
  '/cali/encomienda': {
    miga: 'Encomiendas',
    datos: [servicio('Encomiendas entre Buenaventura y Cali', 'Encomiendas', 26000)],
  },
  '/masiva': {
    miga: 'Entregas masivas',
    datos: [servicio('Entregas masivas para negocios', 'Distribución', 4000)],
  },
  '/logistica': {
    miga: 'Bodega y logística',
    datos: [servicio('Bodega y despacho para negocios', 'Almacenamiento', 1000)],
  },
  '/soporte': { miga: 'Soporte' },
  '/legal': { miga: 'Legal' },
  '/terminos': { contenido: legal('terminos') },
  '/privacidad': { contenido: legal('privacidad') },
  '/legal/reembolsos': { contenido: legal('reembolsos') },
  '/legal/cookies': { contenido: legal('cookies') },
  '/legal/mis-datos': { contenido: legal('mis-datos') },
  '/legal/empresa': { contenido: legal('empresa') },
};
