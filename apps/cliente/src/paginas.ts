import type { PaginaSeo } from '@domix/ui/seo';

export const SITIO = 'https://domixmensajeria.com';

/** Cada página con su título, su descripción y su imagen al compartir. */
export const PAGINAS: Record<string, PaginaSeo> = {
  '/': {
    titulo: 'Domicilios y mensajería en Buenaventura y Cali | Domix',
    descripcion:
      'Pide domicilios desde $6.000, mandados desde $5.000, viajes y encomiendas Buenaventura ⇄ Cali. Sigue tu pedido en el mapa y paga en línea o en efectivo.',
    portada: { foto: 'pide-todo', frase: 'Pide. Síguelo. *Recíbelo.*', sello: 'Desde $6.000' },
  },
  '/servicios': {
    titulo: 'Servicios y precios: domicilios, mandados y viajes | Domix',
    descripcion:
      'Mira todos los servicios de Domix en Buenaventura y Cali con su precio: domicilios, mandados, viajes en placa blanca, encomiendas y bodega.',
    portada: { foto: 'equipo', frase: 'Todo lo que *movemos*' },
  },
  '/pedir': {
    titulo: 'Pedir domicilio en Buenaventura desde $6.000 | Domix',
    descripcion:
      'Escribe dónde recogemos y dónde entregamos, mira el precio antes de pedir y sigue la moto en el mapa hasta tu puerta.',
    portada: { foto: 'entrega-puerta', frase: 'Directo a *tu puerta*', sello: 'Desde $6.000' },
  },
  '/mandados': {
    titulo: 'Mandados en Buenaventura desde $5.000 | Domix',
    descripcion:
      'Mercado, farmacia, filas, pagos y vueltas. Cuéntanos qué necesitas, adjunta una foto y un mandadero verificado lo hace por ti en Buenaventura.',
    portada: { foto: 'mercado', frase: 'Lo que necesites, *lo hacemos*', sello: 'Desde $5.000' },
  },
  '/mensajeria': {
    titulo: 'Mensajería y envío de documentos en Buenaventura | Domix',
    descripcion:
      'Envía sobres, documentos y firmas en Buenaventura y Cali desde $6.000, con seguimiento en el mapa y entrega con PIN.',
    portada: { foto: 'farmacia', frase: 'Tus documentos, *en sus manos*', tono: 'crema' },
  },
  '/cali': {
    titulo: 'Viajes Buenaventura a Cali todos los días | Domix',
    descripcion:
      'Reserva tu puesto en carro de placa blanca entre Buenaventura y Cali. Elige la silla, abona el 30% en línea y paga el resto al conductor.',
    portada: {
      foto: 'viajeros',
      frase: 'Buenaventura a Cali, *en tu puesto*',
      tono: 'coral',
      sello: 'Cada 35 min',
    },
  },
  '/cali/encomienda': {
    titulo: 'Encomiendas Buenaventura a Cali desde $26.000 | Domix',
    descripcion:
      'Envía cajas y paquetes entre Buenaventura y Cali. Pon las medidas, mira el precio al instante y entrega con código de seguridad.',
    portada: {
      foto: 'encomienda',
      frase: 'Tu paquete, *a Cali*',
      tono: 'coral',
      sello: 'Desde $26.000',
    },
  },
  '/masiva': {
    titulo: 'Entregas masivas para tiendas desde $4.000 | Domix',
    descripcion:
      'Programa hasta 60 entregas en una sola ruta en Buenaventura. El precio por envío baja según la cantidad y tus clientes lo siguen en el mapa.',
    portada: {
      foto: 'reparto',
      frase: '60 entregas, *una sola ruta*',
      tono: 'crema',
      sello: 'Desde $4.000',
    },
  },
  '/logistica': {
    titulo: 'Bodega y logística en Buenaventura para negocios | Domix',
    descripcion:
      'Guarda tu inventario desde $1.000 por unidad al mes y despacha a tus clientes en Buenaventura y Cali sin tener bodega propia.',
    portada: { foto: 'bodega', frase: 'Guardamos y *despachamos*', tono: 'crema' },
  },
  '/soporte': {
    titulo: 'Soporte y ayuda con tu pedido | Domix',
    descripcion:
      'Escríbenos, envía fotos o notas de voz y sigue tu caso hasta que quede resuelto. Te atiende gente de Buenaventura.',
    portada: { foto: 'en-casa', frase: 'Estamos *para ayudarte*' },
  },
  '/legal': {
    titulo: 'Legal, privacidad y devoluciones | Domix',
    descripcion:
      'Términos, tratamiento de datos, devoluciones, cookies y cómo eliminar tus datos en Domix, explicado en palabras sencillas.',
    portada: { foto: 'puerto', frase: 'Todo claro, *sin letra chiquita*' },
  },
  '/terminos': {
    titulo: 'Términos y condiciones | Domix',
    descripcion: 'Condiciones de los servicios de domicilios, viajes y encomiendas de Domix.',
    portada: { foto: 'puerto', frase: 'Términos y *condiciones*' },
  },
  '/privacidad': {
    titulo: 'Política de privacidad | Domix',
    descripcion: 'Cómo Domix cuida y usa tus datos personales, según la Ley 1581 de 2012.',
    portada: { foto: 'puerto', frase: 'Tus datos, *protegidos*' },
  },
  '/legal/reembolsos': {
    titulo: 'Cancelaciones y devoluciones | Domix',
    descripcion:
      'Cuándo te devolvemos la plata, cuánto y en qué plazo si cancelas un domicilio, un viaje a Cali o una encomienda.',
    portada: { foto: 'paga-facil', frase: 'Devoluciones, *paso a paso*' },
  },
  '/legal/cookies': {
    titulo: 'Cookies y datos en tu celular | Domix',
    descripcion: 'Qué guarda Domix en tu celular, para qué sirve y cómo cambiar tu decisión.',
    portada: { foto: 'puerto', frase: 'Tú *decides*' },
  },
  '/legal/mis-datos': {
    titulo: 'Eliminar o corregir mis datos | Domix',
    descripcion: 'Pide una copia, corrige o elimina tu cuenta de Domix sin dar explicaciones.',
    portada: { foto: 'en-casa', frase: 'Tus datos *son tuyos*' },
  },
  '/legal/empresa': {
    titulo: 'Quiénes somos: datos de la empresa | Domix',
    descripcion: 'Quién responde por Domix Mensajería & Logística S.A.S. y cómo encontrarnos.',
    portada: { foto: 'equipo', frase: 'La gente *detrás de Domix*' },
  },
  // Personales: se comparten por WhatsApp con su propia imagen, pero no salen en Google.
  '/seguimiento': {
    titulo: 'Sigue este envío en vivo | Domix',
    descripcion: 'Mira dónde viene, a qué hora llega y quién lo trae.',
    portada: { foto: 'domi-moto', frase: 'Tu pedido *va en camino*', sello: 'En vivo' },
    privada: true,
  },
  '/chat': {
    titulo: 'Habla con tu repartidor | Domix',
    descripcion: 'Escríbele, envíale una foto o llámalo por Domix, sin mostrar tu número.',
    portada: { foto: 'entrega-sol', frase: 'Te están *esperando*' },
    privada: true,
  },
  '/cali/ticket': {
    titulo: 'Tu tiquete de viaje | Domix',
    descripcion: 'Tu puesto, la hora de salida, el punto de encuentro y el código QR para subir.',
    portada: { foto: 'camioneta-via', frase: 'Tu puesto *está listo*', tono: 'coral' },
    privada: true,
  },
  '/pedidos': {
    titulo: 'Mi actividad | Domix',
    descripcion: 'Tus pedidos y viajes: sigue uno en curso o repítelo.',
    portada: { foto: 'reparto', frase: 'Tus pedidos, *en orden*' },
    privada: true,
  },
  '/cuenta': {
    titulo: 'Mi cuenta | Domix',
    descripcion: 'Tu saldo, tus puntos, tus tiquetes y tus preferencias.',
    portada: { foto: 'en-casa', frase: 'Tu cuenta *Domix*' },
    privada: true,
  },
  '/recargar': {
    titulo: 'Recargar Saldo Domix | Domix',
    descripcion: 'Recarga con tarjeta, Nequi, PSE, Bancolombia o DaviPlata y paga con un toque.',
    portada: { foto: 'paga-facil', frase: 'Recarga y *paga fácil*' },
    privada: true,
  },
  '/avisos': {
    titulo: 'Avisos | Domix',
    descripcion: 'Las novedades de tus pedidos y viajes.',
    portada: { foto: 'pide-todo', frase: 'Entérate *al instante*' },
    privada: true,
  },
  '/acceso': {
    titulo: 'Entrar a Domix',
    descripcion: 'Entra con tu celular o con Google para pedir y seguir tus envíos.',
    portada: { foto: 'pide-todo', frase: 'Entra y *pide*' },
    privada: true,
  },
};
