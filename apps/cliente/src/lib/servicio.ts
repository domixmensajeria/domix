import {
  ico_envios,
  ico_mandados,
  ico_viajes,
  ico_mensajeria,
  ico_domicilios,
  ico_distribucion,
} from '@domix/assets';

const SERVICIO: Record<string, { nombre: string; icono: string }> = {
  domicilio: { nombre: 'Domicilio', icono: ico_domicilios },
  mensajeria: { nombre: 'Mensajería', icono: ico_mensajeria },
  mandado: { nombre: 'Mandado', icono: ico_mandados },
  encomienda: { nombre: 'Encomienda', icono: ico_envios },
  masiva: { nombre: 'Distribución', icono: ico_distribucion },
  placa_blanca: { nombre: 'Viaje a Cali', icono: ico_viajes },
};

/** Nombre e icono de un servicio, iguales en todas las pantallas. */
export const servicio = (tipo: string) => SERVICIO[tipo] ?? { nombre: 'Envío', icono: ico_envios };

/** Paso del pedido, de 0 (recibido) a 4 (entregado). */
export const pasoPedido = (estado: string) =>
  ({ assigned: 1, picked_up: 2, in_progress: 3, delivered: 4 })[estado] ?? 0;

export const ESTADO_PEDIDO: Record<string, string> = {
  pending_payment: 'Falta el pago',
  pending_verification: 'Por verificar',
  requested: 'Buscando domiciliario',
  assigned: 'Va a recoger',
  picked_up: 'Recogido',
  in_progress: 'En camino',
  delivered: 'Entregado',
  cancelled: 'Cancelado',
};

/** A dónde lleva un código: los DX- son puestos a Cali, el resto son pedidos. */
export const rutaDeCodigo = (codigo: string) => {
  const c = codigo.trim();
  if (/^DX-/i.test(c)) return `/cali/ticket?codigo=${encodeURIComponent(c.toUpperCase())}`;
  return `/seguimiento/${encodeURIComponent(/^[0-9a-f]{8}$/i.test(c) ? c.toLowerCase() : c)}`;
};

/** Movimiento del dibujo 3D según lo que lleva y si va en camino. */
export const movimiento = (tipo: string, activo = true) =>
  !activo
    ? undefined
    : tipo === 'placa_blanca'
      ? 'en-carro'
      : tipo === 'mensajeria'
        ? 'en-moto'
        : 'en-bolsa';
