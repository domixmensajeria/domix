import { copFormatter } from '@domix/core/format';
import { liquidacionPuestoCali, PRECIO_PUESTO_REFERENCIA } from '@domix/core/pricing';
import { useState } from 'react';

const OCUPADOS = new Set([1, 4, 8]);
const FILAS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10, 11],
] as const;

export function useCaliPuestoLogic(): Record<string, any> {
  const [sel, setSel] = useState<number[]>([6]);

  const seat = (n: number) => {
    if (n === 0) {
      return {
        t: 'Óscar',
        off: true,
        al: 'Conductor',
        bg: '#0D1D2F',
        fg: '#AEBCCB',
        sh: 'none',
        on: false,
      };
    }
    const o = OCUPADOS.has(n);
    const on = sel.includes(n);
    return {
      t: o ? '' : String(n),
      off: o,
      on,
      al: `Puesto ${n}${o ? ' ocupado' : ''}`,
      bg: o ? 'transparent' : on ? '#EBD9BC' : '#2A4762',
      fg: on ? '#0E2238' : '#FFFFFF',
      sh: o ? 'inset 0 0 0 1px #3A5672' : 'inset 0 1px 0 rgba(255,255,255,.14)',
      pick: () =>
        setSel((prev) =>
          on ? (prev.length > 1 ? prev.filter((x) => x !== n) : prev) : [...prev, n],
        ),
    };
  };

  const liq = liquidacionPuestoCali(PRECIO_PUESTO_REFERENCIA * sel.length);
  const sorted = [...sel].sort((a, b) => a - b);
  return {
    filas: FILAS.map((f) => ({ p: f.map(seat) })),
    txt: sel.length > 1 ? `Puestos ${sorted.join(', ')}` : `Puesto ${sel[0]}`,
    total: copFormatter(liq.precio),
    abono: copFormatter(liq.abono30),
    saldo: copFormatter(liq.saldo70),
  };
}
