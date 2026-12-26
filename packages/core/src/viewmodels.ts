import { copFormatter } from './format';
import {
  cotizarEncomiendaCali,
  DEFAULT_RULES,
  OFERTA_STEP,
  quote,
  totalConOferta,
  type ServiceType,
} from './pricing';

export type UrbanServiceKey = 'domicilio' | 'mensajeria' | 'mandado' | 'encomienda';
export type PaymentKey = 'wallet' | 'card' | 'nequi' | 'pse' | 'cash';

export interface UrbanOrderState {
  svc: UrbanServiceKey;
  turbo: boolean;
  oferta: number;
  pago: PaymentKey;
  tam: number;
  que: number;
}

export const INITIAL_URBAN_ORDER_STATE: UrbanOrderState = {
  svc: 'domicilio',
  turbo: false,
  oferta: 0,
  pago: 'wallet',
  tam: 1,
  que: 0,
};

const SVC_LABELS: Record<UrbanServiceKey, string> = {
  domicilio: 'Domicilio',
  mensajeria: 'Mensajería',
  mandado: 'Mandado',
  encomienda: 'Encomienda',
};

const URBAN_KEYS: UrbanServiceKey[] = ['domicilio', 'mensajeria', 'mandado', 'encomienda'];
const PAYMENT_KEYS: PaymentKey[] = ['wallet', 'card', 'nequi', 'pse', 'cash'];
const SIZES: Array<[string, string, number]> = [
  ['Chico', 'Cabe en una mano', 34],
  ['Mediano', 'Hasta 10 kg', 46],
  ['Grande', 'Hasta 20 kg', 58],
];
const CATEGORIES = ['Comida', 'Ropa', 'Documentos', 'Medicinas', 'Otro'];

export function buildUrbanOrderViewModel(
  state: UrbanOrderState,
  setState: (patch: Partial<UrbanOrderState>) => void,
  options: { distanceKm?: number; waitMinutes?: number; fixedTotal?: number } = {},
) {
  const km = options.distanceKm ?? 3.7;
  const waitMinutes = options.waitMinutes ?? 0;
  // Usa mediodía de referencia cuando no se inyecta reloj para mantener cotización determinística en SSR/preview
  const q = quote({
    distanceKm: km,
    serviceType: state.svc as ServiceType,
    waitMinutes,
    turbo: state.turbo,
    now: new Date('2026-12-17T12:00:00'),
  });
  const total = options.fixedTotal ?? totalConOferta(q.total, state.oferta);

  const o: Record<string, unknown> = {
    total: copFormatter(total),
    eta: `${q.etaMinutes} min`,
    km: `${km.toFixed(1).replace('.', ',')} km`,
    turbo: state.turbo,
    baseTxt: copFormatter(q.baseFare),
    extraTxt: copFormatter(q.distanceFee),
    waitFeeTxt: copFormatter(q.waitFee),
    extraWaitMinutes: q.extraWaitMinutes,
    includedWaitMinutes: q.includedWaitMinutes,
    svcN: SVC_LABELS[state.svc],
    ofertaTxt: state.oferta ? `Le sumas ${copFormatter(state.oferta)}` : 'Tarifa sugerida',
    tBg: state.turbo ? '#E0A077' : '#D5CFC4',
    tX: state.turbo ? '22px' : '2px',
    tgl: () => setState({ turbo: !state.turbo }),
    turboTxt: state.turbo ? copFormatter(DEFAULT_RULES.turboFee) : '$0',
    mas: () => setState({ oferta: state.oferta + OFERTA_STEP }),
    menos: () => setState({ oferta: Math.max(0, state.oferta - OFERTA_STEP) }),
  };

  for (const k of URBAN_KEYS) {
    const on = state.svc === k;
    o[`s_${k}`] = on;
    o[`b_${k}`] = on ? 'var(--dx-tinta, #111112)' : 'transparent';
    o[`g_${k}`] = on ? '#FFFFFF' : '#F7F5F1';
    o[`p_${k}`] = () => setState({ svc: k });
  }

  for (const k of PAYMENT_KEYS) {
    const on = state.pago === k;
    o[`m_${k}`] = on;
    o[`mb_${k}`] = on ? 'var(--dx-tinta, #111112)' : 'transparent';
    o[`mr_${k}`] = on ? '6px solid var(--dx-tinta, #111112)' : '1.5px solid #C9C2B5';
    o[`mp_${k}`] = () => setState({ pago: k });
  }

  o.boton = state.pago === 'cash' ? 'Confirmar, pago al recibir' : `Pagar ${copFormatter(total)}`;
  o.tams = SIZES.map(([n, d, h], i) => ({
    n,
    d,
    h: `${h}px`,
    on: state.tam === i,
    b: state.tam === i ? 'var(--dx-tinta, #111112)' : 'transparent',
    p: () => setState({ tam: i }),
  }));
  o.ques = CATEGORIES.map((n, i) => ({
    n,
    on: state.que === i,
    bg: state.que === i ? 'var(--dx-boton, #111112)' : 'var(--dx-sup, #FFFFFF)',
    fg: state.que === i ? 'var(--dx-boton-texto, #FFFFFF)' : 'var(--dx-tinta, #111112)',
    p: () => setState({ que: i }),
  }));

  return o;
}

// ───────────── Encomiendas volumétricas Cali (caja 3D isométrica + fórmula $26.000+) ─────────────

export interface EncomiendaFormState {
  l: number | string;
  a: number | string;
  n: number | string;
  kg: number | string;
  dec: number | string;
}

export const INITIAL_ENCOMIENDA_STATE: EncomiendaFormState = {
  l: 40,
  a: 30,
  n: 30,
  kg: 8,
  dec: 150000,
};

export function buildEncomiendaViewModel(
  s: EncomiendaFormState,
  setState: (patch: Partial<EncomiendaFormState>) => void,
) {
  const num = (v: number | string, m: number) => Math.max(m, Number.parseFloat(String(v)) || 0);
  const L = num(s.l, 0.5);
  const A = num(s.a, 0.5);
  const N = num(s.n, 0.5);
  const K = num(s.kg, 0.1);
  const D = Math.max(0, Number.parseFloat(String(s.dec)) || 0);

  const q = cotizarEncomiendaCali({
    largoCm: L,
    altoCm: A,
    anchoCm: N,
    pesoKg: K,
    valorDeclarado: D,
  });

  const k = 112 / Math.max(L, N, A, 1);
  const c = 0.866;
  const w = L * k;
  const d = N * k;
  const h = A * k;
  const ox = 175 + ((d - w) * c) / 2;
  const y0 = (236 - (w + d) * 0.5 - h) / 2;
  const P = (x: number, y: number, z: number) =>
    `${(ox + (x - y) * c).toFixed(1)} ${(y0 + h + (x + y) * 0.5 - z).toFixed(1)}`;
  const cara = (pts: string[]) => `M${pts.join('L')}Z`;
  const set = (f: keyof EncomiendaFormState) => (e: { target: { value: string } }) =>
    setState({ [f]: e.target.value });

  return {
    l: s.l,
    a: s.a,
    n: s.n,
    kg: s.kg,
    dec: s.dec,
    set_l: set('l'),
    set_a: set('a'),
    set_n: set('n'),
    set_kg: set('kg'),
    set_dec: set('dec'),
    top: cara([P(0, 0, h), P(w, 0, h), P(w, d, h), P(0, d, h)]),
    izq: cara([P(0, d, h), P(w, d, h), P(w, d, 0), P(0, d, 0)]),
    der: cara([P(w, 0, h), P(w, d, h), P(w, d, 0), P(w, 0, 0)]),
    cinta: cara([P(0, d * 0.42, h), P(w, d * 0.42, h), P(w, d * 0.58, h), P(0, d * 0.58, h)]),
    cin2: cara([
      P(w, d * 0.42, h),
      P(w, d * 0.58, h),
      P(w, d * 0.58, h * 0.72),
      P(w, d * 0.42, h * 0.72),
    ]),
    som: cara([P(-6, d + 10, 0), P(w + 4, d + 14, 0), P(w + 30, 8, 0), P(w, 0, 0)]),
    eti: cara([
      P(w * 0.12, d, h * 0.44),
      P(w * 0.46, d, h * 0.44),
      P(w * 0.46, d, h * 0.14),
      P(w * 0.12, d, h * 0.14),
    ]),
    dl: `${L} × ${A} × ${N}`,
    vol: copFormatter(q.volumenSobrePeso),
    seg: copFormatter(q.seguroDeclarado),
    total: copFormatter(q.total),
    kgT: `${K} kg`,
    dom: copFormatter(q.domix),
    con: copFormatter(q.conductor),
  };
}
