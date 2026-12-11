/* ============================================================
   Motor de despacho Domix — tarifas dinámicas por servicio
   Base + km + demanda (surge) + recargos (clima/noche) + Turbo.
   Se usa igual en cliente, repartidor y panel para que el precio
   que ve el cliente sea exactamente el que ve la empresa.
   ============================================================ */

export const CONFIGURABLE_SERVICES = [
  { id: 'domicilio', label: 'Domicilio', icon: 'moped' },
  { id: 'mensajeria', label: 'Mensajería', icon: 'mail' },
  { id: 'mandado', label: 'Mandado', icon: 'shopping_bag' },
  { id: 'encomienda', label: 'Encomienda local', icon: 'inventory_2' },
  { id: 'taxi', label: 'Taxi urbano', icon: 'local_taxi' },
  { id: 'placa_blanca', label: 'Placa blanca (Cali)', icon: 'airport_shuttle' },
];

export const DEFAULT_PER_SERVICE = {
  domicilio: { baseFare: 6000, baseKm: 2, perKm: 1200, minFare: 6000, courierSharePct: 70 },
  mensajeria: { baseFare: 6000, baseKm: 2, perKm: 1200, minFare: 6000, courierSharePct: 70 },
  mandado: { baseFare: 7000, baseKm: 2, perKm: 1200, minFare: 7000, courierSharePct: 70 },
  encomienda: { baseFare: 8000, baseKm: 2, perKm: 1400, minFare: 8000, courierSharePct: 70 },
  taxi: { baseFare: 7000, baseKm: 2, perKm: 1800, minFare: 7000, courierSharePct: 90 },
  placa_blanca: { baseFare: 70000, baseKm: 0, perKm: 0, minFare: 70000, courierSharePct: 90 },
};

export const DEFAULT_RULES = {
  baseFare: 6000,          // tarifa base por defecto (referencia / compatibilidad)
  baseKm: 2,               // km incluidos en la base
  perKm: 1200,             // costo por km adicional
  minFare: 6000,           // piso garantizado
  surge: 1,                // multiplicador por demanda
  autoSurge: true,         // sube solo cuando la flota está ocupada
  rainSurcharge: 2500,     // recargo fijo por lluvia
  rainActive: false,
  nightSurchargePct: 20,   // % adicional 10 p.m. – 6 a.m.
  nightActive: true,
  turboFee: 3500,          // recargo de entrega prioritaria
  turboRadiusKm: 3,        // cobertura máxima para Turbo
  coverageRadiusKm: 8,     // cobertura general
  courierSharePct: 70,     // % por defecto para el repartidor (70% repartidor / 30% Domix)
  autoAssign: true,        // asignación automática al más cercano
  perService: DEFAULT_PER_SERVICE,
};

/* Recargo heredado por tipo de servicio (solo si la sede aún no usa perService). */
export const SERVICE_SURCHARGE = {
  mensajeria: 0,
  domicilio: 0,
  encomienda: 2000,
  mandado: 1000,
};

export const SURGE_STEPS = [
  { value: 1, label: '1,0×', hint: 'Normal' },
  { value: 1.2, label: '1,2×', hint: '+20%' },
  { value: 1.4, label: '1,4×', hint: '+40%' },
  { value: 1.7, label: '1,7×', hint: '+70%' },
  { value: 2, label: '2,0×', hint: '+100%' },
];

export function mergeRules(raw = {}) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const legacyBase = input.baseFare != null ? Number(input.baseFare) : null;
  const legacyKm = input.baseKm != null ? Number(input.baseKm) : null;
  const legacyPerKm = input.perKm != null ? Number(input.perKm) : null;
  const legacyMin = input.minFare != null ? Number(input.minFare) : null;
  const legacyShare = input.courierSharePct != null ? Number(input.courierSharePct) : null;

  const perService = {};
  for (const key of Object.keys(DEFAULT_PER_SERVICE)) {
    const def = DEFAULT_PER_SERVICE[key];
    const savedSvc = input.perService?.[key];
    if (savedSvc && typeof savedSvc === 'object') {
      perService[key] = { ...def, ...savedSvc };
    } else if (legacyBase !== null && key in SERVICE_SURCHARGE) {
      const legacyAdjustedBase = legacyBase + (SERVICE_SURCHARGE[key] || 0);
      perService[key] = {
        ...def,
        baseFare: legacyAdjustedBase,
        baseKm: legacyKm ?? def.baseKm,
        perKm: legacyPerKm ?? def.perKm,
        minFare: Math.max(legacyMin ?? def.minFare, legacyAdjustedBase),
        courierSharePct: legacyShare ?? def.courierSharePct,
      };
    } else {
      perService[key] = { ...def };
    }
  }

  return {
    ...DEFAULT_RULES,
    ...input,
    perService,
  };
}

export function resolveServiceRules(rules = DEFAULT_RULES, serviceType = 'mensajeria') {
  const merged = mergeRules(rules);
  return merged.perService[serviceType] || merged.perService.mensajeria || DEFAULT_PER_SERVICE.mensajeria;
}

export function withServiceRule(rules, serviceType, patch) {
  const merged = mergeRules(rules);
  const current = resolveServiceRules(merged, serviceType);
  const updatedSvc = { ...current, ...patch };
  const next = {
    ...merged,
    perService: {
      ...merged.perService,
      [serviceType]: updatedSvc,
    },
  };
  if (serviceType === 'domicilio' || serviceType === 'mensajeria') {
    next.baseFare = updatedSvc.baseFare;
    next.baseKm = updatedSvc.baseKm;
    next.perKm = updatedSvc.perKm;
    next.minFare = updatedSvc.minFare;
    next.courierSharePct = updatedSvc.courierSharePct;
  }
  return next;
}

export function isNightNow(date = new Date()) {
  const h = date.getHours();
  return h >= 22 || h < 6;
}

/* Calcula la tarifa completa y devuelve el desglose para mostrarlo. */
export function quote({ distanceKm = 0, serviceType = 'mensajeria', turbo = false, rules = DEFAULT_RULES, now = new Date() }) {
  const r = mergeRules(rules);
  const svc = resolveServiceRules(r, serviceType);
  const km = Math.max(0, Number(distanceKm) || 0);

  const extraKm = Math.max(0, km - svc.baseKm);
  const distanceFee = Math.round(extraKm * svc.perKm);

  const subtotal = svc.baseFare + distanceFee;
  const surgeAmount = serviceType === 'placa_blanca' ? 0 : Math.round(subtotal * (r.surge - 1));

  const night = serviceType !== 'placa_blanca' && r.nightActive && isNightNow(now);
  const nightAmount = night ? Math.round((subtotal + surgeAmount) * (r.nightSurchargePct / 100)) : 0;
  const rainAmount = serviceType !== 'placa_blanca' && r.rainActive ? r.rainSurcharge : 0;
  const turboAmount = serviceType !== 'placa_blanca' && turbo ? r.turboFee : 0;

  const raw = subtotal + surgeAmount + nightAmount + rainAmount + turboAmount;
  const total = Math.max(svc.minFare, Math.round(raw / 100) * 100);

  const courierPay = Math.round((total * svc.courierSharePct) / 100 / 100) * 100;

  return {
    total,
    courierPay,
    companyMargin: total - courierPay,
    courierSharePct: svc.courierSharePct,
    distanceKm: km,
    serviceRules: svc,
    breakdown: [
      { label: svc.baseKm > 0 ? `Tarifa base (hasta ${svc.baseKm} km)` : 'Tarifa base', amount: svc.baseFare },
      ...(distanceFee > 0 ? [{ label: `${extraKm.toFixed(1)} km adicionales`, amount: distanceFee }] : []),
      ...(surgeAmount > 0 ? [{ label: `Alta demanda (${r.surge.toFixed(1)}×)`, amount: surgeAmount, tone: 'surge' }] : []),
      ...(nightAmount > 0 ? [{ label: `Horario nocturno (+${r.nightSurchargePct}%)`, amount: nightAmount, tone: 'surge' }] : []),
      ...(rainAmount > 0 ? [{ label: 'Recargo por lluvia', amount: rainAmount, tone: 'surge' }] : []),
      ...(turboAmount > 0 ? [{ label: 'Domix Turbo · entrega prioritaria', amount: turboAmount, tone: 'turbo' }] : []),
    ],
    flags: { night, rain: r.rainActive && serviceType !== 'placa_blanca', turbo: turbo && serviceType !== 'placa_blanca', surge: r.surge > 1 && serviceType !== 'placa_blanca' },
  };
}

/* Tiempo estimado: 22 km/h promedio en moto urbana + alistamiento. */
export function etaMinutes(distanceKm, turbo = false) {
  const travel = (Number(distanceKm) || 0) / 22 * 60;
  const prep = turbo ? 4 : 9;
  return Math.max(turbo ? 8 : 12, Math.round(travel + prep));
}

/* Surge automático según qué tanta flota está ocupada. */
export function autoSurgeFor({ online = 0, busy = 0, pending = 0 }) {
  if (!online) return pending > 0 ? 1.4 : 1;
  const load = (busy + pending) / online;
  if (load >= 1.5) return 2;
  if (load >= 1) return 1.7;
  if (load >= 0.7) return 1.4;
  if (load >= 0.4) return 1.2;
  return 1;
}

export const money = (n) => `$${Math.round(n || 0).toLocaleString('es-CO')}`;

/* ============================================================
   Encomiendas intermunicipales Buenaventura ⇄ Cali
   Fórmula oficial: piso $26.000 + (Largo × Alto × Ancho) / Peso
   + % opcional sobre valor declarado. Margen objetivo Domix: 30%.
   ============================================================ */
export const DEFAULT_TARIFA_ENCOMIENDA_CALI = {
  baseMinima: 26000,
  factorVolumenPeso: 1,
  seguroValorPct: 1,
  margenDomixPct: 30,
};

export function cotizarEncomiendaCali({
  largoCm = 20,
  altoCm = 15,
  anchoCm = 1,
  pesoKg = 0.5,
  valorDeclarado = 0,
  reglas = DEFAULT_TARIFA_ENCOMIENDA_CALI,
} = {}) {
  const r = { ...DEFAULT_TARIFA_ENCOMIENDA_CALI, ...(reglas || {}) };
  const baseMinima = Math.max(26000, Number(r.baseMinima) || 26000);
  const largo = Math.max(0.5, Number(largoCm) || 0.5);
  const alto = Math.max(0.5, Number(altoCm) || 0.5);
  const ancho = Math.max(0.5, Number(anchoCm) || 0.5);
  const peso = Math.max(0.1, Number(pesoKg) || 0.1);
  const declarado = Math.max(0, Number(valorDeclarado) || 0);
  const factor = Math.max(0.1, Number(r.factorVolumenPeso) || 1);
  const seguroPct = Math.max(0, Number(r.seguroValorPct ?? 1));
  const margenDomixPct = Math.min(80, Math.max(0, Number(r.margenDomixPct ?? 30)));

  const volumenSobrePeso = Math.round(((largo * alto * ancho) / peso) * factor);
  const seguroDeclarado = declarado > 0 ? Math.round((declarado * seguroPct) / 100) : 0;
  const bruto = baseMinima + volumenSobrePeso + seguroDeclarado;
  const total = Math.max(baseMinima, Math.round(bruto / 100) * 100);
  const domix = Math.round((total * (margenDomixPct / 100)) / 100) * 100;
  const conductor = Math.max(0, total - domix);

  return {
    largo,
    alto,
    ancho,
    peso,
    declarado,
    baseMinima,
    volumenSobrePeso,
    seguroDeclarado,
    total,
    domix,
    conductor,
    margenDomixPct,
  };
}
