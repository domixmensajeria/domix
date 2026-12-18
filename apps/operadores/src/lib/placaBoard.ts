import { copFormatter } from '@domix/core/format';
import { liquidacionPuestoCali, PRECIO_PUESTO_REFERENCIA } from '@domix/core/pricing';
import { useState } from 'react';

const PASSENGERS: ReadonlyArray<readonly [string, number, string]> = [
  ['Marta Lucumí', 1, '310 555 0142'],
  ['Édinson Torres', 4, '316 555 0178'],
  ['Yuli Riascos', 6, '315 555 0149'],
  ['Harold Ibargüen', 8, '320 555 0116'],
];

const SALDO_ABORDO = liquidacionPuestoCali(PRECIO_PUESTO_REFERENCIA).saldo70;
const SALDO_LABEL = `Cobrar ${copFormatter(SALDO_ABORDO)}`;

export function usePlacaBoardLogic(): Record<string, any> {
  const [ab, setAb] = useState<Record<number, boolean>>({ 1: true });
  const k = PASSENGERS.filter(([, seat]) => ab[seat]).length;

  return {
    pax: PASSENGERS.map(([n, s, t]) => {
      const on = Boolean(ab[s]);
      return {
        n,
        s,
        t,
        on,
        l: on ? 'A bordo' : SALDO_LABEL,
        bg: on ? '#B5CE9E' : '#294159',
        fg: on ? '#0E2238' : '#FFFFFF',
        tg: () => setAb((prev) => ({ ...prev, [s]: !prev[s] })),
      };
    }),
    k,
    cob: copFormatter(SALDO_ABORDO * k),
    abord: `${k} de 4 a bordo`,
    pct: `${k * 25}%`,
  };
}
