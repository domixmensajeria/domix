import type { PaginaSeo } from '@domix/ui/seo';

export const SITIO = 'https://app.domixmensajeria.com';

const privada = (
  titulo: string,
  descripcion: string,
  foto: string,
  frase: string,
  tono: PaginaSeo['portada']['tono'] = 'sol',
): PaginaSeo => ({
  titulo: `${titulo} | Domix`,
  descripcion,
  portada: { foto, frase, tono },
  privada: true,
});

export const PAGINAS: Record<string, PaginaSeo> = {
  '/': {
    titulo: 'Domix Conductores: entra a tu cuenta de repartidor',
    descripcion:
      'Entra a tu cuenta de repartidor en moto, conductor de placa blanca o empresa y mueve tus servicios en Buenaventura y Cali.',
    portada: { foto: 'domi-moto', frase: 'Conéctate y *arranca*', tono: 'sol' },
  },
  '/registro': {
    titulo: 'Trabaja como repartidor o conductor en Buenaventura | Domix',
    descripcion:
      'Regístrate con tu moto y gana el 60% de cada servicio, o con tu placa blanca y gana el 90% de cada viaje Buenaventura ⇄ Cali.',
    portada: { foto: 'equipo', frase: 'Únete al *equipo*', tono: 'sol' },
  },
  '/registro/empresa': {
    titulo: 'Registra tu empresa: bodega y envíos | Domix',
    descripcion:
      'Crea tu cuenta gratis en un minuto. Guarda inventario, crea envíos y conecta tu facturación electrónica en Buenaventura y Cali.',
    portada: { foto: 'tienda', frase: 'Tu empresa, *lista para enviar*', tono: 'crema' },
  },
  '/home': privada(
    'Mi cabina',
    'Conéctate y recibe pedidos cerca de ti.',
    'domi-moto',
    'Pedidos *cerca de ti*',
  ),
  '/home/entrega': privada(
    'Entrega en curso',
    'La ruta, el chat y la entrega con PIN.',
    'entrega-sol',
    'Vas *en camino*',
  ),
  '/ganancias': privada(
    'Mis ganancias',
    'Lo que hiciste cada día y tus retiros.',
    'paga-facil',
    'Tu plata, *clara*',
  ),
  '/cuenta': privada(
    'Mi cuenta',
    'Tus datos, tu vehículo y tus documentos.',
    'equipo',
    'Tu cuenta *Domix*',
  ),
  '/cali': privada(
    'Mi viaje a Cali',
    'Tus pasajeros, sus puestos y lo que falta por cobrar.',
    'viajeros',
    'Tu próximo *viaje*',
    'coral',
  ),
  '/cali/programar': privada(
    'Tomar un turno',
    'Elige la hora y vende los puestos de tu carro.',
    'camioneta-via',
    'Toma *tu turno*',
    'coral',
  ),
  '/cali/encomienda': privada(
    'Paquetes a Cali',
    'Mide, cotiza y lleva paquetes en tu viaje.',
    'van',
    'El baúl *también paga*',
    'coral',
  ),
  '/envios': privada(
    'Envíos por llevar',
    'Mandados y paquetes que esperan carro.',
    'van',
    'Envíos *para ti*',
    'coral',
  ),
  '/chat': privada(
    'Chat del servicio',
    'Escribe, envía fotos o llama por Domix.',
    'entrega-puerta',
    'Habla *por Domix*',
  ),
  '/soporte': privada(
    'Soporte',
    'Escríbenos y sigue tu caso.',
    'en-casa',
    'Estamos *para ayudarte*',
  ),
  '/empresa': privada(
    'Mi empresa',
    'Tu inventario, tus cajas y tus envíos.',
    'bodega',
    'Tu negocio, *en una pantalla*',
    'crema',
  ),
  '/empresa/inventario': privada(
    'Mi inventario',
    'Tus productos y cuánto queda de cada uno.',
    'bodega',
    'Inventario *al día*',
    'crema',
  ),
  '/empresa/cajas': privada(
    'Mis cajas',
    'Arma las cajas que mandas a la bodega.',
    'empaque',
    'Bien *empacado*',
    'crema',
  ),
  '/empresa/envios': privada(
    'Mis envíos',
    'Cada envío con su estado.',
    'reparto',
    'Cada envío, *a la vista*',
    'crema',
  ),
  '/empresa/conexion': privada(
    'Conectar mi software',
    'Une tu tienda y tu facturación con Domix.',
    'tienda',
    'Todo *conectado*',
    'crema',
  ),
};
