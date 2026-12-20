import {
  pide_caja,
  pide_carrito,
  pide_carro,
  pide_mano,
  pide_moto,
  pide_repartidor,
} from '@domix/assets';

const SERVICIO: Record<string, { nombre: string; icono: string }> = {
  domicilio: { nombre: 'Domicilio', icono: pide_moto },
  mensajeria: { nombre: 'Mensajería', icono: pide_mano },
  mandado: { nombre: 'Mandado', icono: pide_carrito },
  encomienda: { nombre: 'Encomienda', icono: pide_caja },
  masiva: { nombre: 'Distribución', icono: pide_repartidor },
  taxi: { nombre: 'Taxi', icono: pide_carro },
  placa_blanca: { nombre: 'Placa blanca', icono: pide_carro },
};

/** Nombre e icono de un servicio, iguales en todas las pantallas. */
export const servicio = (tipo: string) => SERVICIO[tipo] ?? { nombre: 'Envío', icono: pide_caja };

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
