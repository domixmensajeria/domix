import { copFormatter } from '@domix/core/format';
import { DEFAULT_RULES, quote } from '@domix/core/pricing';
import { useState, type ChangeEvent } from 'react';

type FlagKey = 'turbo' | 'noche' | 'lluvia';

export function useAdminTarifasLogic(): Record<string, any> {
  const [state, setRawState] = useState({
    k: 3.7,
    s: 1,
    turbo: true,
    noche: false,
    lluvia: false,
  });
  const setState = (patch: Partial<typeof state>) => setRawState((prev) => ({ ...prev, ...patch }));

  const q = quote({
    distanceKm: state.k,
    serviceType: 'domicilio',
    turbo: state.turbo,
    rules: {
      ...DEFAULT_RULES,
      surge: state.s,
      nightActive: state.noche,
      rainActive: state.lluvia,
    },
    // Fuerza reloj nocturno solo cuando el interruptor `noche` está activo en el simulador
    now: state.noche ? new Date('2026-12-17T23:00:00') : new Date('2026-12-17T12:00:00'),
  });
  const conductor = Math.round(q.total * (q.courierSharePct / 100));

  const out: Record<string, any> = {
    km: state.k.toFixed(1).replace('.', ','),
    kv: state.k,
    surge: state.s.toFixed(1).replace('.', ','),
    sv: state.s,
    total: copFormatter(q.total),
    con: copFormatter(conductor),
    dom: copFormatter(q.total - conductor),
    eta: q.etaMinutes,
    setK: (e: ChangeEvent<HTMLInputElement>) => setState({ k: Number(e.target.value) }),
    setS: (e: ChangeEvent<HTMLInputElement>) => setState({ s: Number(e.target.value) }),
  };

  for (const k of ['turbo', 'noche', 'lluvia'] as FlagKey[]) {
    const on = state[k];
    out[k] = on;
    out[`t_${k}`] = () => setState({ [k]: !on });
    out[`c_${k}`] = on ? (k === 'turbo' ? '#E0A077' : '#111112') : '#D5CFC4';
    out[`x_${k}`] = on ? '22px' : '2px';
  }
  return out;
}
