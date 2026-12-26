import {
  copFormatter,
  cotizarMandado,
  DEFAULT_RULES,
  quote,
  totalConOferta,
  type MandadoQuote,
  type ServiceType,
} from '@domix/core';
import {
  INITIAL_URBAN_ORDER_STATE,
  buildUrbanOrderViewModel,
  type UrbanOrderState,
} from '@domix/core/viewmodels';
import { useCallback, useSyncExternalStore } from 'react';

export interface PuntoPedido {
  label: string;
  lat: number;
  lon: number;
}

export interface RutaPedido {
  km: number;
  minutos: number;
  aproximada: boolean;
}

/** Borrador único del pedido: lo comparten Pedir → Paquete → Pago → PagoListo. */
export interface PedidoDraft extends UrbanOrderState {
  pickupText: string;
  dropoffText: string;
  pickup: PuntoPedido | null;
  dropoff: PuntoPedido | null;
  /** Paradas del camino (hasta dos). `null` = la caja está abierta y falta elegir. */
  paradas: Array<PuntoPedido | null>;
  paradasTexto: string[];
  ruta: RutaPedido | null;
  waitMinutes: number;
  receiverName: string;
  receiverPhone: string;
  notes: string;
  /** Qué hay que hacer o llevar, en palabras de la persona. Obligatorio. */
  necesita: string;
  /** En un mandado con compra: cuánto cuesta más o menos lo que hay que comprar. */
  compra: number;
  /** Resumen del último pedido confirmado (lo muestra PagoListo). */
  ultimo: { codigo: string; total: number; metodo: string; etaMin: number; id: string } | null;
}

export const DRAFT_VACIO: PedidoDraft = {
  ...INITIAL_URBAN_ORDER_STATE,
  pickupText: '',
  dropoffText: '',
  pickup: null,
  dropoff: null,
  paradas: [],
  paradasTexto: [],
  ruta: null,
  waitMinutes: 15,
  receiverName: '',
  receiverPhone: '',
  notes: '',
  necesita: '',
  compra: 0,
  ultimo: null,
};

const KEY = 'domix_pedido_draft_v2';

function leer(): PedidoDraft {
  if (typeof window === 'undefined') return DRAFT_VACIO;
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) return { ...DRAFT_VACIO, ...(JSON.parse(raw) as Partial<PedidoDraft>) };
  } catch {
    /* borrador corrupto: se descarta */
  }
  return DRAFT_VACIO;
}

let actual: PedidoDraft = leer();
const oyentes = new Set<() => void>();

export function actualizarDraft(patch: Partial<PedidoDraft>) {
  actual = { ...actual, ...patch };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(actual));
  } catch {
    /* sin almacenamiento disponible */
  }
  oyentes.forEach((fn) => fn());
}

/** Limpia el borrador tras confirmar, conservando el resumen del pedido recién creado. */
export function reiniciarDraft(conservar: Partial<PedidoDraft> = {}) {
  actual = { ...DRAFT_VACIO, ...conservar };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(actual));
  } catch {
    /* sin almacenamiento disponible */
  }
  oyentes.forEach((fn) => fn());
}

const suscribir = (fn: () => void) => {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
};
const instantanea = () => actual;

export function usePedidoDraft(): [PedidoDraft, (patch: Partial<PedidoDraft>) => void] {
  const d = useSyncExternalStore(suscribir, instantanea, instantanea);
  return [d, useCallback((p: Partial<PedidoDraft>) => actualizarDraft(p), [])];
}

export interface CotizacionPedido {
  listo: boolean;
  km: number;
  etaMin: number;
  total: number;
  mandado: MandadoQuote | null;
  serviceType: ServiceType;
  desglose: Record<string, unknown>;
}

/** Cada parada suma espera y maniobra. */
export const PRECIO_PARADA = 2000;
export const paradasListas = (d: PedidoDraft) =>
  d.paradas.filter((p): p is PuntoPedido => p !== null);

/** Cotización real: km de la ruta calculada, hora real (recargo nocturno) y fórmula oficial. */
export function cotizarDraft(d: PedidoDraft, ahora: Date = new Date()): CotizacionPedido {
  const km = d.ruta?.km ?? 0;
  const lugares = paradasListas(d);
  const extra = lugares.length * PRECIO_PARADA;
  const paradas = lugares.length ? { paradas: lugares, valor_paradas: extra } : {};
  const serviceType = d.svc as ServiceType;
  if (d.svc === 'mandado') {
    const m = cotizarMandado({ distanceKm: km, waitMinutes: d.waitMinutes });
    const turbo = d.turbo ? DEFAULT_RULES.turboFee : 0;
    const total = totalConOferta(m.total + turbo + extra, d.oferta);
    const base = quote({ distanceKm: km, serviceType, turbo: d.turbo, now: ahora });
    return {
      listo: Boolean(d.ruta),
      km,
      etaMin: base.etaMinutes + lugares.length * 5,
      total,
      mandado: m,
      serviceType,
      desglose: {
        ...m,
        turbo,
        oferta: d.oferta,
        ...paradas,
        ...(d.compra > 0 ? { compra_estimada: d.compra } : {}),
      },
    };
  }
  const q = quote({ distanceKm: km, serviceType, turbo: d.turbo, now: ahora });
  return {
    listo: Boolean(d.ruta),
    km,
    etaMin: q.etaMinutes + lugares.length * 5,
    total: totalConOferta(q.total + extra, d.oferta),
    mandado: null,
    serviceType,
    desglose: { ...q, oferta: d.oferta, ...paradas },
  };
}

export type PedidoLogic = Record<string, any> & {
  draft: PedidoDraft;
  update: (patch: Partial<PedidoDraft>) => void;
  cot: CotizacionPedido;
};

/** View-model de las pantallas urbanas, con estado compartido y tarifa real. */
export function usePedidoLogic(): PedidoLogic {
  const [d, update] = usePedidoDraft();
  const c = cotizarDraft(d);
  const vm = buildUrbanOrderViewModel(d, update, {
    distanceKm: c.km,
    waitMinutes: d.waitMinutes,
    fixedTotal: c.total,
  });
  // Sin ruta todavía no hay precio que mostrar.
  if (!c.listo) {
    vm.total = '—';
    vm.km = '— km';
    vm.eta = '—';
    vm.boton = 'Continuar';
  } else {
    vm.eta = `${c.etaMin} min`;
    vm.boton = d.pago === 'cash' ? 'Confirmar, pago al recibir' : `Pagar ${copFormatter(c.total)}`;
  }
  return { ...(vm as Record<string, any>), draft: d, update, cot: c };
}
