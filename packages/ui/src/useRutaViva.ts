import { medirRuta, metros, ubicarEnRuta, type LatLon, type PuntoRuta } from '@domix/core/ruta';
import { useEffect, useMemo, useRef, useState } from 'react';

interface Calculada {
  linea: Array<[number, number]>;
  minutos: number;
}
/** Metros fuera de la vía a partir de los cuales se pide una ruta nueva. */
const DESVIO = 120;

/**
 * Ruta de un tramo que se va gastando con cada posición del GPS. Solo se vuelve a pedir si cambia
 * el tramo (`clave`) o si el vehículo tomó otro camino: los minutos salen de lo que falta.
 */
export function useRutaViva(
  desde: PuntoRuta | null,
  hasta: PuntoRuta | null,
  clave: string,
  calcular: (a: PuntoRuta, b: PuntoRuta) => Promise<Calculada | null>,
) {
  const [ruta, setRuta] = useState<(Calculada & { clave: string }) | null>(null);
  const pidiendo = useRef('');
  const vigente = ruta?.clave === clave ? ruta : null;
  const medida = useMemo(() => (vigente ? medirRuta(vigente.linea as LatLon[]) : null), [vigente]);
  const donde = medida && desde ? ubicarEnRuta(medida, desde) : null;
  const perdido = Boolean(donde && donde.desvio > DESVIO);
  // Cuando se sale de la vía se recalcula cada 150 metros, no con cada señal.
  const [base, setBase] = useState<LatLon | null>(null);
  const lejosDeBase =
    perdido && desde ? !base || metros(base, [desde.lat, desde.lon]) > 150 : false;

  useEffect(() => {
    if (!desde || !hasta || !clave) return;
    if (vigente && !lejosDeBase) return;
    const pedido = `${clave}|${desde.lat.toFixed(3)},${desde.lon.toFixed(3)}`;
    if (pidiendo.current === pedido) return;
    pidiendo.current = pedido;
    void calcular(desde, hasta).then((r) => {
      if (pidiendo.current !== pedido) return;
      setBase([desde.lat, desde.lon]);
      if (r && r.linea.length > 1) setRuta({ ...r, clave });
    });
  }, [desde, hasta, clave, vigente, lejosDeBase, calcular]);

  if (!vigente || !medida) return { linea: null, km: null, minutos: null, hecho: 0 };
  const falta = Math.max(0, medida.total - (donde?.recorrido ?? 0));
  return {
    linea: vigente.linea,
    km: falta / 1000,
    minutos: Math.max(1, Math.round(vigente.minutos * (medida.total ? falta / medida.total : 0))),
    hecho: medida.total ? 1 - falta / medida.total : 0,
  };
}
