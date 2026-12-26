import { describe, expect, it } from 'vitest';
import { copFormatter, normTel, telefonoValido, telIntl } from './format';
import { wompiFlow } from './links';
import {
  autoSurgeFor,
  bloquesDelDia,
  diasDeVenta,
  buildEncomiendaViewModel,
  buildUrbanOrderViewModel,
  calcularPuntosDomix,
  cotizarAlmacenamientoB2B,
  cotizarEncomiendaCali,
  cotizarMandado,
  cotizarMasiva,
  desgloseFinancieroServicio,
  etaMinutes,
  INITIAL_ENCOMIENDA_STATE,
  INITIAL_URBAN_ORDER_STATE,
  liquidacionPuestoCali,
  precioSalida,
  quote,
  TABLERO_BASE,
  valorarPuntosDomixWallet,
} from './index';

const NOON = new Date('2026-12-17T12:00:00');
const NIGHT = new Date('2026-12-17T23:30:00');

describe('quote()', () => {
  it('domicilio 3,7 km sin turbo = $8.000 (coincide con el diseño)', () => {
    const q = quote({ distanceKm: 3.7, serviceType: 'domicilio', now: NOON });
    expect(q.distanceFee).toBe(2040);
    expect(q.total).toBe(8000);
    expect(q.etaMinutes).toBe(etaMinutes(3.7, false));
  });
  it('turbo suma el recargo express', () => {
    const q = quote({ distanceKm: 3.7, serviceType: 'domicilio', turbo: true, now: NOON });
    expect(q.turboAmount).toBe(3500);
    expect(q.total).toBe(11500);
  });
  it('respeta la tarifa mínima', () => {
    expect(quote({ distanceKm: 0.5, serviceType: 'domicilio', now: NOON }).total).toBe(6000);
    expect(quote({ distanceKm: 0, serviceType: 'mandado', now: NOON }).total).toBe(5000);
  });
  it('fórmula mandado: 3 km y 35 min (20 min extra) = $13.600', () => {
    const m = cotizarMandado({ distanceKm: 3, waitMinutes: 35 });
    expect(m.baseFare).toBe(5000);
    expect(m.distanceFee).toBe(3600);
    expect(m.extraWaitMinutes).toBe(20);
    expect(m.waitFee).toBe(5000);
    expect(m.total).toBe(13600);

    const q = quote({ distanceKm: 3, serviceType: 'mandado', waitMinutes: 35, now: NOON });
    expect(q.total).toBe(13600);
  });
  it('mandado dentro de los primeros 15 min no cobra minutos extra', () => {
    const m = cotizarMandado({ distanceKm: 3, waitMinutes: 15 });
    expect(m.extraWaitMinutes).toBe(0);
    expect(m.waitFee).toBe(0);
    expect(m.total).toBe(8600);
  });
  it('recargo nocturno 22:00–05:59', () => {
    const q = quote({ distanceKm: 2, serviceType: 'domicilio', now: NIGHT });
    expect(q.nightAmount).toBe(1200);
    expect(q.total).toBe(7200);
  });
  it('placa_blanca no aplica surge', () => {
    const q = quote({
      distanceKm: 100,
      serviceType: 'placa_blanca',
      rules: { surge: 2 },
      now: NOON,
    });
    expect(q.surgeAmount).toBe(0);
    expect(q.total).toBe(70000);
  });
});

describe('autoSurgeFor()', () => {
  it.each([
    [{ online: 10, busy: 0, pending: 0 }, 1.0],
    [{ online: 10, busy: 4, pending: 0 }, 1.2],
    [{ online: 10, busy: 7, pending: 0 }, 1.4],
    [{ online: 10, busy: 5, pending: 5 }, 1.7],
    [{ online: 2, busy: 2, pending: 1 }, 2.0],
  ])('%j → %d', (input, expected) => {
    expect(autoSurgeFor(input)).toBe(expected);
  });
});

describe('liquidación Placa Blanca', () => {
  it('pasaje $70.000: abono 21.000, saldo 49.000, Domix 7.000, conductor 63.000, retención 14.000', () => {
    expect(liquidacionPuestoCali(70000)).toEqual({
      precio: 70000,
      abono30: 21000,
      saldo70: 49000,
      comisionDomix: 7000,
      conductorNeto: 63000,
      retencion48hConductor: 14000,
    });
  });
});

describe('cotizarEncomiendaCali()', () => {
  it('nunca baja del piso de $26.000', () => {
    const q = cotizarEncomiendaCali({ largoCm: 1, altoCm: 1, anchoCm: 1, pesoKg: 50 });
    expect(q.total).toBe(26000);
    expect(q.domix + q.conductor).toBe(q.total);
  });
  it('caso del diseño 40×30×30 cm, 8 kg, declarado $150.000', () => {
    const q = cotizarEncomiendaCali({
      largoCm: 40,
      altoCm: 30,
      anchoCm: 30,
      pesoKg: 8,
      valorDeclarado: 150000,
    });
    expect(q.volumenSobrePeso).toBe(4500);
    expect(q.seguroDeclarado).toBe(1500);
    expect(q.total).toBe(32000);
    expect(q.domix).toBe(9600);
    expect(q.conductor).toBe(22400);
  });
  it('aplica mínimos técnicos (0,5 cm y 0,1 kg)', () => {
    const q = cotizarEncomiendaCali({ largoCm: 0, altoCm: 0, anchoCm: 0, pesoKg: 0 });
    expect(Number.isFinite(q.total)).toBe(true);
  });
});

describe('cotizarMasiva()', () => {
  it.each([
    [1, 6000],
    [4, 6000],
    [5, 5000],
    [9, 5000],
    [10, 4500],
    [19, 4500],
    [20, 4000],
    [500, 4000],
  ])('%d envíos → $%d/u', (n, unidad) => {
    expect(cotizarMasiva(n).unidad).toBe(unidad);
  });
  it('tarifa corporativa pisa la escala', () => {
    expect(cotizarMasiva(30, 3500).total).toBe(105000);
  });
  it('acota 1..500', () => {
    expect(cotizarMasiva(9999).unidades).toBe(500);
    expect(cotizarMasiva(0).unidades).toBe(1);
  });
});

describe('format', () => {
  it('cop', () => expect(copFormatter(1234567)).toBe('$1.234.567'));
  it('normTel', () => expect(normTel('+57 315 792 4906')).toBe('3157924906'));
  it('telefonoValido', () => {
    expect(telefonoValido('315 792 4906')).toBe(true);
    expect(telefonoValido('1234')).toBe(false);
  });
  it('wompiFlow', () => {
    expect(wompiFlow('DXC-0123456789ABCDEF')).toBe('cliente');
    expect(wompiFlow('DXS-0123456789ABCDEF')).toBe('servicio');
    expect(wompiFlow('DXV-0123456789ABCDEF')).toBe('viaje');
    expect(wompiFlow('DX-0123456789ABCDEF')).toBe('conductor');
    expect(wompiFlow('XX-1')).toBeNull();
  });
});

describe('viewmodels', () => {
  it('buildUrbanOrderViewModel matches Pedir defaults', () => {
    const vm = buildUrbanOrderViewModel(INITIAL_URBAN_ORDER_STATE, () => {});
    expect(vm.total).toBe('$8.000');
    expect(vm.eta).toBe('19 min');
    expect(vm.km).toBe('3,7 km');
    expect(vm.svcN).toBe('Domicilio');
  });
  it('buildEncomiendaViewModel matches CaliEncomienda/PlacaCarga defaults', () => {
    const vm = buildEncomiendaViewModel(INITIAL_ENCOMIENDA_STATE, () => {});
    expect(vm.total).toBe('$32.000');
    expect(vm.dom).toBe('$9.600');
    expect(vm.con).toBe('$22.400');
    expect(vm.vol).toBe('$4.500');
    expect(vm.seg).toBe('$1.500');
  });

  it('cotizarAlmacenamientoB2B y Puntos Domix calculan con exactitud', () => {
    const alm = cotizarAlmacenamientoB2B({
      unidadesAlmacenadas: 600,
      tarifaUnidadMes: 1000,
      despachosEstimados: 20,
      tarifaDomicilioUnitario: 6000,
    });
    expect(alm.costoBodegajeMes).toBe(600000);
    expect(alm.costoDespachos).toBe(120000);
    expect(alm.totalEstimadoMes).toBe(720000);

    expect(calcularPuntosDomix(200000)).toBe(100);
    expect(valorarPuntosDomixWallet(100)).toBe(2000);
    expect(calcularPuntosDomix(13600)).toBe(6);
    expect(valorarPuntosDomixWallet(50)).toBe(1000);
  });

  it('comisiones urbanas 60/40 y Placa Blanca 90/10', () => {
    const dom = quote({ distanceKm: 2, serviceType: 'domicilio', now: NOON });
    expect(dom.courierSharePct).toBe(60);
    const man = cotizarMandado({ distanceKm: 3, waitMinutes: 35 });
    expect(man.courierNet).toBe(Math.round(man.total * 0.6));
    expect(man.domixMargin).toBe(man.total - man.courierNet);
    const pb = quote({ distanceKm: 100, serviceType: 'placa_blanca', now: NOON });
    expect(pb.courierSharePct).toBe(90);
  });

  it('desgloseFinancieroServicio: domicilio $8.000 (nota de voz Manuelle)', () => {
    const d = desgloseFinancieroServicio({
      totalCliente: 8000,
      courierPct: 60,
      pagoPorPasarela: true,
      incluirReservaIva: true,
    });
    expect(d.pagoConductor).toBe(4800);
    expect(d.ingresoBrutoDomix).toBe(3200);
    expect(d.comisionWompi).toBe(992); // 3.65% de 8000 (292) + 700
    expect(d.gmf4x1000).toBe(32); // 0.4% de 8000
    expect(d.reservaIva).toBe(608); // 19% de 3200
    expect(d.utilidadNetaDomix).toBe(1568);
    expect(d.margenNetoPct).toBe(19.6);
  });
});

describe('celulares de otros países', () => {
  it('conserva el indicativo y no se confunde con Colombia', () => {
    expect(normTel('+1 385 594 0372')).toBe('13855940372');
    expect(normTel('573157924906')).toBe('3157924906');
    expect(telefonoValido('+1 385 594 0372')).toBe(true);
    expect(telefonoValido('31579249')).toBe(false);
    expect(telIntl('13855940372')).toBe('+13855940372');
    expect(telIntl('315 792 4906')).toBe('+573157924906');
  });
});

describe('tablero de Viajes a Cali', () => {
  const hora = Date.parse('2026-12-26T09:30:00-05:00');
  const min = 60_000;
  it('una salida cada 35 minutos entre 5:00 y 20:00', () => {
    const b = bloquesDelDia(TABLERO_BASE, '2026-12-26');
    expect(b).toHaveLength(26);
    expect(b[1]! - b[0]!).toBe(35 * min);
    expect(new Date(b[25]!).toISOString()).toBe('2026-12-27T00:35:00.000Z');
  });
  it('60 mil los primeros 15 minutos, 65 mil los 10 siguientes y 75 mil los últimos 10', () => {
    const p = (m: number) => precioSalida(TABLERO_BASE, hora, hora - m * min);
    expect([35, 20, 19, 10, 9, 0].map((m) => p(m).precio)).toEqual([
      60000, 60000, 65000, 65000, 75000, 75000,
    ]);
    expect(p(30)).toEqual({ precio: 60000, tramo: 0, sube: 65000, cambia: hora - 20 * min });
    expect(p(5).sube).toBeNull();
  });
  it('solo se vende hoy y mañana, con la fecha de Colombia', () => {
    expect(diasDeVenta(Date.parse('2026-12-31T23:30:00-05:00'))).toEqual([
      '2026-12-31',
      '2027-01-01',
    ]);
  });
});
