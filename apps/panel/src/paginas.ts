import type { PaginaSeo } from '@domix/ui/seo';

export const SITIO = 'https://panel.domixmensajeria.com';
const p = (titulo: string, foto: string, frase: string): PaginaSeo => ({
  titulo: `${titulo} | Panel Domix`,
  descripcion: 'Uso interno del equipo de Domix.',
  portada: { foto, frase },
  privada: true,
});

/** El panel nunca sale en Google; el título ayuda a distinguir las pestañas. */
export const PAGINAS: Record<string, PaginaSeo> = {
  '/': p('Inicio', 'puerto', 'Panel *Domix*'),
  '/pedidos': p('Pedidos', 'domi-moto', 'Pedidos *en vivo*'),
  '/soporte': p('Soporte', 'en-casa', 'Casos de *soporte*'),
  '/empresas': p('Empresas', 'bodega', 'Empresas y *bodega*'),
  '/cali': p('Viajes a Cali', 'camioneta-via', 'Viajes *a Cali*'),
  '/masiva': p('Entrega masiva', 'reparto', 'Entregas *masivas*'),
  '/bandeja': p('WhatsApp', 'pide-todo', 'Mensajes de *WhatsApp*'),
  '/solicitudes': p('Conductores', 'equipo', 'Nuevos *conductores*'),
  '/opiniones': p('Opiniones', 'entrega-sol', 'Lo que *dicen*'),
  '/correos': p('Correos', 'tienda', 'Correos *por rol*'),
  '/pagos': p('Pagos', 'paga-facil', 'Pagos y *retiros*'),
  '/despacho': p('Tarifas', 'reparto', 'Tarifas *y despacho*'),
  '/avisos': p('Avisos y PIN', 'entrega-puerta', 'Avisos *y PIN*'),
  '/equipo': p('Equipo', 'equipo', 'El *equipo*'),
  '/datos': p('Datos personales', 'puerto', 'Datos *personales*'),
  '/chat': p('Chat', 'entrega-puerta', 'Chat del *servicio*'),
};
