import { ico_domicilios, ico_envios, ico_mandados, ico_mensajeria } from '@domix/assets';
import { copFormatter } from '@domix/core';
import type { UrbanServiceKey } from '@domix/core/viewmodels';
import {
  cotizarDraft,
  paradasListas,
  PRECIO_PARADA,
  type CotizacionPedido,
  type PedidoDraft,
} from './pedidoDraft';

export const NOMBRE_SERVICIO: Record<UrbanServiceKey, string> = {
  domicilio: 'Domicilio',
  mensajeria: 'Mensajería',
  mandado: 'Mandado',
  encomienda: 'Paquete',
};
export const FOTO_SERVICIO: Record<UrbanServiceKey, string> = {
  domicilio: ico_domicilios,
  mensajeria: ico_mensajeria,
  mandado: ico_mandados,
  encomienda: ico_envios,
};

/** De dónde sale el total. Los renglones siempre suman exactamente lo que se cobra. */
export function renglones(d: PedidoDraft, cot: CotizacionPedido): Array<[string, string]> {
  if (!cot.listo) return [];
  const solo = (cambio: Partial<PedidoDraft>) => cotizarDraft({ ...d, ...cambio }).total;
  const paradas = paradasListas(d).length * PRECIO_PARADA;
  const turbo = d.turbo ? cot.total - solo({ turbo: false }) : 0;
  const oferta = cot.total - solo({ oferta: 0 });
  const filas: Array<[string, number]> = [
    ['Servicio', cot.total - paradas - turbo - oferta],
    ['Paradas', paradas],
    ['Turbo', turbo],
    ['Le sumas', oferta],
  ];
  const conValor = filas.filter(([, v]) => v > 0);
  // Un solo renglón repetiría el total.
  return conValor.length > 1 ? conValor.map(([a, v]) => [a, copFormatter(v)]) : [];
}
