import { calcularRuta, ciudadDe } from '@domix/api';
import { useDomixFeedback } from '@domix/ui';
import { useEffect, useMemo, useState } from 'react';
import { paradasListas, usePedidoDraft } from './pedidoDraft';

/** La ruta real es la fuente de los km, el tiempo y la tarifa. Se recalcula solo si cambian los puntos. */
export function useRuta() {
  const { toast } = useDomixFeedback();
  const [draft, update] = usePedidoDraft();
  const { pickup, dropoff } = draft;
  const [linea, setLinea] = useState<{
    clave: string;
    puntos: Array<[number, number]> | null;
  } | null>(null);
  const camino = useMemo(() => paradasListas(draft), [draft]);
  const cruzaCiudad = Boolean(pickup && dropoff && ciudadDe(pickup) !== ciudadDe(dropoff));
  const clave =
    pickup && dropoff && !cruzaCiudad
      ? `${pickup.lat},${pickup.lon}|${camino.map((p) => `${p.lat},${p.lon}`).join('|')}|${dropoff.lat},${dropoff.lon}`
      : null;
  useEffect(() => {
    if (!pickup || !dropoff || !clave) {
      if (draft.ruta) update({ ruta: null });
      return;
    }
    let vigente = true;
    void calcularRuta(pickup, dropoff, camino).then((r) => {
      if (!vigente) return;
      setLinea({ clave, puntos: r?.linea ?? null });
      update({ ruta: r ? { km: r.km, minutos: r.minutos, aproximada: r.aproximada } : null });
      if (!r) toast('No pudimos calcular la ruta. Intenta de nuevo.', 'warn');
    });
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);
  return {
    camino,
    cruzaCiudad,
    calculando: clave !== null && linea?.clave !== clave,
    puntos: clave !== null && linea?.clave === clave ? linea.puntos : null,
  };
}
