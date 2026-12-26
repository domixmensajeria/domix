import { lazy, Suspense } from 'react';
import type { MapaDomixProps } from './MapaDomix';

const traer = () => import('./MapaDomix');
const Mapa = lazy(() => traer().then((m) => ({ default: m.MapaDomix })));

/** Deja el mapa listo antes de que se necesite. */
export const precargarMapa = () => void traer().catch(() => undefined);

/** El mapa pesa: se trae solo en las pantallas que lo usan y mientras tanto queda su fondo. */
export function MapaDomix(props: MapaDomixProps) {
  return (
    <Suspense
      fallback={
        <div style={{ width: '100%', height: '100%', background: 'var(--dx-sup2, #eeeeeb)' }} />
      }
    >
      <Mapa {...props} />
    </Suspense>
  );
}
