/**
 * Motor de tarifas oficial de Domix (doc 02, sección 4). Port 1:1 de `pricing.js`,
 * `cotizarEncomiendaCali` y de la liquidación Placa Blanca. Funciones puras, sin I/O.
 */

export type ServiceType =
  'domicilio' | 'mensajeria' | 'mandado' | 'encomienda' | 'taxi' | 'placa_blanca';

export interface ServiceRule {
  baseFare: number;
  baseKm: number;
  perKm: number;
  minFare: number;
  courierSharePct: number;
  includedWaitMinutes?: number;
  waitPerMinute?: number;
}

export const DEFAULT_PER_SERVICE: Record<ServiceType, ServiceRule> = {
  domicilio: { baseFare: 6000, baseKm: 2, perKm: 1200, minFare: 6000, courierSharePct: 60 },
  mensajeria: { baseFare: 6000, baseKm: 2, perKm: 1200, minFare: 6000, courierSharePct: 60 },
  mandado: {
    baseFare: 5000,
    baseKm: 0,
    perKm: 1200,
    minFare: 5000,
    courierSharePct: 60,
    includedWaitMinutes: 15,
    waitPerMinute: 250,
  },
  encomienda: { baseFare: 8000, baseKm: 2, perKm: 1400, minFare: 8000, courierSharePct: 60 },
  taxi: { baseFare: 7000, baseKm: 2, perKm: 1800, minFare: 7000, courierSharePct: 90 },
  placa_blanca: {
    baseFare: 70000,
    baseKm: Number.POSITIVE_INFINITY,
    perKm: 0,
    minFare: 70000,
    courierSharePct: 90,
  },
};

export interface PricingRules {
  perService: Partial<Record<ServiceType, Partial<ServiceRule>>>;
  /** Multiplicador de demanda (1 = sin recargo). */
  surge: number;
  nightActive: boolean;
  nightSurchargePct: number;
  rainActive: boolean;
  rainSurcharge: number;
  /** "Recargo express vigente" de Domix Turbo. */
  turboFee: number;
  turboRadiusKm: number;
}

export const DEFAULT_RULES: PricingRules = {
  perService: {},
  surge: 1,
  nightActive: true,
  nightSurchargePct: 20,
  rainActive: false,
  rainSurcharge: 2500,
  turboFee: 3500,
  turboRadiusKm: 3,
};

export interface Quote {
  serviceType: ServiceType;
  distanceKm: number;
  baseFare: number;
  distanceFee: number;
  waitMinutes: number;
  includedWaitMinutes: number;
  extraWaitMinutes: number;
  waitFee: number;
  subtotal: number;
  surgeAmount: number;
  nightAmount: number;
  rainAmount: number;
  turboAmount: number;
  total: number;
  etaMinutes: number;
  courierSharePct: number;
}

export function isNightNow(now: Date = new Date()): boolean {
  const h = now.getHours();
  return h >= 22 || h < 6;
}

/** Carga = (busy + pending) / online → multiplicador automático. */
export function autoSurgeFor(input: { online: number; busy: number; pending: number }): number {
  const online = Math.max(1, input.online);
  const load = (input.busy + input.pending) / online;
  if (load >= 1.5) return 2.0;
  if (load >= 1.0) return 1.7;
  if (load >= 0.7) return 1.4;
  if (load >= 0.4) return 1.2;
  return 1.0;
}

/** Velocidad media urbana 22 km/h + alistamiento (4 min Turbo / 9 normal). Piso 8 / 12 min. */
export function etaMinutes(distanceKm: number, turbo: boolean): number {
  const floor = turbo ? 8 : 12;
  return Math.max(floor, Math.round((distanceKm / 22) * 60 + (turbo ? 4 : 9)));
}

export function resolveRule(
  serviceType: ServiceType,
  rules: Partial<PricingRules> = {},
): ServiceRule {
  return { ...DEFAULT_PER_SERVICE[serviceType], ...rules.perService?.[serviceType] };
}

export interface QuoteInput {
  distanceKm: number;
  serviceType: ServiceType;
  waitMinutes?: number;
  turbo?: boolean;
  rules?: Partial<PricingRules>;
  now?: Date;
}

export function quote({
  distanceKm,
  serviceType,
  waitMinutes = 0,
  turbo = false,
  rules,
  now,
}: QuoteInput): Quote {
  const r: PricingRules = { ...DEFAULT_RULES, ...rules };
  const svc = resolveRule(serviceType, r);
  const extraKm = Math.max(0, distanceKm - svc.baseKm);
  const distanceFee = Math.round(extraKm * svc.perKm);
  const includedWaitMinutes = svc.includedWaitMinutes ?? 0;
  const waitPerMinute = svc.waitPerMinute ?? 0;
  const safeWait = Math.max(0, Math.round(waitMinutes));
  const extraWaitMinutes = waitPerMinute > 0 ? Math.max(0, safeWait - includedWaitMinutes) : 0;
  const waitFee = Math.round(extraWaitMinutes * waitPerMinute);
  const subtotal = svc.baseFare + distanceFee + waitFee;
  const surgeAmount = serviceType === 'placa_blanca' ? 0 : Math.round(subtotal * (r.surge - 1));
  const nightAmount =
    r.nightActive && isNightNow(now)
      ? Math.round((subtotal + surgeAmount) * (r.nightSurchargePct / 100))
      : 0;
  const rainAmount = r.rainActive ? r.rainSurcharge : 0;
  const turboAmount = turbo ? r.turboFee : 0;
  const raw = subtotal + surgeAmount + nightAmount + rainAmount + turboAmount;
  const total = Math.max(svc.minFare, Math.round(raw / 100) * 100);
  return {
    serviceType,
    distanceKm,
    baseFare: svc.baseFare,
    distanceFee,
    waitMinutes: safeWait,
    includedWaitMinutes,
    extraWaitMinutes,
    waitFee,
    subtotal,
    surgeAmount,
    nightAmount,
    rainAmount,
    turboAmount,
    total,
    etaMinutes: etaMinutes(distanceKm, turbo),
    courierSharePct: svc.courierSharePct,
  };
}

export interface MandadoInput {
  distanceKm: number;
  waitMinutes?: number;
  baseFare?: number;
  includedWaitMinutes?: number;
  perKm?: number;
  waitPerMinute?: number;
}

export interface MandadoQuote {
  baseFare: number;
  includedWaitMinutes: number;
  distanceKm: number;
  perKm: number;
  distanceFee: number;
  waitMinutes: number;
  extraWaitMinutes: number;
  waitPerMinute: number;
  waitFee: number;
  total: number;
  courierNet: number;
  domixMargin: number;
}

/**
 * Fórmula oficial de Mandado / Gestión:
 *   Valor Mandado = Base ('15 min') + (Distancia Km × Tarifa Km) + (Min Extra de Espera × Tarifa Espera)
 * Donde `Min Extra de Espera = max(0, waitMinutes - includedWaitMinutes)`.
 */
export function cotizarMandado(input: MandadoInput): MandadoQuote {
  const def = DEFAULT_PER_SERVICE.mandado;
  const baseFare = Math.max(0, input.baseFare ?? def.baseFare);
  const includedWaitMinutes = Math.max(
    0,
    input.includedWaitMinutes ?? def.includedWaitMinutes ?? 15,
  );
  const perKm = Math.max(0, input.perKm ?? def.perKm);
  const waitPerMinute = Math.max(0, input.waitPerMinute ?? def.waitPerMinute ?? 250);
  const distanceKm = Math.max(0, input.distanceKm);
  const waitMinutes = Math.max(0, Math.round(input.waitMinutes ?? 0));
  const extraWaitMinutes = Math.max(0, waitMinutes - includedWaitMinutes);
  const distanceFee = Math.round(distanceKm * perKm);
  const waitFee = Math.round(extraWaitMinutes * waitPerMinute);
  const total = Math.max(baseFare, Math.round((baseFare + distanceFee + waitFee) / 100) * 100);
  const courierNet = Math.round(total * (def.courierSharePct / 100));
  return {
    baseFare,
    includedWaitMinutes,
    distanceKm,
    perKm,
    distanceFee,
    waitMinutes,
    extraWaitMinutes,
    waitPerMinute,
    waitFee,
    total,
    courierNet,
    domixMargin: total - courierNet,
  };
}

/** "Pon tu precio": pasos de $500 sobre el total cotizado. */
export const OFERTA_STEP = 500;
export const totalConOferta = (total: number, oferta: number): number =>
  total + Math.max(0, oferta);

// ───────────── Cali: Placa Blanca por puesto ─────────────

export const PUNTOS_CALI = {
  Buenaventura: { nombre: 'Muelle El Piñal', lat: 3.8801, lon: -77.0267 },
  Cali: { nombre: 'Terminal de Transportes', lat: 3.4568, lon: -76.5247 },
} as const;

export const PRECIO_PUESTO_REFERENCIA = 70000;

export interface LiquidacionPuesto {
  precio: number;
  abono30: number;
  saldo70: number;
  comisionDomix: number;
  conductorNeto: number;
  /** abono30 − comisión Domix: se dispersa al conductor en máximo 48 h. */
  retencion48hConductor: number;
}

export function liquidacionPuestoCali(
  precio: number = PRECIO_PUESTO_REFERENCIA,
): LiquidacionPuesto {
  const abono30 = Math.round(precio * 0.3);
  const comisionDomix = Math.round(precio * 0.1);
  return {
    precio,
    abono30,
    saldo70: precio - abono30,
    comisionDomix,
    conductorNeto: precio - comisionDomix,
    retencion48hConductor: Math.max(0, abono30 - comisionDomix),
  };
}

// ───────────── Cali: encomiendas volumétricas ─────────────

export interface TarifaEncomiendaCali {
  baseMinima: number;
  factorVolumenPeso: number;
  seguroValorPct: number;
  margenDomixPct: number;
}

export const DEFAULT_TARIFA_ENCOMIENDA_CALI: TarifaEncomiendaCali = {
  baseMinima: 26000,
  factorVolumenPeso: 1,
  seguroValorPct: 1,
  margenDomixPct: 30,
};

export interface EncomiendaCaliInput {
  largoCm: number;
  altoCm: number;
  anchoCm: number;
  pesoKg: number;
  valorDeclarado?: number;
  tarifa?: Partial<TarifaEncomiendaCali>;
}

export interface EncomiendaCaliQuote {
  volumenSobrePeso: number;
  seguroDeclarado: number;
  total: number;
  domix: number;
  conductor: number;
}

export function cotizarEncomiendaCali(input: EncomiendaCaliInput): EncomiendaCaliQuote {
  const t = { ...DEFAULT_TARIFA_ENCOMIENDA_CALI, ...input.tarifa };
  const base = Math.max(26000, t.baseMinima);
  const largo = Math.max(0.5, input.largoCm);
  const alto = Math.max(0.5, input.altoCm);
  const ancho = Math.max(0.5, input.anchoCm);
  const peso = Math.max(0.1, input.pesoKg);
  const declarado = Math.max(0, input.valorDeclarado ?? 0);
  const volumenSobrePeso = Math.round(((largo * alto * ancho) / peso) * t.factorVolumenPeso);
  const seguroDeclarado = declarado > 0 ? Math.round((declarado * t.seguroValorPct) / 100) : 0;
  const total = Math.max(
    26000,
    Math.round((base + volumenSobrePeso + seguroDeclarado) / 100) * 100,
  );
  const domix = Math.round((total * (t.margenDomixPct / 100)) / 100) * 100;
  return { volumenSobrePeso, seguroDeclarado, total, domix, conductor: total - domix };
}

// ───────────── Entrega masiva B2B ─────────────

export const ESCALAS_MASIVA = [
  { desde: 1, hasta: 4, unidad: 6000 },
  { desde: 5, hasta: 9, unidad: 5000 },
  { desde: 10, hasta: 19, unidad: 4500 },
  { desde: 20, hasta: 500, unidad: 4000 },
] as const;

export const MASIVA_MIN = 1;
export const MASIVA_MAX = 500;

export function cotizarMasiva(unidades: number, tarifaAcordadaUnidad = 0) {
  const q = Math.min(MASIVA_MAX, Math.max(MASIVA_MIN, Math.round(unidades)));
  const escala = ESCALAS_MASIVA.find((e) => q >= e.desde && q <= e.hasta) ?? ESCALAS_MASIVA[3];
  const unidad = tarifaAcordadaUnidad > 0 ? tarifaAcordadaUnidad : escala.unidad;
  return { unidades: q, unidad, total: Math.round(unidad * q), escala };
}

// ───────────── Almacenamiento y Distribución B2B ─────────────

export interface AlmacenamientoB2BInput {
  unidadesAlmacenadas: number;
  tarifaUnidadMes?: number;
  despachosEstimados?: number;
  tarifaDomicilioUnitario?: number;
}

export interface AlmacenamientoB2BQuote {
  unidadesAlmacenadas: number;
  tarifaUnidadMes: number;
  costoBodegajeMes: number;
  despachosEstimados: number;
  tarifaDomicilioUnitario: number;
  costoDespachos: number;
  totalEstimadoMes: number;
}

/**
 * Cotizador oficial de Almacenamiento y Distribución Domix (acuerdo reunión 18-dic):
 * Tarifa accesible por unidad guardada (ej. $1.000 COP/ud) + domicilio por cada entrega vendida
 * (desde 1 unidad, sin exigir salidas masivas).
 */
export function cotizarAlmacenamientoB2B(input: AlmacenamientoB2BInput): AlmacenamientoB2BQuote {
  const unidadesAlmacenadas = Math.max(1, Math.round(input.unidadesAlmacenadas || 1));
  const tarifaUnidadMes = Math.max(500, Math.round(input.tarifaUnidadMes ?? 1000));
  const despachosEstimados = Math.max(0, Math.round(input.despachosEstimados ?? 0));
  const tarifaDomicilioUnitario = Math.max(4000, Math.round(input.tarifaDomicilioUnitario ?? 6000));
  const costoBodegajeMes = unidadesAlmacenadas * tarifaUnidadMes;
  const costoDespachos = despachosEstimados * tarifaDomicilioUnitario;
  return {
    unidadesAlmacenadas,
    tarifaUnidadMes,
    costoBodegajeMes,
    despachosEstimados,
    tarifaDomicilioUnitario,
    costoDespachos,
    totalEstimadoMes: costoBodegajeMes + costoDespachos,
  };
}

// ───────────── Puntos Domix & Retos Conductores (Yango) ─────────────

/**
 * Fórmula oficial (acuerdo reunión 20-dic-2026):
 *   - 1 punto por cada $2.000 COP consumidos.
 *   - 1 punto = $20 COP en Saldo Wallet (equivale al 1% de cashback).
 *   - Vigencia / caducidad: 60 días.
 */
export const PUNTOS_DOMIX_MONTO_POR_PUNTO = 2000;
export const PUNTOS_DOMIX_PESOS_POR_PUNTO = 20;
export const PUNTOS_DOMIX_VIGENCIA_DIAS = 60;
export const PUNTOS_DOMIX_MIN_CANJE = 50;

export function calcularPuntosDomix(montoServicioCop: number): number {
  return Math.max(0, Math.floor((Number(montoServicioCop) || 0) / PUNTOS_DOMIX_MONTO_POR_PUNTO));
}

export function valorarPuntosDomixWallet(puntos: number): number {
  return Math.max(0, Math.floor(Number(puntos) || 0)) * PUNTOS_DOMIX_PESOS_POR_PUNTO;
}

export interface RetoExpressConductor {
  id: string;
  titulo: string;
  ventanaDias: number;
  metaViajes: number;
  viajesActuales: number;
  bonoCop: number;
  ciudad: 'Buenaventura' | 'Cali' | 'Ambas';
}

export const RETOS_CONDUCTORES_DEFAULT: readonly RetoExpressConductor[] = [
  {
    id: 'reto-express-4d-65',
    titulo: 'Reto Express 4 días',
    ventanaDias: 4,
    metaViajes: 65,
    viajesActuales: 48,
    bonoCop: 45000,
    ciudad: 'Ambas',
  },
  {
    id: 'reto-elite-4d-73',
    titulo: 'Meta Élite 73 viajes',
    ventanaDias: 4,
    metaViajes: 73,
    viajesActuales: 48,
    bonoCop: 70000,
    ciudad: 'Ambas',
  },
];
