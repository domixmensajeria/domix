import { copFormatter } from '@domix/core/format';
import { liquidacionPuestoCali, PRECIO_PUESTO_REFERENCIA } from '@domix/core/pricing';
import { useState, type ChangeEvent } from 'react';

const NETO_PUESTO = liquidacionPuestoCali(PRECIO_PUESTO_REFERENCIA).conductorNeto;

export function usePlacaProgramarLogic(): Record<string, any> {
  const [state, setRawState] = useState({ s: 0, d: 1, h: 1, v: 30, c: 11 });
  const setState = (patch: Partial<typeof state>) => setRawState((prev) => ({ ...prev, ...patch }));

  const mk = (items: readonly string[], key: 's' | 'd' | 'h') =>
    items.map((n, i) => ({
      n,
      on: state[key] === i,
      bg: state[key] === i ? '#F8F2E7' : '#1E3850',
      fg: state[key] === i ? '#0E2238' : '#FFFFFF',
      p: () => setState({ [key]: i }),
    }));

  return {
    sent: mk(['A Cali', 'A Buenaventura'], 's'),
    dias: mk(['Hoy', 'Vie 18', 'Sáb 19', 'Otro'], 'd'),
    horas: mk(['5:30', '9:00', '14:00', 'Otra'], 'h'),
    ven: state.v,
    sv: (e: ChangeEvent<HTMLInputElement>) => setState({ v: Number(e.target.value) }),
    cup: state.c,
    me: () => setState({ c: Math.max(1, state.c - 1) }),
    ma: () => setState({ c: Math.min(19, state.c + 1) }),
    neto: copFormatter(state.c * NETO_PUESTO),
  };
}
