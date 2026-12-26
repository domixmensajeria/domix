import { copFormatter, type TableroCali } from '@domix/core';
import { sonar } from '@domix/ui';
import { TrendingUp } from 'lucide-react';
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { faltan, type Bloque } from './cali';
import styles from './Franjas.module.css';

const MIN = 60_000;

/** Los tres precios de una salida en una sola línea de tiempo: cuánto vale ya y cuándo sube. */
export function Franjas({
  b,
  tablero,
  ahora,
  children,
}: {
  b: Bloque;
  tablero: TableroCali;
  ahora: number;
  children?: ReactNode;
}) {
  const quedan = Math.max(0, (b.hora - ahora) / MIN);
  // El primer tramo dura lo que falta desde que arranca la cuenta (35 min) hasta su primera subida.
  const topes = [tablero.cada, ...tablero.tramos.slice(0, -1).map((t) => t.desde)];
  const espera = quedan > tablero.cada;
  return (
    <div className={styles.franjas} data-tramo={b.tramo} data-espera={espera || undefined}>
      <ol>
        {tablero.tramos.map((t, i) => {
          const dura = Math.max(1, topes[i]! - t.desde);
          const lleno = espera ? 0 : Math.min(1, Math.max(0, (topes[i]! - quedan) / dura));
          return (
            <li
              key={t.desde}
              data-ahora={i === b.tramo || undefined}
              data-paso={i < b.tramo || undefined}
              style={{ flexGrow: dura, '--lleno': `${lleno * 100}%` } as CSSProperties}
            >
              <b>{copFormatter(t.precio)}</b>
              <i />
              <small>
                {i === tablero.tramos.length - 1 ? `Últimos ${dura} min` : `${dura} min`}
              </small>
            </li>
          );
        })}
      </ol>
      <p>{children}</p>
      <p className={styles.sube}>
        {b.sube && b.cambia
          ? espera
            ? `Ahora a ${copFormatter(b.precio)}. Sube cuando falten ${tablero.tramos[0]!.desde} min`
            : `Sube a ${copFormatter(b.sube)} en ${faltan(b.cambia - ahora)}`
          : `Últimos minutos: sale en ${faltan(b.hora - ahora)}`}
      </p>
    </div>
  );
}

/** Recordatorio corto durante la compra; suena una vez cuando el precio está por subir. */
export function SubePrecio({ b, ahora }: { b: Bloque; ahora: number }) {
  const resta = (b.cambia ?? b.hora) - ahora;
  const cerca = resta < 2 * MIN;
  const sono = useRef<number | null>(null);
  useEffect(() => {
    if (cerca && sono.current !== b.tramo) {
      sono.current = b.tramo;
      sonar('camino');
    }
  }, [cerca, b.tramo]);
  if (resta > 35 * MIN) return null;
  return (
    <p className={styles.pastilla} data-cerca={cerca || undefined}>
      <TrendingUp size={15} aria-hidden="true" />
      {b.sube ? `Sube a ${copFormatter(b.sube)} en ${faltan(resta)}` : `Sale en ${faltan(resta)}`}
    </p>
  );
}
