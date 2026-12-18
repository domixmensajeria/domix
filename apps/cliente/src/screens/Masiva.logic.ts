import { copFormatter } from '@domix/core/format';
import { cotizarMasiva, ESCALAS_MASIVA, MASIVA_MAX, MASIVA_MIN } from '@domix/core/pricing';
import { useState, type ChangeEvent } from 'react';

const DIAS = ['Hoy', 'Mañana', 'Otro día'] as const;
const FRANJAS: Array<[string, string]> = [
  ['Mañana', '8 a 12'],
  ['Tarde', '2 a 6'],
  ['Flexible', 'Todo el día'],
];
const PRESET_Q = [4, 9, 19, 24] as const;

export function useMasivaLogic(): Record<string, any> {
  const [state, setRawState] = useState({ q: 24, dia: 'Hoy', fr: 0, paso: 1 });
  const setState = (patch: Partial<typeof state>) => setRawState((prev) => ({ ...prev, ...patch }));

  const qot = cotizarMasiva(state.q);
  const q = qot.unidades;

  return {
    q,
    sl: Math.min(q, 60),
    unidad: copFormatter(qot.unidad),
    total: copFormatter(qot.total),
    ahorro:
      qot.unidad < 6000
        ? `Ahorras ${copFormatter((6000 - qot.unidad) * q)}`
        : 'Desde 5 envíos baja el precio',
    p1: state.paso === 1,
    p2: state.paso === 2,
    ir2: () => setState({ paso: 2 }),
    ir1: () => setState({ paso: 1 }),
    pasoT: `${state.paso} de 2`,
    set: (e: ChangeEvent<HTMLInputElement>) => setState({ q: Number(e.target.value) }),
    mas: () => setState({ q: Math.min(MASIVA_MAX, q + 1) }),
    menos: () => setState({ q: Math.max(MASIVA_MIN, q - 1) }),
    esc: ESCALAS_MASIVA.map((x, i) => {
      const on = x === qot.escala;
      return {
        r: i === 3 ? '20 o más' : `${x.desde} a ${x.hasta}`,
        p: copFormatter(x.unidad),
        bg: on ? '#EBD9BC' : '#15293E',
        fg: on ? '#0E2238' : '#FFFFFF',
        sub: on ? '#46556A' : '#AEBCCB',
        h: `${64 + (3 - i) * 16}px`,
        pick: () => setState({ q: PRESET_Q[i] }),
      };
    }),
    dias: DIAS.map((d) => ({
      n: d,
      on: state.dia === d,
      bg: state.dia === d ? '#F8F2E7' : '#15293E',
      fg: state.dia === d ? '#0E2238' : '#FFFFFF',
      pick: () => setState({ dia: d }),
    })),
    franjas: FRANJAS.map(([n, d], i) => ({
      n,
      d,
      on: state.fr === i,
      bd: state.fr === i ? '#EBD9BC' : 'transparent',
      pick: () => setState({ fr: i }),
    })),
  };
}
