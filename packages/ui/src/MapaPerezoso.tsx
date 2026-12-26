import { lazy, Suspense, useState } from 'react';
import type { MapaDomixProps } from './MapaDomix';
import { previaDe, primerosCuadros, sitioPrevia, urlPrevia } from './mapaFuente';
import { traerObrero } from './mapaObrero';

// El motor se pide a la vez que la pantalla, no después: ahorra un viaje completo.
const traer = () => {
  void import('./mapaVector').catch(() => undefined);
  return import('./MapaDomix');
};
const Mapa = lazy(() => traer().then((m) => ({ default: m.MapaDomix })));

/** Deja el mapa listo antes de que se necesite. */
export const precargarMapa = () =>
  void Promise.all([traer(), import('./mapaVector')]).catch(() => undefined);

/** El mapa pesa: mientras llega se ve la ciudad, en el mismo sitio y tamaño que tendrá después. */
function Previa({ center, zoom = 14 }: MapaDomixProps) {
  const p = sitioPrevia(center, zoom);
  return (
    <div
      aria-hidden="true"
      data-mapa=""
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: 'var(--dx-mapa, #f6f3ec)',
      }}
    >
      <img
        src={urlPrevia(previaDe(center.lon).id)}
        alt=""
        fetchPriority="high"
        style={{
          position: 'absolute',
          left: `calc(50% + ${p.izquierda}px)`,
          top: `calc(50% + ${p.arriba}px)`,
          width: p.ancho,
          height: p.alto,
          maxWidth: 'none',
        }}
      />
    </div>
  );
}

let adelantado = false;
/** El obrero del motor y los primeros cuadros quedan en camino desde ya. */
function adelantar({ center, zoom = 14 }: MapaDomixProps) {
  if (adelantado) return;
  adelantado = true;
  void traerObrero();
  for (const u of primerosCuadros(center, zoom)) void fetch(u).catch(() => undefined);
}

export function MapaDomix(props: MapaDomixProps) {
  useState(() => adelantar(props));
  return (
    <Suspense fallback={<Previa {...props} />}>
      <Mapa {...props} />
    </Suspense>
  );
}
